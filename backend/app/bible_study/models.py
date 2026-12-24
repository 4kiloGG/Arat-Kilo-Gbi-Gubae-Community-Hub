"""Persistence models matching the Bible study tables in the SQL design."""

from datetime import date

from sqlalchemy import BigInteger, Boolean, Date, ForeignKey, Integer, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class ReadingPlan(Base):
    __tablename__ = "reading_plans"
    __table_args__ = {"schema": "gg"}

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True)
    testament: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    year_ec: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    items: Mapped[list["ReadingItem"]] = relationship(
        back_populates="plan", order_by="ReadingItem.schedule_no"
    )


class ReadingItem(Base):
    __tablename__ = "reading_items"
    __table_args__ = {"schema": "gg"}

    id: Mapped[int] = mapped_column(BigInteger().with_variant(Integer, "sqlite"), primary_key=True)
    plan_id: Mapped[int] = mapped_column(
        BigInteger().with_variant(Integer, "sqlite"),
        ForeignKey("gg.reading_plans.id", ondelete="CASCADE"),
        nullable=False,
    )
    schedule_no: Mapped[int] = mapped_column(Integer, nullable=False)
    week_no: Mapped[int] = mapped_column(Integer, nullable=False)
    day_no: Mapped[int | None] = mapped_column(Integer, nullable=True)
    weekday: Mapped[str] = mapped_column(String, nullable=False)
    reading_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    passage: Mapped[str] = mapped_column(String, nullable=False)
    verse_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_rest_day: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    topic: Mapped[str | None] = mapped_column(String, nullable=True)
    link_url: Mapped[str | None] = mapped_column(String, nullable=True)
    plan: Mapped[ReadingPlan] = relationship(back_populates="items")
