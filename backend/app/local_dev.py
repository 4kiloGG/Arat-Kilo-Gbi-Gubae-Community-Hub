"""Initialize a local SQLite database and load the reviewed curricula."""

from pathlib import Path

from app.bible_study.curriculum_import import load_curricula
from app.bible_study import models as _bible_models  # noqa: F401
from app.core.config import get_settings
from app.db import public_models as _public_models  # noqa: F401
from app.db.base import Base
from app.db.session import SessionFactory


def main() -> None:
    settings = get_settings()
    if not settings.database_url.startswith("sqlite"):
        raise SystemExit("Local bootstrap only supports SQLite. Use Alembic for PostgreSQL.")

    bind = SessionFactory.kw["bind"]
    Base.metadata.create_all(bind)
    with bind.begin() as connection:
        columns = {
            row[1] for row in connection.exec_driver_sql("PRAGMA table_info(reading_items)")
        }
        if "link_url" not in columns:
            connection.exec_driver_sql("ALTER TABLE reading_items ADD COLUMN link_url VARCHAR")
    with SessionFactory() as session:
        source_dir = Path(__file__).resolve().parents[2] / "docs" / "bible_study"
        counts = load_curricula(session, source_dir)
    for testament, count in counts.items():
        print(f"Ready: {testament} Testament ({count} schedule rows)")


if __name__ == "__main__":
    main()
