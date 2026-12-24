"""Public API response schemas for Bible study."""

from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class ReadingPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    testament: str
    yearEc: int | None


class ReadingPlanListResponse(BaseModel):
    items: list[ReadingPlanResponse]


class ReadingItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    scheduleNumber: int = Field(ge=1)
    weekNumber: int = Field(ge=1)
    dayNumber: int | None = Field(default=None, ge=1)
    weekday: str
    date: date | None
    passage: str
    verseCount: int | None = Field(default=None, ge=0)
    isRestDay: bool
    topic: str | None
    linkUrl: str | None


class ReadingItemListResponse(BaseModel):
    items: list[ReadingItemResponse]
