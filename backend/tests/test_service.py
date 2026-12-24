from datetime import date

import pytest

from app.bible_study.models import ReadingItem, ReadingPlan
from app.bible_study.service import BibleStudyService, ReadingPlanNotFound


class FakeRepository:
    def __init__(self, plans=(), items=()):
        self.plans = list(plans)
        self.items = list(items)

    def list_active_plans(self):
        return self.plans

    def get_active_plan(self, plan_id):
        return next((plan for plan in self.plans if plan.id == plan_id), None)

    def list_items(self, plan_id):
        return [item for item in self.items if item.plan_id == plan_id]


def test_service_maps_plans_to_public_contract_shape():
    plan = ReadingPlan(id=3, title="New Testament", testament="new", year_ec=2018)

    result = BibleStudyService(FakeRepository(plans=[plan])).list_active_plans()

    assert result[0].id == "3"
    assert result[0].yearEc == 2018


def test_service_maps_items_and_links_to_public_contract_shape():
    plan = ReadingPlan(id=3, title="New Testament", testament="new", year_ec=2018)
    item = ReadingItem(
        id=6,
        plan_id=3,
        schedule_no=1,
        week_no=1,
        day_no=1,
        weekday="Tuesday",
        reading_date=date(2026, 1, 1),
        passage="Matthew 1–2",
        verse_count=48,
        is_rest_day=False,
        topic="The beginning",
        link_url="https://t.me/example",
    )

    result = BibleStudyService(FakeRepository(plans=[plan], items=[item])).list_plan_items(3)

    assert result[0].id == "6"
    assert result[0].scheduleNumber == 1
    assert result[0].weekNumber == 1
    assert result[0].dayNumber == 1
    assert result[0].weekday == "Tuesday"
    assert result[0].date == date(2026, 1, 1)
    assert result[0].verseCount == 48
    assert result[0].isRestDay is False
    assert result[0].linkUrl == "https://t.me/example"


def test_service_hides_items_for_missing_or_inactive_plan():
    service = BibleStudyService(FakeRepository())

    with pytest.raises(ReadingPlanNotFound):
        service.list_plan_items(999)


def test_service_backtracks_and_advances_dates_from_current_passage():
    plan = ReadingPlan(id=4, title="Old Testament", testament="old", year_ec=None)
    items = [
        ReadingItem(id=7, plan_id=4, schedule_no=70, week_no=10, day_no=60, weekday="source", passage="Previous", is_rest_day=False),
        ReadingItem(id=8, plan_id=4, schedule_no=71, week_no=11, day_no=61, weekday="source", passage="ኦሪት ዘኍልቍ 1", is_rest_day=False),
        ReadingItem(id=9, plan_id=4, schedule_no=72, week_no=11, day_no=None, weekday="source", passage="Rest day", is_rest_day=True),
        ReadingItem(id=10, plan_id=4, schedule_no=73, week_no=11, day_no=62, weekday="source", passage="Next", is_rest_day=False),
    ]
    service = BibleStudyService(
        FakeRepository(plans=[plan], items=items),
        anchor_date=date(2026, 12, 24),
    )

    result = service.list_plan_items(4)

    assert [item.date for item in result] == [
        date(2026, 12, 23), date(2026, 12, 24), date(2026, 12, 25), date(2026, 12, 26)
    ]
    assert [item.weekday for item in result] == ["ረቡዕ", "ሐሙስ", "ዓርብ", "ቅዳሜ"]
