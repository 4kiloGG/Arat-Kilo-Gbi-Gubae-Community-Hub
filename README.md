# Arat Kilo Gibi Gubae website

The repository contains a React single-page app built with Vite and a FastAPI backend. The API serves Bible study readings, public volunteering opportunities, volunteer signups, and initial permission-checked administrator operations. The Bible Study page shows the current readings, complete schedules, and Excel/PDF export actions. The repository also contains product requirements, a PostgreSQL schema design, and the OpenAPI contract.

## Settled implementation baseline

- Frontend: React 19, Vite, and JavaScript.
- Backend: Python FastAPI, SQLAlchemy, Alembic, and psycopg against Supabase PostgreSQL in schema `gg`.
- Tests: Vitest for frontend behavior and pytest for backend behavior.
- Pull request review target: within 48 hours.
- Public About content and social links: static data in `frontend/src/data/siteContent.js`; history, milestones, and leadership details remain pending approval.
- `README.md` keeps a separate feature heading for each user-facing feature.

Never use the runtime database login to run migrations. The API uses a login member of `gg_app`;
Alembic migrations use `MIGRATION_DATABASE_URL`.

## Start the frontend

Requirements: a Node.js version supported by the Vite version listed in `frontend/package.json`, plus npm.

```sh
cd frontend
npm install
npm run dev
```

The Vite server prints the local URL. Build and lint commands are `npm run build` and `npm run lint`, run from `frontend/`.

## Project map

| Path | Purpose | Status |
| --- | --- | --- |
| `frontend/` | React + Vite application | Active |
| `backend/` | FastAPI + SQLAlchemy service, Alembic migrations, and tests | Active; Bible Study, volunteering, sessions, and admin permissions |
| `database/gibi_gubae_schema.sql` | PostgreSQL (`gg` schema) data model reference | Alembic chain includes `0004_volunteering_admin_access`; remaining Phase 2/3 features frozen |
| `database/seed_phase1.sql` | Repeatable, unpublished Phase 1 sample content | Run after Alembic migrations; contains no member accounts |
| `database/setup_storage_buckets.sql` | Supabase Storage bucket setup | Run as the database owner |
| `database/bootstrap_super_admin.sql` | One-time Super Admin permission bootstrap | Run as the database owner for an approved active account |
| `docs/decisions/` & `docs/PROJECT_FREEZE.md` | Settled stack/DB decisions & business freeze | Active governance reference |
| `docs/Requirements document.md` | Collected product requirements | Source input; unresolved items are listed in the architecture guide |
| `docs/openapi.yaml` | HTTP API contract | Implemented and planned routes |
| `docs/bible_study/` | Old and New Testament reading schedules | CSV source data loaded by `backend/app/bible_study/load_curricula.py` |
| `docs/architecture.md` | Project boundaries, conventions, and decisions | Maintainer guide |
| `frontend/ui design/editable_html/` | Editable HTML visual prototype | Single approved design input (PNGs removed) |

## Features

### Home

| Path | Page | Status |
| --- | --- | --- |
| `/` | Home (`ዋና ገጽ`) | Existing |
| `/about` | About Us (`ስለ እኛ`) | Placeholder |
| `/divisions` | Divisions (`ክፍላት`) | Placeholder |
| `/resources` | Resources (`ግብአቶች`) | Existing |
| `/events` | Events (`መርሐ ግብራት`) | Placeholder |
| `/gallery` | Gallery (`ፎቶዎች`) | Existing |
| `/bahre-hasab` | Ethiopian Orthodox Calendar (`ባህረ ሐሳብ`) | Existing (shared `ethiopianDate.js` helper) |
| `/volunteering` | Volunteering (`በጎ አድራጎት`) | Paginated open opportunities, urgent highlights, and loading/empty/error states; fixture data pending BE-03 |
| `/hymns` | Hymns (`መዝሙር`) | Placeholder |
| `/bible-study` | Bible Study (`የመጽሐፍ ቅዱስ ጥናት`) | Existing |
| `/contact` | Contact (`አግኙን`) | Existing |
| `/login` | Mock Sign In (`ወደ መለያዎ ይግቡ`) | Shell mock session (no passwords/tokens) |

Protected routes (behind `ProtectedRoute` using `AuthContext` mock session):

| Path | Page | Allowed mock roles | Status |
| --- | --- | --- | --- |
| `/family` | Family Allocation (`ቤተሰብ ምደባ`) | `member`, `hawarya`, `media_team` | Placeholder |
| `/dashboard/hawaryat` | Hawaryat Dashboard (`የሐዋርያት ዳሽቦርድ`) | `hawarya` | Placeholder |
| `/dashboard/media` | Media Dashboard (`የሚዲያ ዳሽቦርድ`) | `media_team` | Placeholder |

Unknown paths redirect to `/`.

Route: `/` — public landing page.

### About

Route: `/about` — public page. History, milestones, goals, and leadership details are intentionally
marked pending until the Gibi Gubae supplies and approves the text.

### Divisions

Route: `/divisions` — public divisions page with expandable
sub-divisions and sample data pending API integration.

### Resources

Route: `/resources` — public academic and spiritual resources.

### Events and Programs

Route: `/events` — public programs and announcements; page content is still in progress.

### Gallery

Route: `/gallery` — public gallery page.

### Bahre Hasab

Route: `/bahre-hasab` — public Ethiopian Orthodox calendar using the shared
`frontend/src/utils/ethiopianDate.js` helper.

### Volunteering

Route: `/volunteering` — public urgent-first opportunity listings with pagination and a “See all opportunities” option. Member signup and manager operations are available in the API; the page does not yet provide signup or admin controls.

### Hymns

Route: `/hymns` — public hymns page; content is still in progress.

### Bible Study

Route: `/bible-study` — public curriculum and schedule with export actions.

### Contact and Service Requests

Route: `/contact` — public contact page. API submission remains subject to the backend implementation
status in [`docs/openapi.yaml`](docs/openapi.yaml).

### Sign In

Route: `/login` — development-only mock session. It stores no passwords or tokens and is not
production authentication.

### Family Allocation

Route: `/family` — protected placeholder using the frontend mock session.

### Hawaryat Dashboard

Route: `/dashboard/hawaryat` — protected placeholder using the frontend mock session.

### Media Dashboard

Route: `/dashboard/media` — protected placeholder using the frontend mock session.

## API status

The frontend uses the `/api/v1` contract in [`docs/openapi.yaml`](docs/openapi.yaml). Start the backend using [`backend/README.md`](backend/README.md). The Vite proxy forwards `/api` to `http://localhost:8000`. The API is implemented locally; production needs a separately deployed API service with its database connection configured. Do not add endpoints without updating the OpenAPI contract.

Frontend checks: `npm run lint`, `npm test`, and `npm run build` from `frontend/`.
Backend checks: `pytest` from `backend/`.

## Task workflow

1. Read [`docs/architecture.md`](docs/architecture.md) and the relevant section of the requirements.
2. Treat the OpenAPI file as the source of truth for request and response shapes.
3. Keep changes in the owning area (`frontend/`, `database/`, or `backend/`).
4. Add or update tests with implementation tasks and run the checks listed in the frontend package scripts.

## Deployment

Vercel builds the frontend from `frontend/`. The API needs a separately deployed service before API-backed pages can work in production. See [`vercel.json`](vercel.json) and the deployment notes in the architecture guide.

GitHub Actions runs frontend lint, tests, and production build plus backend tests on pushes and pull
requests targeting `main`, `dev`, or `fullstack`. Pull request review is expected within 48 hours.
