"""Verify Phase 1 SQLAlchemy models and Alembic migration chain."""

from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, inspect
from sqlalchemy.pool import StaticPool

from app.bible_study import models as _bible_models  # noqa: F401
from app.db import public_models as _public_models  # noqa: F401
from app.db.base import Base


def test_all_phase1_tables_create_cleanly_in_sqlite():
    engine = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    ).execution_options(schema_translate_map={"gg": None})
    Base.metadata.create_all(engine)

    inspector = inspect(engine)
    table_names = set(inspector.get_table_names())
    expected = {
        "reading_plans",
        "reading_items",
        "users",
        "sessions",
        "admin_permission_grants",
        "divisions",
        "media_assets",
        "posts",
        "events",
        "event_occurrences",
        "resources",
        "resource_chapters",
        "hymns",
        "hymn_media",
        "albums",
        "album_photos",
        "volunteer_opportunities",
        "volunteer_signups",
        "service_requests",
        "fundraising_projects",
        "content_blocks",
        "history_milestones",
        "leadership_teams",
        "social_links",
    }
    assert expected.issubset(table_names)
    engine.dispose()


def test_alembic_has_single_head_at_volunteering_admin_access():
    backend_dir = Path(__file__).resolve().parents[1]
    config = Config(str(backend_dir / "alembic.ini"))
    config.set_main_option("script_location", str(backend_dir / "migrations"))
    script = ScriptDirectory.from_config(config)

    assert script.get_heads() == ["0004_volunteering_admin_access"]
