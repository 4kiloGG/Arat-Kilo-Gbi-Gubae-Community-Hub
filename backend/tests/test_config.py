from app.core.config import get_settings
from datetime import date


def test_settings_read_database_url_and_multiple_origins(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "sqlite:///test.db")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:5173, https://example.test")
    monkeypatch.setenv("NEW_TESTAMENT_ANCHOR_DATE", "2026-12-26")

    settings = get_settings()

    assert settings.database_url == "sqlite:///test.db"
    assert settings.cors_origins == ("http://localhost:5173", "https://example.test")
    assert settings.curriculum_anchor_date == date(2026, 12, 24)
    assert settings.new_testament_anchor_date == date(2026, 12, 26)
    assert settings.old_curriculum_anchor_passage == "ኦሪት ዘኍልቍ 1"
    assert settings.new_curriculum_anchor_passage == "ሉቃስ 1"


def test_settings_have_safe_local_development_defaults(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    monkeypatch.delenv("NEW_TESTAMENT_ANCHOR_DATE", raising=False)

    settings = get_settings()

    assert settings.database_url.startswith("postgresql+psycopg://")
    assert settings.cors_origins == ("http://localhost:5173",)
    assert settings.curriculum_anchor_date == date(2026, 12, 24)
    assert settings.new_testament_anchor_date == date(2026, 12, 25)


def test_settings_normalize_supabase_postgres_schemes(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://postgres:secret@db.example.supabase.co:5432/postgres?sslmode=require")
    assert get_settings().database_url == "postgresql+psycopg://postgres:secret@db.example.supabase.co:5432/postgres?sslmode=require"

    monkeypatch.setenv("DATABASE_URL", "postgres://postgres:secret@db.example.supabase.co:5432/postgres")
    assert get_settings().database_url == "postgresql+psycopg://postgres:secret@db.example.supabase.co:5432/postgres"
