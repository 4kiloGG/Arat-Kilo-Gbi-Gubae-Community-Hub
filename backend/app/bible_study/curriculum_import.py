"""Parse the reviewed spreadsheet exports and load them into PostgreSQL."""

import csv
import json
import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.bible_study.models import ReadingItem, ReadingPlan

CURRICULUM_FILES = {
    "new": "ሐዲስ ኪዳን መጽሐፍ ቅዱስ ጥናት - የሐዲስ ኪዳን የንባብ ሰሌዳ.csv",
    "old": "የብሉይ ኪዳን የጊዜ ሰሌዳ - Sheet1.csv",
}
CURRICULUM_TITLES = {"new": "ሐዲስ ኪዳን", "old": "ብሉይ ኪዳን"}


@dataclass(frozen=True)
class CurriculumEntry:
    schedule_number: int
    week_number: int
    day_number: int | None
    weekday: str
    passage: str
    verse_count: int | None
    is_rest_day: bool
    link_url: str | None


def _parse_number(value: str) -> int | None:
    match = re.search(r"\d+", value.replace(",", ""))
    return int(match.group()) if match else None


def parse_curriculum(
    path: Path, testament: str, links_path: Path | None = None
) -> list[CurriculumEntry]:
    """Read schedule rows in source order and normalize inconsistent day labels."""
    if testament not in CURRICULUM_FILES:
        raise ValueError(f"Unsupported testament: {testament}")

    entries: list[CurriculumEntry] = []
    reading_day = 0
    links: dict[str, str] = {}
    if links_path is not None and links_path.exists():
        links = json.loads(links_path.read_text(encoding="utf-8"))
    with path.open(encoding="utf-8-sig", newline="") as source:
        for source_row, row in enumerate(csv.reader(source), start=1):
            if len(row) < 5:
                continue
            week_number = _parse_number(row[0])
            passage = row[3].strip()
            if week_number is None or not passage:
                continue

            source_day_label = row[1].strip()
            weekday = row[2].strip()
            is_rest_day = source_day_label == "-" or "የእረፍትና የማካካሻ ቀን" in passage
            day_number = _parse_number(source_day_label) if testament == "new" else None
            if not is_rest_day:
                reading_day += 1
                # The Old Testament export repeats/misplaces day labels. Source order is
                # authoritative there; the New Testament file has numeric reading labels.
                if testament == "old" or day_number is None:
                    day_number = reading_day

            entries.append(
                CurriculumEntry(
                    schedule_number=len(entries) + 1,
                    week_number=week_number,
                    day_number=None if is_rest_day else day_number,
                    weekday=weekday,
                    passage=passage,
                    verse_count=_parse_number(row[4]),
                    is_rest_day=is_rest_day,
                    link_url=_safe_https_url(links.get(str(source_row))),
                )
            )

    if not entries:
        raise ValueError(f"No schedule entries found in {path}")
    if any(not entry.weekday for entry in entries):
        raise ValueError(f"A schedule entry has no weekday in {path}")
    return entries


def _safe_https_url(value: str | None) -> str | None:
    if not value:
        return None
    parsed = urlparse(value)
    return value if parsed.scheme == "https" and parsed.netloc else None


def parse_curricula(directory: Path) -> dict[str, list[CurriculumEntry]]:
    return {
        testament: parse_curriculum(
            directory / filename,
            testament,
            directory / f"{testament}-testament-links.json",
        )
        for testament, filename in CURRICULUM_FILES.items()
    }


def load_curricula(session: Session, directory: Path) -> dict[str, int]:
    """Insert both curricula once; refuse to overwrite different existing readings."""
    parsed = parse_curricula(directory)
    counts: dict[str, int] = {}
    for testament, entries in parsed.items():
        plan = session.scalar(
            select(ReadingPlan)
            .where(ReadingPlan.testament == testament)
            .order_by(ReadingPlan.is_active.desc(), ReadingPlan.id)
        )
        if plan is None:
            plan = ReadingPlan(
                testament=testament,
                title=CURRICULUM_TITLES[testament],
                year_ec=None,
                is_active=True,
            )
            session.add(plan)
            session.flush()
        else:
            saved = list(
                session.scalars(
                    select(ReadingItem)
                    .where(ReadingItem.plan_id == plan.id)
                    .order_by(ReadingItem.schedule_no)
                )
            )
            if saved:
                matches = len(saved) == len(entries) and all(
                    (row.schedule_no, row.week_no, row.day_no, row.weekday, row.passage,
                     row.verse_count, row.is_rest_day)
                    == (item.schedule_number, item.week_number, item.day_number, item.weekday,
                        item.passage, item.verse_count, item.is_rest_day)
                    for row, item in zip(saved, entries, strict=True)
                )
                if not matches:
                    raise ValueError(
                        f"The {testament} reading plan already contains different data; "
                        "refusing to replace it."
                    )
                for row, item in zip(saved, entries, strict=True):
                    row.link_url = item.link_url
                counts[testament] = len(saved)
                continue

        plan.title = CURRICULUM_TITLES[testament]
        plan.year_ec = None
        plan.is_active = True
        session.add_all(
            [
                ReadingItem(
                    plan_id=plan.id,
                    schedule_no=item.schedule_number,
                    week_no=item.week_number,
                    day_no=item.day_number,
                    weekday=item.weekday,
                    passage=item.passage,
                    verse_count=item.verse_count,
                    is_rest_day=item.is_rest_day,
                    reading_date=None,
                    topic=None,
                    link_url=item.link_url,
                )
                for item in entries
            ]
        )
        counts[testament] = len(entries)

    session.commit()
    return counts
