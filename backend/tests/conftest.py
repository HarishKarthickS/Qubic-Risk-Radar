"""Exercise tenant boundaries and the ingest-to-triage workflow without network services."""
from datetime import datetime
from hashlib import sha256
import hmac
import json
from uuid import uuid4

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import Session
from sqlalchemy.schema import CreateTable

from app.database import Base, get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models.easyconnect_config import EasyConnectConfig
from app.models.incident import Incident
from app.models.rule import Rule
from app.models.user import User
from app.services.ai_detection_engine import ai_detection_engine


@compiles(UUID, "sqlite")
def compile_uuid_for_test(element, compiler, **kw):
    return "CHAR(32)"


@compiles(JSONB, "sqlite")
def compile_jsonb_for_test(element, compiler, **kw):
    return "JSON"


class TestDatabaseSession:
    """Run the route's ORM statements against an isolated in-memory SQL database."""

    __test__ = False

    def __init__(self, session):
        self.session = session
        self.add = session.add
        self.begin_nested = _AsyncSavepoint(session)

    async def execute(self, statement):
        return self.session.execute(statement)

    async def flush(self):
        self.session.flush()

    async def commit(self):
        self.session.commit()

    async def refresh(self, entity):
        self.session.refresh(entity)


class _AsyncSavepoint:
    def __init__(self, session):
        self.session = session

    def __call__(self):
        return self

    async def __aenter__(self):
        self.savepoint = self.session.begin_nested()
        self.savepoint.__enter__()

    async def __aexit__(self, *error):
        return self.savepoint.__exit__(*error)


@pytest_asyncio.fixture
async def workspace(monkeypatch):
    monkeypatch.setattr(ai_detection_engine, "enabled", False)
    engine = create_engine("sqlite://")
    with engine.begin() as connection:
        for table in Base.metadata.sorted_tables:
            connection.execute(CreateTable(table))
    with Session(engine) as session:
        owner = User(id=uuid4(), email="owner@example.invalid", full_name="Owner", password_hash="fixture", is_verified=True)
        other = User(id=uuid4(), email="other@example.invalid", full_name="Other", password_hash="fixture", is_verified=True)
        session.add_all([owner, other])
        session.commit()

        async def database():
            try:
                yield TestDatabaseSession(session)
                session.commit()
            except Exception:
                session.rollback()
                raise

        app.dependency_overrides[get_db] = database
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            try:
                yield client, session, owner, other
            finally:
                app.dependency_overrides.clear()
    engine.dispose()


