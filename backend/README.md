# FastAPI backend

This service implements Bible study reads, volunteering listings and signups, bearer sessions, and permission-checked administrator APIs. It uses FastAPI, SQLAlchemy, Alembic, and PostgreSQL.

## Local setup

Use Python 3.11 or newer. Create and activate a virtual environment, then install dependencies:

```sh
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy the root `../.env.example` to an untracked `../.env.runtime` and set `DATABASE_URL` and `CORS_ORIGINS` there. `DATABASE_URL` is for the running API and should authenticate as `gg_api`, a login role that inherits the `gg_app` permissions. Use a separate database-owner `MIGRATION_DATABASE_URL` for Alembic only, supplied temporarily in the migration shell or migration runner. Never place the owner URL in an environment file loaded by the running API.

Start the API server using the root `../.env.runtime`:

```sh
python -m uvicorn app.main:app --reload --port 8000 --env-file ../.env.runtime
```

To run Alembic migrations against Supabase/PostgreSQL from PowerShell, set the owner connection for migrations. Alembic prefers `MIGRATION_DATABASE_URL` and falls back to `DATABASE_URL`. It does not load `../.env` automatically:

```powershell
$env:MIGRATION_DATABASE_URL = "<database-owner-session-pooler-url>"
python -m alembic upgrade head
```

After migrations create the non-login `gg_app` role, create the runtime login and grant it membership. The script prompts for the password without echoing it; do not add it to the repository:

```powershell
psql "$env:MIGRATION_DATABASE_URL" -f ..\database\provision_api_role.sql
```

Create the Supabase Storage buckets and load the reviewed Phase 1 sample data as the database owner:

```powershell
psql "$env:MIGRATION_DATABASE_URL" -f ..\database\setup_storage_buckets.sql
psql "$env:MIGRATION_DATABASE_URL" -f ..\database\seed_phase1.sql
```

The storage setup creates public-read buckets only; it does not add upload policies. The seed is repeatable, creates no member/admin accounts, and keeps sample content unpublished. Account provisioning remains outside the API; attendance thresholds remain unseeded until their policy is approved.

After an approved account-provisioning process creates an active, consented account with a password hash produced by `app.auth.security.hash_password`, bootstrap the first Super Admin as the database owner:

```powershell
psql "$env:MIGRATION_DATABASE_URL" -f ..\database\bootstrap_super_admin.sql
```

The bootstrap script grants only `admin.permissions.manage`; it does not grant access to volunteering, hymns, cases, programs, Hawaryat, Bible study, gallery, or Media KFL. The API does not provide public account creation or password reset.

For a local preview without PostgreSQL, point `DATABASE_URL` to SQLite and bootstrap the schema plus curricula in one command:

```powershell
$env:DATABASE_URL = "sqlite:///./local.db"
python -m app.local_dev
python -m uvicorn app.main:app --reload --port 8000
```

The SQLite database is local development data and is ignored by Git. Production uses PostgreSQL and Alembic.

The service is available at `http://localhost:8000/api/v1`; interactive API documentation is at `/api/v1/docs`. Vite already proxies `/api` to port 8000.

After applying migrations to PostgreSQL, load the Old and New Testament schedules from `docs/bible_study/` using the API runtime login or the database owner:

```powershell
$env:DATABASE_URL = "<gg_api-runtime-session-pooler-url>"
python -m app.bible_study.load_curricula --check
python -m app.bible_study.load_curricula
```

The importer is repeatable and refuses to replace different readings already stored for a testament. New Testament rest/catch-up days remain in schedule order with no reading day number. The Old Testament export has inconsistent day labels, so its reading-day numbers are assigned sequentially from source order while rest rows keep no reading-day number. `CURRICULUM_ANCHOR_DATE` (default `2026-12-24`) anchors `OLD_TESTAMENT_ANCHOR_PASSAGE` (Numbers 1); `NEW_TESTAMENT_ANCHOR_DATE` (default `2026-12-25`) anchors `NEW_TESTAMENT_ANCHOR_PASSAGE` (Luke 1). The API derives earlier and later dates from each item’s schedule position. Update the anchor dates and passages as the group moves through each curriculum.

## Implemented API

- `GET /api/v1/health`
- `GET /api/v1/reading-plans`
- `GET /api/v1/reading-plans/{planId}/items`
- `POST /api/v1/auth/sessions` and `DELETE /api/v1/auth/sessions/current`
- `GET /api/v1/volunteer-opportunities` (public, paginated; urgent-only by default, set `urgentOnly=false` to see all open opportunities)
- `POST /api/v1/volunteer-opportunities/{opportunityId}/signups` (active member)
- `GET`, `POST /api/v1/admin/volunteer-opportunities`; `PATCH /api/v1/admin/volunteer-opportunities/{opportunityId}`
- `GET /api/v1/admin/volunteer-opportunities/{opportunityId}/signups`
- `GET /api/v1/admin/dashboard`
- Super Admin permission catalog, eligible-user lookup, grant listing, grant, and revoke routes under `/api/v1/admin`

Authentication accepts only pre-provisioned active accounts. Opaque session tokens are stored as SHA-256 hashes and expire after 12 hours. Admin access is granted per user from a fixed permission catalog; `admin.permissions.manage` does not grant content access. The API does not provide account creation or password reset. Apply Alembic migrations through `0004_volunteering_admin_access` before using these routes.

Volunteer opportunity listings include only open opportunities and default to urgent-only; `urgentTotal` counts all urgent opportunities independently of pagination and the `urgentOnly` filter. The volunteering page provides a “See all opportunities” control. Member signups require an active bearer session, are unique per opportunity, and enforce capacity. Volunteer managers can create/update opportunities and view active signups.

Only active Bible study plans are listed. Requesting items for a missing or inactive plan returns 404. Plans and items are served from PostgreSQL. The CSV schedules and JSON link maps under `docs/bible_study/` are import inputs; run `python -m app.bible_study.load_curricula` with `DATABASE_URL` pointing to the target database after applying migrations. The API does not read these files at request time.

## Tests

```sh
pytest
```

Tests use an in-memory SQLite database or fake service/repository boundaries. They do not require PostgreSQL or make network calls.
