"""Database access for Bible study; kept separate from HTTP and business rules."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.bible_study.models import ReadingItem, ReadingPlan


class BibleStudyRepository:
    def __init__(self, session: Session):
        self.session = session

    def list_active_plans(self) -> list[ReadingPlan]:
        statement = select(ReadingPlan).where(ReadingPlan.is_active.is_(True)).order_by(
            ReadingPlan.year_ec, ReadingPlan.id
        )
        return list(self.session.scalars(statement))

    def get_active_plan(self, plan_id: int) -> ReadingPlan | None:
        statement = select(ReadingPlan).where(
            ReadingPlan.id == plan_id, ReadingPlan.is_active.is_(True)
        )
        return self.session.scalar(statement)

    def list_items(self, plan_id: int) -> list[ReadingItem]:
        statement = select(ReadingItem).where(ReadingItem.plan_id == plan_id).order_by(
            ReadingItem.schedule_no, ReadingItem.id
        )
        return list(self.session.scalars(statement))
