"""Provider contract fixtures; these tests never call Gemini."""
from datetime import datetime
import json
from types import SimpleNamespace
import pytest
from sqlalchemy import select
from app.config import settings
from app.models.ai_detection import AIDetection
from app.models.event import NormalizedEvent
from app.services.ai_detection_engine import AIDetectionEngine, genai
from conftest import TestDatabaseSession

analysis = {'anomaly_score': 0.3, 'confidence': 0.8, 'severity': 'LOW',
            'category': 'NormalActivity', 'summary': 'Synthetic provider fixture'}


@pytest.mark.parametrize('text', ['invalid JSON', '{}', json.dumps({**analysis, 'anomaly_score': 2}),
                                  json.dumps({**analysis, 'severity': 'UNKNOWN'})])
def test_invalid_analysis_is_rejected(text):
    with pytest.raises(ValueError):
        AIDetectionEngine()._parse_response(text)


@pytest.mark.asyncio
@pytest.mark.parametrize('valid', [True, False])
async def test_new_sdk_call_persists_only_valid_analysis(workspace, monkeypatch, valid):
    _, session, owner, _ = workspace
    calls = []
    def generate(**kwargs):
        calls.append(kwargs)
        return SimpleNamespace(text=json.dumps(analysis) if valid else 'invalid JSON')
    monkeypatch.setattr(settings, 'GEMINI_API_KEY', 'local-fixture-key')
    monkeypatch.setattr(settings, 'GEMINI_MODEL', 'fixture-model')
    monkeypatch.setattr(settings, 'ENABLE_AI_DETECTION', True)
    monkeypatch.setattr(genai, 'Client', lambda **kwargs: SimpleNamespace(models=SimpleNamespace(generate_content=generate)))
    event = NormalizedEvent(event_name='Transfer', timestamp=datetime.utcnow())
    session.add(event)
    session.flush()
    result = await AIDetectionEngine().analyze_event(event, TestDatabaseSession(session), owner.id)
    assert calls[0]['model'] == 'fixture-model'
    assert 'Transfer' in calls[0]['contents']
    records = session.execute(select(AIDetection)).scalars().all()
    assert len(records) == (1 if valid else 0)
    if valid:
        assert result.user_id == owner.id
        assert result.model_version == 'fixture-model'
    else:
        assert result is None
