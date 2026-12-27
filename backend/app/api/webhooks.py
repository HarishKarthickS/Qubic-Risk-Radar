import hashlib
import hmac

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.easyconnect_config import EasyConnectConfig
from app.models.event import Event
from app.models.user import User
from app.services.ai_detection_engine import ai_detection_engine
from app.services.event_normalizer import EventNormalizer
from app.services.rules_engine import RuleEngine

router = APIRouter(prefix="/webhook", tags=["webhooks"])


def verify_webhook_signature(body: bytes, signature: str, secret: str) -> bool:
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(signature.encode(), expected.encode())


@router.post("/qubic/events")
async def receive_qubic_event(
    request: Request,
    db: AsyncSession = Depends(get_db),
    x_signature: str | None = Header(None, alias="X-Signature"),
):
    if not x_signature:
        raise HTTPException(status_code=401, detail="Signature required")
    body = await request.body()
    try:
        payload = await request.json()
    except (ValueError, UnicodeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid JSON") from exc

    alert_id = payload.get("alert_id") if isinstance(payload, dict) else None
    if not isinstance(alert_id, str) or not alert_id:
        raise HTTPException(status_code=400, detail="Missing alert_id")

    result = await db.execute(
        select(EasyConnectConfig, User)
        .join(User, User.id == EasyConnectConfig.user_id)
        .where(
            EasyConnectConfig.alert_id == alert_id,
            EasyConnectConfig.is_active.is_(True),
            User.is_active.is_(True),
        )
    )
    match = next(
        ((config, user) for config, user in result if verify_webhook_signature(body, x_signature, config.webhook_secret)),
        None,
    )
    if match is None:
        raise HTTPException(status_code=401, detail="Invalid signature")
    config, user = match

    event = Event(source=f"easyconnect:{config.id}", payload_json=payload, signature=x_signature)
    db.add(event)
    await db.flush()

    try:
        normalized = await EventNormalizer().normalize(event, db)
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=422, detail="Invalid event fields") from exc
    event.status = "parsed"

    incidents = await RuleEngine(db).evaluate_event(normalized, config.user_id)
    detection = await ai_detection_engine.analyze_event(normalized, db, config.user_id)

    user.webhook_test_received = True
    await db.commit()

    return {
        "status": "success",
        "event_id": str(event.id),
        "ai_detection": detection is not None,
        "incidents_created": len(incidents),
    }


@router.get("/health")
async def webhook_health():
    return {"status": "healthy"}
