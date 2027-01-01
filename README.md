# Arat Kilo Gibi Gubae website

The repository contains a React single-page app built with Vite and a FastAPI backend. The backend currently implements health and public Bible study reading-plan reads. The Bible Study page shows the current readings, complete schedules, and Excel/PDF export actions. The repository also contains product requirements, a PostgreSQL schema design, and the OpenAPI contract.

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
| `backend/` | FastAPI + SQLAlchemy service, Alembic migrations, and tests | Active; health and Bible study reads |
| `database/gibi_gubae_schema.sql` | PostgreSQL (`gg` schema) data model reference | Phase 1 tables migrated in `backend/migrations/`; Phase 2/3 frozen |
| `docs/decisions/` & `docs/PROJECT_FREEZE.md` | Settled stack/DB decisions & business freeze | Active governance reference |
| `docs/Requirements document.md` | Collected product requirements | Source input; unresolved items are listed in the architecture guide |
| `docs/openapi.yaml` | HTTP API contract | Implemented and planned routes |
| `docs/bible_study/` | Old and New Testament reading schedules | CSV source data loaded by `backend/app/bible_study/load_curricula.py` |
| `docs/architecture.md` | Project boundaries, conventions, and decisions | Maintainer guide |
| `frontend/ui design/editable_html/` | Editable HTML visual prototype | Single approved design input (PNGs removed) |

## Frontend routes

Public routes (accessible without authentication):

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

## API status

The frontend uses the `/api/v1` contract in [`docs/openapi.yaml`](docs/openapi.yaml). Start the backend using [`backend/README.md`](backend/README.md). The Vite proxy forwards `/api` to `http://localhost:8000`. The API is implemented locally; production needs a separately deployed API service with its database connection configured. Do not add endpoints without updating the OpenAPI contract.

## Task workflow

1. Read [`docs/architecture.md`](docs/architecture.md) and the relevant section of the requirements.
2. Treat the OpenAPI file as the source of truth for request and response shapes.
3. Keep changes in the owning area (`frontend/`, `database/`, or `backend/`).
4. Add or update tests with implementation tasks and run the checks listed in the frontend package scripts.

## Deployment

Vercel builds the frontend from `frontend/`. The API needs a separately deployed service before API-backed pages can work in production. See [`vercel.json`](vercel.json) and the deployment notes in the architecture guide.

GitHub Actions runs the frontend lint and production build on pushes and pull requests targeting `main`, `dev`, or `fullstack`.
