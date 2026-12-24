from datetime import date

from app.bible_study.models import ReadingItem, ReadingPlan
from app.bible_study.repository import BibleStudyRepository


def test_repository_returns_only_active_plans_in_year_order(session_factory):
    with session_factory() as session:
        session.add_all(
            [
                ReadingPlan(id=1, title="Later", testament="old", year_ec=2018, is_active=True),
                ReadingPlan(id=2, title="Hidden", testament="new", year_ec=2016, is_active=False),
                ReadingPlan(id=3, title="Earlier", testament="new", year_ec=2016, is_active=True),
            ]
        )
        session.commit()

        plans = BibleStudyRepository(session).list_active_plans()

    assert [plan.title for plan in plans] == ["Earlier", "Later"]


def test_repository_returns_plan_items_by_day(session_factory):
    with session_factory() as session:
        session.add(ReadingPlan(id=10, title="Plan", testament="new", year_ec=2017))
        session.add_all(
            [
                ReadingItem(id=11, plan_id=10, schedule_no=2, week_no=1, day_no=2, weekday="Thu", reading_date=None, passage="Acts 2"),
                ReadingItem(id=12, plan_id=10, schedule_no=1, week_no=1, day_no=1, weekday="Wed", reading_date=date(2026, 1, 1), passage="Acts 1"),
            ]
        )
        session.commit()

        items = BibleStudyRepository(session).list_items(10)

    assert [item.schedule_no for item in items] == [1, 2]
    assert items[0].reading_date == date(2026, 1, 1)
