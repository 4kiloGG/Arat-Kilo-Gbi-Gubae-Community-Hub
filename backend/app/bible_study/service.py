"""Use cases and API mapping for Bible study data."""

from dataclasses import dataclass
from datetime import date, timedelta

from app.bible_study.repository import BibleStudyRepository


class ReadingPlanNotFound(Exception):
    """Raised when a plan is missing or inactive."""


ANCHOR_PASSAGES = {"old": "ኦሪት ዘኍልቍ 1", "new": "ሉቃስ 1"}
AMHARIC_WEEKDAYS = ("ሰኞ", "ማክሰኞ", "ረቡዕ", "ሐሙስ", "ዓርብ", "ቅዳሜ", "እሁድ")


@dataclass(frozen=True)
class ReadingPlanData:
    id: str
    title: str
    testament: str
    yearEc: int | None


@dataclass(frozen=True)
class ReadingItemData:
    id: str
    scheduleNumber: int
    weekNumber: int
    dayNumber: int | None
    weekday: str
    date: date | None
    passage: str
    verseCount: int | None
    isRestDay: bool
    topic: str | None
    linkUrl: str | None


class BibleStudyService:
    def __init__(
        self,
        repository: BibleStudyRepository,
        anchor_date: date | None = None,
        anchor_passages: dict[str, str] | None = None,
        anchor_dates: dict[str, date] | None = None,
    ):
        self.repository = repository
        self.anchor_date = anchor_date
        self.anchor_passages = anchor_passages or ANCHOR_PASSAGES
        self.anchor_dates = anchor_dates or {}

    def list_active_plans(self) -> list[ReadingPlanData]:
        return [
            ReadingPlanData(str(plan.id), plan.title, plan.testament, plan.year_ec)
            for plan in self.repository.list_active_plans()
        ]

    def list_plan_items(self, plan_id: int) -> list[ReadingItemData]:
        plan = self.repository.get_active_plan(plan_id)
        if plan is None:
            raise ReadingPlanNotFound
        items = self.repository.list_items(plan_id)
        anchor_passage = self.anchor_passages.get(plan.testament)
        anchor_date = self.anchor_dates.get(plan.testament, self.anchor_date)
        anchor_item = next((item for item in items if item.passage == anchor_passage), None)
        result = []
        for item in items:
            reading_date = item.reading_date
            if anchor_item is not None and anchor_date is not None and reading_date is None:
                reading_date = anchor_date + timedelta(
                    days=item.schedule_no - anchor_item.schedule_no
                )
            weekday = (
                AMHARIC_WEEKDAYS[reading_date.weekday()]
                if anchor_item is not None and reading_date is not None
                else item.weekday
            )
            result.append(
                ReadingItemData(
                    id=str(item.id),
                    scheduleNumber=item.schedule_no,
                    weekNumber=item.week_no,
                    dayNumber=item.day_no,
                    weekday=weekday,
                    date=reading_date,
                    passage=item.passage,
                    verseCount=item.verse_count,
                    isRestDay=item.is_rest_day,
                    topic=item.topic,
                    linkUrl=item.link_url,
                )
            )
        return result
