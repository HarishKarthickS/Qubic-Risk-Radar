from datetime import datetime
from hashlib import sha256
import hmac, json, pytest
from app.main import app
from app.dependencies.auth import get_current_user
from app.models.incident import Incident
from app.models.rule import Rule
from app.models.easyconnect_config import EasyConnectConfig

@pytest.mark.asyncio
async def test_incident_queue_and_mutations_are_scoped_to_verified_owner(workspace):
    client, session, owner, other = workspace
    mine = Incident(user_id=owner.id, severity="WARNING", status="open", type="Transfer",
                    title="Signal % threshold", first_seen_at=datetime.utcnow(), last_seen_at=datetime.utcnow())
    theirs = Incident(user_id=other.id, severity="WARNING", status="open", type="Transfer",
                      title="Signal elsewhere", first_seen_at=datetime.utcnow(), last_seen_at=datetime.utcnow())
    session.add_all([mine, theirs])
    session.commit()

    assert (await client.get("/api/incidents")).status_code == 401
    owner.is_verified = False
    app.dependency_overrides[get_current_user] = lambda: owner
    assert (await client.get("/api/incidents")).status_code == 403
    owner.is_verified = True

    listed = (await client.get("/api/incidents", params={"q": "%", "severity": "warning", "status": "open"})).json()
    assert listed["total"] == 1
    assert [item["id"] for item in listed["incidents"]] == [str(mine.id)]
    unfiltered = (await client.get("/api/incidents")).json()
    assert unfiltered["total"] == 1
    assert (await client.get(f"/api/incidents/{theirs.id}")).status_code == 404
    assert (await client.patch(f"/api/incidents/{theirs.id}", json={"status": "resolved"})).status_code == 404
    assert theirs.status == "open"

    endpoint = f"/api/incidents/{mine.id}"
    assert (await client.patch(endpoint, json={"status": "unsupported"})).status_code == 422
    assert (await client.patch(endpoint, json={"status": "acknowledged"})).json()["status"] == "acknowledged"
    assert (await client.patch(endpoint, json={"status": "resolved"})).json()["status"] == "resolved"
    first_resolution = mine.resolved_at
    assert first_resolution is not None
    assert (await client.patch(endpoint, json={"status": "resolved"})).status_code == 200
    assert mine.resolved_at == first_resolution
    assert (await client.get(endpoint)).json()["related_events"] == []


@pytest.mark.asyncio
async def test_signed_feed_uses_its_owner_rules_and_links_evidence(workspace):
    client, session, owner, other = workspace
    session.add_all([
        EasyConnectConfig(user_id=owner.id, alert_id="shared-alert", webhook_secret="fixture-one"),
        EasyConnectConfig(user_id=other.id, alert_id="shared-alert", webhook_secret="fixture-two"),
        Rule(user_id=owner.id, name="Owner transfer", severity="WARNING", type="Transfer",
             conditions_json={"event_name": "Transfer", "amount_greater_than": 500}),
        Rule(user_id=other.id, name="Other transfer", severity="WARNING", type="Transfer",
             conditions_json={"event_name": "Transfer"}),
    ])
    session.commit()
    body = json.dumps({
        "alert_id": "shared-alert", "event_type": "Transfer", "amount": 900,
        "tx_hash": "fixture-transfer", "timestamp": "2025-12-06T11:30:00Z",
    }).encode()
    path = "/webhook/qubic/events"
    assert (await client.post(path, content=body)).status_code == 401
    assert (await client.post(path, content=body, headers={"X-Signature": "invalid"})).status_code == 401

    signature = hmac.new(b"fixture-one", body, sha256).hexdigest()
    result = await client.post(path, content=body, headers={"X-Signature": signature})
    assert result.status_code == 200, result.text
    assert result.json()["incidents_created"] == 1

    app.dependency_overrides[get_current_user] = lambda: owner
    queue = (await client.get("/api/incidents")).json()
    assert [incident["title"] for incident in queue["incidents"]] == ["Owner transfer"]
    incident_id = queue["incidents"][0]["id"]
    evidence = (await client.get(f"/api/incidents/{incident_id}")).json()["related_events"]
    assert len(evidence) == 1
    assert evidence[0]["event_name"] == "Transfer"
    assert evidence[0]["tx_hash"] == "fixture-transfer"

    app.dependency_overrides[get_current_user] = lambda: other
    assert (await client.get("/api/incidents")).json()["total"] == 0
    assert (await client.get(f"/api/incidents/{incident_id}")).status_code == 404
