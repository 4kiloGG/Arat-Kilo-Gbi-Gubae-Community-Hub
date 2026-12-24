"""CLI for loading the reviewed Bible study CSV schedules into the database."""

import argparse
from pathlib import Path

from app.bible_study.curriculum_import import load_curricula, parse_curricula
from app.db.session import SessionFactory


def main() -> None:
    repository_root = Path(__file__).resolve().parents[3]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--source-dir",
        type=Path,
        default=repository_root / "docs" / "bible_study",
        help="Directory containing the Old and New Testament CSV files.",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate and count source rows without connecting to the database.",
    )
    args = parser.parse_args()

    if args.check:
        for testament, entries in parse_curricula(args.source_dir).items():
            rest_days = sum(item.is_rest_day for item in entries)
            print(f"{testament}: {len(entries)} schedule rows ({rest_days} rest days)")
        return

    with SessionFactory.begin() as session:
        counts = load_curricula(session, args.source_dir)
    for testament, count in counts.items():
        print(f"Loaded {count} {testament} Testament schedule rows.")


if __name__ == "__main__":
    main()
