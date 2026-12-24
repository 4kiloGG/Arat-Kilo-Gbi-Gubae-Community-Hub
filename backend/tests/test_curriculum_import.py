from pathlib import Path

import pytest
from sqlalchemy import select

from app.bible_study.curriculum_import import load_curricula, parse_curricula
from app.bible_study.models import ReadingItem, ReadingPlan

SOURCE_DIR = Path(__file__).resolve().parents[2] / "docs" / "bible_study"


def test_csv_curricula_parse_schedule_rows_and_rest_days():
    curricula = parse_curricula(SOURCE_DIR)
    new_testament = curricula["new"]
    old_testament = curricula["old"]

    assert len(new_testament) == 235
    assert sum(item.is_rest_day for item in new_testament) == 33
    assert sum(item.day_number is not None for item in new_testament) == 202
    assert new_testament[0].passage == "ማቴዎስ 1 እና 2"
    assert new_testament[0].day_number == 1
    assert new_testament[0].link_url == "https://www.bible.com/bible/3867/MAT.1"
    assert sum(item.link_url is not None for item in new_testament) == 202
    assert new_testament[5].is_rest_day is True
    assert new_testament[5].day_number is None

    assert len(old_testament) == 326
    assert sum(item.link_url is not None for item in old_testament) == 280
    assert old_testament[0].link_url == "https://www.bible.com/bible/3867/GEN.1"
    assert sum(item.is_rest_day for item in old_testament) == 46
    assert sum(item.day_number is not None for item in old_testament) == 280
    assert [item.day_number for item in old_testament if item.day_number is not None] == list(range(1, 281))
    assert old_testament[6].weekday == "ማክሰኞ"
    assert old_testament[6].passage == "ኦሪት ዘፍጥረት 11 - 12"


def test_curriculum_import_is_idempotent(session_factory):
    with session_factory() as session:
        first_counts = load_curricula(session, SOURCE_DIR)

    with session_factory() as session:
        second_counts = load_curricula(session, SOURCE_DIR)
        plans = list(session.scalars(select(ReadingPlan).order_by(ReadingPlan.testament)))
        items = list(session.scalars(select(ReadingItem)))

    assert first_counts == {"new": 235, "old": 326}
    assert second_counts == first_counts
    assert len(plans) == 2
    assert len(items) == 561
    assert sum(item.link_url is not None for item in items) == 482


def test_curriculum_import_refuses_to_overwrite_different_saved_data(session_factory):
    with session_factory() as session:
        session.add(ReadingPlan(id=90, testament="new", title="Different", is_active=True))
        session.add(
            ReadingItem(
                id=91,
                plan_id=90,
                schedule_no=1,
                week_no=1,
                day_no=1,
                weekday="Tuesday",
                passage="A different reading",
                is_rest_day=False,
            )
        )
        session.commit()

    with session_factory() as session:
        with pytest.raises(ValueError, match="refusing to replace"):
            load_curricula(session, SOURCE_DIR)
