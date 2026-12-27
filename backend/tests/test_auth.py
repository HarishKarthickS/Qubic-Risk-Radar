"""Verify token compatibility and password checking without external services."""
from datetime import timedelta
from app.services.auth import create_access_token, verify_access_token, hash_password, verify_password


def test_access_token_roundtrip_and_expiry():
    assert verify_access_token(create_access_token('fixture-user')) == 'fixture-user'
    assert verify_access_token(create_access_token('fixture-user', timedelta(seconds=-1))) is None
    assert verify_access_token('invalid-token') is None


def test_password_roundtrip():
    encoded = hash_password('FixturePassword123!')
    assert verify_password('FixturePassword123!', encoded)
    assert not verify_password('DifferentPassword!', encoded)
    assert not verify_password('FixturePassword123!', 'invalid-hash')
