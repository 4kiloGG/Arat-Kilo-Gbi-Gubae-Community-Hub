"""Environment-backed settings."""

from dataclasses import dataclass
from datetime import date
import os


@dataclass(frozen=True)
class Settings:
    database_url: str
    cors_origins: tuple[str, ...]
    curriculum_anchor_date: date
    new_testament_anchor_date: date
    old_curriculum_anchor_passage: str
    new_curriculum_anchor_passage: str


def normalize_database_url(raw_url: str) -> str:
    """Ensure PostgreSQL URLs select the installed psycopg v3 driver."""
    if raw_url.startswith("postgres://"):
        return "postgresql+psycopg://" + raw_url[len("postgres://") :]
    if raw_url.startswith("postgresql://"):
        return "postgresql+psycopg://" + raw_url[len("postgresql://") :]
    return raw_url


def get_settings() -> Settings:
    origins = os.getenv("CORS_ORIGINS", "http://localhost:5173")
    raw_database_url = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://gg_api:change-me@localhost:5432/gibi_gubae",
    )
    return Settings(
        database_url=normalize_database_url(raw_database_url),
        cors_origins=tuple(origin.strip() for origin in origins.split(",") if origin.strip()),
        curriculum_anchor_date=date.fromisoformat(
            os.getenv("CURRICULUM_ANCHOR_DATE", "2026-12-24")
        ),
        new_testament_anchor_date=date.fromisoformat(
            os.getenv("NEW_TESTAMENT_ANCHOR_DATE", "2026-12-25")
        ),
        old_curriculum_anchor_passage=os.getenv(
            "OLD_TESTAMENT_ANCHOR_PASSAGE", "ኦሪት ዘኍልቍ 1"
        ),
        new_curriculum_anchor_passage=os.getenv(
            "NEW_TESTAMENT_ANCHOR_PASSAGE", "ሉቃስ 1"
        ),
    )
