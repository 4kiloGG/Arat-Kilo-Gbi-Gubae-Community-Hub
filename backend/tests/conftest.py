"""Shared SQLite fixtures; tests do not require a running PostgreSQL server."""

from datetime import datetime, timedelta, timezone
import secrets

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth.security import hash_access_token, hash_password
from app.bible_study import models as _bible_models  # noqa: F401
from app.db import public_models as _public_models  # noqa: F401
from app.db.base import Base
from app.db.public_models import AuthSession, User
from app.db.session import get_session
from app.main import create_app


@pytest.fixture
def session_factory():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    ).execution_options(schema_translate_map={"gg": None})
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    try:
        yield factory
    finally:
        Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture
def api_client(session_factory):
    application = create_app()

    def override_session():
        with session_factory() as session:
            yield session

    application.dependency_overrides[get_session] = override_session
    return TestClient(application)


@pytest.fixture
def user_factory(session_factory):
    password_hash = hash_password("correct horse battery staple")

    def create_user(phone, full_name, status="active"):
        now = datetime.now(timezone.utc)
        with session_factory() as session:
            user = User(
                phone=phone,
                full_name=full_name,
                gender="male",
                password_hash=password_hash,
                status=status,
                consented_at=now if status == "active" else None,
            )
            session.add(user)
            session.flush()
            user_id = user.id
            session.commit()
        return user_id

    return create_user


@pytest.fixture
def session_token_factory(session_factory):
    def create_token(user_id, lifetime=timedelta(hours=1)):
        token = secrets.token_urlsafe(32)
        now = datetime.now(timezone.utc)
        with session_factory() as session:
            session.add(
                AuthSession(
                    token_hash=hash_access_token(token),
                    user_id=user_id,
                    created_at=now,
                    expires_at=now + lifetime,
                )
            )
            session.commit()
        return token

    return create_token
