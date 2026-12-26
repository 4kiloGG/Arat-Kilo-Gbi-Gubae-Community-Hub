"""HTTP routes for the public Bible study API."""

from fastapi import APIRouter, Depends, HTTPException, Path
from sqlalchemy.orm import Session

from app.bible_study.repository import BibleStudyRepository
from app.bible_study.schemas import (
    ReadingItemListResponse,
    ReadingItemResponse,
    ReadingPlanListResponse,
    ReadingPlanResponse,
)
from app.bible_study.service import BibleStudyService, ReadingPlanNotFound
from app.core.config import get_settings
from app.db.session import get_session

router = APIRouter(tags=["Bible study"])


def get_bible_study_service(session: Session = Depends(get_session)) -> BibleStudyService:
    settings = get_settings()
    return BibleStudyService(
        BibleStudyRepository(session),
        anchor_passages={
            "old": settings.old_curriculum_anchor_passage,
            "new": settings.new_curriculum_anchor_passage,
        },
        anchor_dates={
            "old": settings.curriculum_anchor_date,
            "new": settings.new_testament_anchor_date,
        },
    )


@router.get("/reading-plans", response_model=ReadingPlanListResponse, operation_id="listReadingPlans")
def list_reading_plans(
    service: BibleStudyService = Depends(get_bible_study_service),
) -> ReadingPlanListResponse:
    return ReadingPlanListResponse(
        items=[ReadingPlanResponse.model_validate(plan) for plan in service.list_active_plans()]
    )


@router.get(
    "/reading-plans/{planId}/items",
    response_model=ReadingItemListResponse,
    operation_id="listReadingPlanItems",
)
def list_reading_plan_items(
    plan_id: str = Path(alias="planId"),
    service: BibleStudyService = Depends(get_bible_study_service),
) -> ReadingItemListResponse:
    try:
        items = service.list_plan_items(int(plan_id))
    except ValueError as error:
        raise HTTPException(status_code=404, detail="Reading plan not found") from error
    except ReadingPlanNotFound as error:
        raise HTTPException(status_code=404, detail="Reading plan not found") from error
    return ReadingItemListResponse(
        items=[ReadingItemResponse.model_validate(item) for item in items]
    )
