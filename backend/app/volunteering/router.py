"""Public volunteer listings, member signups, and volunteer-admin operations."""

from datetime import datetime, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth.security import get_current_user, require_admin_permission
from app.db.public_models import (
    Division,
    User,
    VolunteerOpportunity,
    VolunteerSignup,
)
from app.db.session import get_session

router = APIRouter(tags=["Volunteering"])
PAGE_SIZE_MAX = 100
BIGINT_MAX = 9_223_372_036_854_775_807
manage_volunteering = require_admin_permission("volunteering.manage")


class VolunteerOpportunityInput(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    division_id: str = Field(
        alias="divisionId",
        pattern=r"^[1-9]\d*$",
        max_length=19,
    )
    title: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    starts_at: AwareDatetime | None = Field(default=None, alias="startsAt")
    location: str | None = Field(default=None, max_length=500)
    capacity: int | None = Field(default=None, gt=0)
    urgent: bool = False


class VolunteerOpportunityUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    division_id: str | None = Field(
        default=None,
        alias="divisionId",
        pattern=r"^[1-9]\d*$",
        max_length=19,
    )
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    starts_at: AwareDatetime | None = Field(default=None, alias="startsAt")
    location: str | None = Field(default=None, max_length=500)
    capacity: int | None = Field(default=None, gt=0)
    urgent: bool | None = None
    status: Literal["open", "closed", "cancelled"] | None = None


class VolunteerOpportunityResponse(BaseModel):
    id: str
    title: str
    description: str | None
    startsAt: AwareDatetime | None
    location: str | None
    capacity: int | None
    urgent: bool
    status: Literal["open", "closed", "cancelled"]


class VolunteerOpportunityPage(BaseModel):
    items: list[VolunteerOpportunityResponse]
    page: int
    pageSize: int
    total: int
    urgentTotal: int


class VolunteerSignupResponse(BaseModel):
    opportunityId: str
    userId: str
    signedAt: AwareDatetime


class VolunteerSignupItem(BaseModel):
    userId: str
    fullName: str
    signedAt: AwareDatetime


class VolunteerSignupPage(BaseModel):
    items: list[VolunteerSignupItem]
    page: int
    pageSize: int
    total: int


def _opportunity_response(opportunity: VolunteerOpportunity) -> VolunteerOpportunityResponse:
    return VolunteerOpportunityResponse(
        id=str(opportunity.id),
        title=opportunity.title,
        description=opportunity.description,
        startsAt=_as_utc(opportunity.starts_at),
        location=opportunity.location,
        capacity=opportunity.capacity,
        urgent=opportunity.is_urgent,
        status=opportunity.status,
    )


def _as_utc(value: datetime | None) -> datetime | None:
    if value is not None:
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
    return value


def _page(
    session: Session,
    statement,
    filters: list,
    page: int,
    page_size: int,
    urgent_count_filters: list | None = None,
) -> VolunteerOpportunityPage:
    total = session.scalar(
        select(func.count()).select_from(VolunteerOpportunity).where(*filters)
    ) or 0
    urgent_filters = [
        *(urgent_count_filters if urgent_count_filters is not None else filters),
        VolunteerOpportunity.is_urgent.is_(True),
    ]
    urgent_total = session.scalar(
        select(func.count()).select_from(VolunteerOpportunity).where(*urgent_filters)
    ) or 0
    opportunities = session.scalars(
        statement.offset((page - 1) * page_size).limit(page_size)
    ).all()
    return VolunteerOpportunityPage(
        items=[_opportunity_response(opportunity) for opportunity in opportunities],
        page=page,
        pageSize=page_size,
        total=total,
        urgentTotal=urgent_total,
    )


@router.get(
    "/volunteer-opportunities",
    response_model=VolunteerOpportunityPage,
    operation_id="listVolunteerOpportunities",
)
def list_volunteer_opportunities(
    session: Annotated[Session, Depends(get_session)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=PAGE_SIZE_MAX)] = 20,
    urgent_only: Annotated[bool, Query(alias="urgentOnly")] = True,
) -> VolunteerOpportunityPage:
    urgent_count_filters = [VolunteerOpportunity.status == "open"]
    filters = list(urgent_count_filters)
    if urgent_only:
        filters.append(VolunteerOpportunity.is_urgent.is_(True))
    statement = (
        select(VolunteerOpportunity)
        .where(*filters)
        .order_by(VolunteerOpportunity.starts_at.asc(), VolunteerOpportunity.id.asc())
    )
    return _page(
        session,
        statement,
        filters,
        page,
        page_size,
        urgent_count_filters=urgent_count_filters,
    )


