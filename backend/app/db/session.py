"""SQLAlchemy engine and request-scoped sessions."""

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


def make_session_factory(database_url: str) -> sessionmaker[Session]:
    options = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    engine = create_engine(database_url, connect_args=options, pool_pre_ping=True)
    if database_url.startswith("sqlite"):
        engine = engine.execution_options(schema_translate_map={"gg": None})
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


SessionFactory = make_session_factory(get_settings().database_url)


def get_session() -> Generator[Session, None, None]:
    session = SessionFactory()
    try:
        yield session
    finally:
        session.close()
