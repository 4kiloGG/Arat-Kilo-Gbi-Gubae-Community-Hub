# Arat Kilo Gibi Gubae website

The active application is a React single-page app built with Vite. The repository also contains the agreed product requirements, a PostgreSQL schema draft, and a contract-first API specification. The backend described by the API contract has not been implemented yet.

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
| `database/gibi_gubae_schema.sql` | PostgreSQL data model proposal | Design draft; not applied |
| `docs/Requirements document.md` | Collected product requirements | Source input; unresolved items are listed in the architecture guide |
| `docs/openapi.yaml` | HTTP API contract | Design contract; no server implementation yet |
| `docs/bible-study-reading-plan-draft.txt` | Proposed Bible study reading plan | Draft input with placeholder links |
| `docs/architecture.md` | Project boundaries, conventions, and decisions | Maintainer guide |
| `frontend/ui design/` | Approved visual references and editable design | Design input |

## API status

The frontend uses the `/api/v1` contract in [`docs/openapi.yaml`](docs/openapi.yaml). API routes currently have no server implementation. The Vite proxy can forward `/api` to a local service at `http://localhost:8000`; public requests will fail until that service is built. Do not add endpoints without updating the OpenAPI contract first.

## Task workflow

1. Read [`docs/architecture.md`](docs/architecture.md) and the relevant section of the requirements.
2. Treat the OpenAPI file as the source of truth for request and response shapes.
3. Keep changes in the owning area (`frontend/`, `database/`, or API implementation when added).
4. Add or update tests with implementation tasks and run the checks listed in the frontend package scripts.

## Deployment

Vercel builds the frontend from `frontend/`. The API needs a separately implemented and deployed service before API-backed pages can work in production. See [`vercel.json`](vercel.json) and the deployment notes in the architecture guide.

GitHub Actions runs the frontend lint and production build on pushes and pull requests targeting `main`, `dev`, or `fullstack`.
