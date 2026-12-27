"""Webhook validation through the real route and isolated database."""
import hashlib
import hmac
import json
import pytest
from app.models.easyconnect_config import EasyConnectConfig


@pytest.mark.asyncio
async def test_webhook_valid_signature(workspace):
    client, session, owner, _ = workspace
    session.add(EasyConnectConfig(user_id=owner.id, alert_id="test-123", webhook_secret="local-fixture"))
    session.commit()
    body = json.dumps({"alert_id": "test-123", "event_type": "Transfer", "amount": 50,
                       "timestamp": "2025-12-06T11:30:00Z", "tx_hash": "abc123"}).encode()
    signature = hmac.new(b"local-fixture", body, hashlib.sha256).hexdigest()
    response = await client.post("/webhook/qubic/events", content=body, headers={"X-Signature": signature})
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "success"
    assert response.json()["event_id"]


@pytest.mark.asyncio
async def test_webhook_invalid_signature(workspace):
    client, session, owner, _ = workspace
    session.add(EasyConnectConfig(user_id=owner.id, alert_id="test-123", webhook_secret="local-fixture"))
    session.commit()
    response = await client.post("/webhook/qubic/events", json={"alert_id": "test-123"},
                                 headers={"X-Signature": "invalid_signature"})
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_webhook_missing_signature(workspace):
    client, _, _, _ = workspace
    response = await client.post("/webhook/qubic/events", json={"alert_id": "test-456"})
    assert response.status_code == 401
