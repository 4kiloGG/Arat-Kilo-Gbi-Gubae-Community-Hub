# FastAPI backend

This service implements the public Bible study reading-plan endpoints and the health check. It uses FastAPI, SQLAlchemy, Alembic, and PostgreSQL. Routes, use cases, persistence, configuration, and schemas are separate modules so each can be tested independently.

## Local setup

Use Python 3.11 or newer. Create and activate a virtual environment, then install dependencies:

```sh
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Set `DATABASE_URL` and `CORS_ORIGINS` from the root `../.env.example` (in an untracked root `../.env`, the shell, or your deployment environment). For PostgreSQL, migrations create the `gg` schema and application tables.

Start the API server using the root `../.env`:

```sh
python -m uvicorn app.main:app --reload --port 8000 --env-file ../.env
```

To run Alembic migrations or the curriculum importer against Supabase/PostgreSQL from PowerShell, set `$env:DATABASE_URL` in your shell first (neither command loads `../.env` automatically):

```powershell
$env:DATABASE_URL = "<your-supabase-session-pooler-url>"
python -m alembic upgrade head
python -m app.bible_study.load_curricula
```

For a local preview without PostgreSQL, point `DATABASE_URL` to SQLite and bootstrap the schema plus curricula in one command:

```powershell
$env:DATABASE_URL = "sqlite:///./local.db"
python -m app.local_dev
python -m uvicorn app.main:app --reload --port 8000
```

The SQLite database is local development data and is ignored by Git. Production uses PostgreSQL and Alembic.

The service is available at `http://localhost:8000/api/v1`; interactive API documentation is at `/api/v1/docs`. Vite already proxies `/api` to port 8000.

After applying migrations to PostgreSQL, load the Old and New Testament schedules from `docs/bible_study/`:

```sh
python -m app.bible_study.load_curricula --check
python -m app.bible_study.load_curricula
```

The importer is repeatable and refuses to replace different readings already stored for a testament. New Testament rest/catch-up days remain in schedule order with no reading day number. The Old Testament export has inconsistent day labels, so its reading-day numbers are assigned sequentially from source order while rest rows keep no reading-day number. `CURRICULUM_ANCHOR_DATE` (default `2026-12-24`) anchors `OLD_TESTAMENT_ANCHOR_PASSAGE` (Numbers 1); `NEW_TESTAMENT_ANCHOR_DATE` (default `2026-12-25`) anchors `NEW_TESTAMENT_ANCHOR_PASSAGE` (Luke 1). The API derives earlier and later dates from each item’s schedule position. Update the anchor dates and passages as the group moves through each curriculum.

## Implemented API

- `GET /api/v1/health`
- `GET /api/v1/reading-plans`
- `GET /api/v1/reading-plans/{planId}/items`

Only active plans are listed. Requesting items for a missing or inactive plan returns 404. Reading progress remains unavailable until member authentication is implemented. Plans and items are served from PostgreSQL. The CSV schedules and JSON link maps under `docs/bible_study/` are import inputs; run `python -m app.bible_study.load_curricula` with `DATABASE_URL` pointing to the target database after applying migrations. The API does not read these files at request time.

## Tests

```sh
pytest
```

Tests use an in-memory SQLite database or fake service/repository boundaries. They do not require PostgreSQL or make network calls.