@router.get(
    "/admin/volunteer-opportunities",
    response_model=VolunteerOpportunityPage,
    operation_id="listManagedVolunteerOpportunities",
)
def list_managed_volunteer_opportunities(
    _user: Annotated[User, Depends(manage_volunteering)],
    session: Annotated[Session, Depends(get_session)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=PAGE_SIZE_MAX)] = 20,
) -> VolunteerOpportunityPage:
    filters: list = []
    statement = select(VolunteerOpportunity).order_by(
        VolunteerOpportunity.starts_at.asc(), VolunteerOpportunity.id.asc()
    )
    return _page(session, statement, filters, page, page_size)


@router.post(
    "/admin/volunteer-opportunities",
    response_model=VolunteerOpportunityResponse,
    status_code=status.HTTP_201_CREATED,
    operation_id="createVolunteerOpportunity",
)
def create_volunteer_opportunity(
    request: VolunteerOpportunityInput,
    _user: Annotated[User, Depends(manage_volunteering)],
    session: Annotated[Session, Depends(get_session)],
) -> VolunteerOpportunityResponse:
    division_id = int(request.division_id)
    if division_id > BIGINT_MAX:
        raise HTTPException(status_code=422, detail="Division ID is outside the supported range")
    division = session.get(Division, division_id)
    if division is None or not division.is_active:
        raise HTTPException(status_code=404, detail="Active division not found")
    title = request.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="Title cannot be blank")

    opportunity = VolunteerOpportunity(
        division_id=division_id,
        title=title,
        description=request.description,
        starts_at=request.starts_at,
        location=request.location,
        capacity=request.capacity,
        is_urgent=request.urgent,
        status="open",
    )
    session.add(opportunity)
    session.flush()
    response = _opportunity_response(opportunity)
    session.commit()
    return response


@router.patch(
    "/admin/volunteer-opportunities/{opportunityId}",
    response_model=VolunteerOpportunityResponse,
    operation_id="updateVolunteerOpportunity",
)
def update_volunteer_opportunity(
    opportunity_id: Annotated[int, Path(alias="opportunityId", gt=0, le=BIGINT_MAX)],
    request: VolunteerOpportunityUpdate,
    _user: Annotated[User, Depends(manage_volunteering)],
    session: Annotated[Session, Depends(get_session)],
) -> VolunteerOpportunityResponse:
    updates = request.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=422, detail="At least one field must be provided")
    if any(
        updates.get(field) is None
        for field in ("division_id", "title", "urgent", "status")
        if field in updates
    ):
        raise HTTPException(status_code=422, detail="Required fields cannot be set to null")

    opportunity = session.get(VolunteerOpportunity, opportunity_id)
    if opportunity is None:
        raise HTTPException(status_code=404, detail="Volunteer opportunity not found")

    division_id = updates.pop("division_id", None)
    if division_id is not None:
        parsed_division_id = int(division_id)
        if parsed_division_id > BIGINT_MAX:
            raise HTTPException(status_code=422, detail="Division ID is outside the supported range")
        division = session.get(Division, parsed_division_id)
        if division is None or not division.is_active:
            raise HTTPException(status_code=404, detail="Active division not found")
        opportunity.division_id = parsed_division_id

    field_map = {
        "starts_at": "starts_at",
        "title": "title",
        "description": "description",
        "location": "location",
        "capacity": "capacity",
        "urgent": "is_urgent",
        "status": "status",
    }
    for field, value in updates.items():
        setattr(opportunity, field_map[field], value.strip() if field == "title" else value)
    if opportunity.title == "":
        raise HTTPException(status_code=422, detail="Title cannot be blank")

    response = _opportunity_response(opportunity)
    session.commit()
    return response


@router.post(
    "/volunteer-opportunities/{opportunityId}/signups",
    response_model=VolunteerSignupResponse,
    status_code=status.HTTP_201_CREATED,
    operation_id="signUpForVolunteerOpportunity",
)
def sign_up_for_volunteer_opportunity(
    opportunity_id: Annotated[int, Path(alias="opportunityId", gt=0, le=BIGINT_MAX)],
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[Session, Depends(get_session)],
) -> VolunteerSignupResponse:
    opportunity = session.scalar(
        select(VolunteerOpportunity)
        .where(VolunteerOpportunity.id == opportunity_id)
        .with_for_update()
    )
    if opportunity is None or opportunity.status != "open":
        raise HTTPException(status_code=404, detail="Open volunteer opportunity not found")

    signup = session.get(VolunteerSignup, (opportunity_id, user.id))
    if signup is not None and signup.cancelled_at is None:
        raise HTTPException(status_code=409, detail="You have already signed up")

    if opportunity.capacity is not None:
        active_count = session.scalar(
            select(func.count())
            .select_from(VolunteerSignup)
            .where(
                VolunteerSignup.opportunity_id == opportunity_id,
                VolunteerSignup.cancelled_at.is_(None),
            )
        ) or 0
        if active_count >= opportunity.capacity:
            raise HTTPException(status_code=409, detail="This opportunity is full")

    now = datetime.now(timezone.utc)
    if signup is None:
        signup = VolunteerSignup(
            opportunity_id=opportunity_id,
            user_id=user.id,
            signed_at=now,
        )
        session.add(signup)
    else:
        signup.signed_at = now
        signup.cancelled_at = None
    session.commit()
    return VolunteerSignupResponse(
        opportunityId=str(opportunity.id),
        userId=str(user.id),
        signedAt=now,
    )


@router.get(
    "/admin/volunteer-opportunities/{opportunityId}/signups",
    response_model=VolunteerSignupPage,
    operation_id="listVolunteerOpportunitySignups",
)
def list_volunteer_opportunity_signups(
    opportunity_id: Annotated[int, Path(alias="opportunityId", gt=0, le=BIGINT_MAX)],
    _user: Annotated[User, Depends(manage_volunteering)],
    session: Annotated[Session, Depends(get_session)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=PAGE_SIZE_MAX)] = 20,
) -> VolunteerSignupPage:
    if session.get(VolunteerOpportunity, opportunity_id) is None:
        raise HTTPException(status_code=404, detail="Volunteer opportunity not found")

    filters = [
        VolunteerSignup.opportunity_id == opportunity_id,
        VolunteerSignup.cancelled_at.is_(None),
    ]
    total = session.scalar(
        select(func.count()).select_from(VolunteerSignup).where(*filters)
    ) or 0
    rows = session.execute(
        select(VolunteerSignup, User)
        .join(User, User.id == VolunteerSignup.user_id)
        .where(*filters)
        .order_by(VolunteerSignup.signed_at, VolunteerSignup.user_id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return VolunteerSignupPage(
        items=[
            VolunteerSignupItem(
                userId=str(user.id),
                fullName=user.full_name,
                signedAt=_as_utc(signup.signed_at),
            )
            for signup, user in rows
        ],
        page=page,
        pageSize=page_size,
        total=total,
    )
