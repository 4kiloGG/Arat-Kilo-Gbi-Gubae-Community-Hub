# Architecture and contributor guide

## Current baseline

This repository contains a React 19 + Vite + JavaScript application under `frontend/` and a Python FastAPI service under `backend/`. The backend connects to **Supabase Managed PostgreSQL** (`gg` schema) via SQLAlchemy and Alembic migrations. Implemented APIs cover health, Bible study schedules, pre-provisioned account sessions, explicit per-user admin permissions, and initial volunteering listings, signups, and management. The volunteering page provides urgent-first listings and “See all”; frontend login remains a development mock, and admin-management UI plus other module data APIs are not yet implemented. Frontend tests use Vitest; backend tests use pytest and FastAPI's test client. Pull request review target is 48 hours. Remaining member services and routes are frozen or planned as documented in [`PROJECT_FREEZE.md`](PROJECT_FREEZE.md).

The SQL file under `database/` is the full PostgreSQL design reference (`gg` schema). `docs/openapi.yaml` describes implemented and planned HTTP operations; implementation status is summarized in this guide and [`PROJECT_FREEZE.md`](PROJECT_FREEZE.md).

## Sources of truth

| Concern | Source of truth | Rule |
| --- | --- | --- |
| Product scope and role requests | [`Requirements document.md`](Requirements%20document.md) | Keep the original requests intact; track decisions and confirmed interpretations here. |
| HTTP paths, fields, status codes, and auth | [`openapi.yaml`](openapi.yaml) | Update the contract before or with any frontend/server change. |
| API service and tests | `../backend/` | FastAPI application, SQLAlchemy persistence, Alembic migrations, and unit/API tests. |
| Bible reading schedules | [`bible_study/`](bible_study/) | Old and New Testament CSV source data; load with the backend curriculum importer. Schedule dates are derived from separate Old and New Testament anchor date/passage settings. |
| Relational model | [`../database/gibi_gubae_schema.sql`](../database/gibi_gubae_schema.sql) | Full PostgreSQL (`gg` schema) reference; deployed via Alembic in `backend/migrations/` against Supabase PostgreSQL. |
| Visual direction | [`../frontend/ui design/editable_html/፬ኪሎ ግቢ ጉባኤ — Website UI.html`](../frontend/ui%20design/editable_html/%E1%8D%A4%E1%8A%AA%E1%88%8E%20%E1%8C%8D%E1%89%A2%20%E1%8C%89%E1%89%A3%E1%8A%A4%20%E2%80%94%20Website%20UI.html) | Single visual reference (PNG mockups removed); implementation belongs in `frontend/src/`. |
| Architecture decisions & freeze | [`decisions/`](decisions/) and [`PROJECT_FREEZE.md`](PROJECT_FREEZE.md) | Frozen technical baseline vs. items blocked on business/ክፍል decisions. |
| Frontend tooling | `frontend/package.json` and `frontend/vite.config.js` | Do not add a second frontend toolchain at the repository root. |

## Runtime boundaries

- `frontend/src/` contains page, layout, and API client code.
- The browser calls `/api/v1` on the same origin. Local Vite development forwards `/api` to `http://localhost:8000`.
- The FastAPI backend implements routes under `/api/v1`, owns validation, and connects server-side to Supabase PostgreSQL (`gg` schema) using Alembic migrations. Implemented routes must remain aligned with `docs/openapi.yaml`.
- No credentials, tokens, private contact details, or member data belong in frontend source or public assets.
- Public content is readable without authentication. Member, staff, and administrative operations require bearer authentication and server-side authorization. Admin content access uses explicit per-user permissions, not implied by a broad admin label.
- The runtime database URL uses the login role `gg_api`, which is a member of the non-login `gg_app` privilege group. Alembic uses the separate `MIGRATION_DATABASE_URL` owner credential.
- PostgreSQL user context for RLS-protected work must be set inside a transaction using `backend/app/db/user_context.py`; never set a session-wide user ID on a pooled connection.
- Admin modules are granted to individual active users from a fixed permission catalog. `admin.permissions.manage` is Super Admin access-management only; it never implies access to content modules. Do not create a role for every permission combination.
- API sessions use opaque bearer tokens stored as SHA-256 hashes and expire after 12 hours. Login is limited to pre-provisioned active accounts; account creation and password reset are not implemented.
- Rate limiting is deferred to the deployment gateway or a shared store. Configure and verify it before public launch; do not rely on a process-local limiter for multi-worker deployments.

## Contract conventions

- OpenAPI 3.1, JSON request/response bodies, UTF-8, and `/api/v1` paths.
- IDs are strings on the wire. This avoids JavaScript precision loss for PostgreSQL `bigint` identifiers.
- Timestamps are RFC 3339 UTC timestamps; dates are ISO `YYYY-MM-DD` calendar dates.
- Lists use `items`, `page`, `pageSize`, and `total` unless the operation explicitly returns a small grouped object.
- Errors use `application/problem+json` and the RFC 9457 fields `type`, `title`, `status`, `detail`, and optional `code`/`errors`.
- Every breaking API change requires a version decision. Additive optional fields and endpoints may stay in v1.

## Phasing

### Phase 1: public website

Public site content, divisions, events, posts, resources, hymns, albums, contact/service requests, and the public volunteer-opportunity listing. The calendar calculation can stay client-side until there is a stated need for a server endpoint. Other public-content writes and staff dashboards are separate from this Phase 1 scope.

### Phase 2: member services

Phone/password login for active, pre-provisioned accounts and volunteer sign-up are implemented. Member profile, family allocation, confession-father details, attendance, notifications, and reading progress remain blocked until their consent, authorization, and data-retention decisions are approved.

### Staff operations

The volunteering manager can create and update opportunities and inspect active signups. The admin dashboard lists only modules explicitly granted to the current user; Super Admins can grant or revoke fixed module permissions. Hymns, case reports, programs, Hawaryat, Bible study, gallery, and Media KFL data operations remain unimplemented and must be permission-gated when added. Do not infer content access from Super Admin permission-management access.

## Decisions to confirm before the related work starts

1. **Attendance alerts:** the requirements ask for a notification after “2 or 3” misses. Confirm the threshold, whether misses must be consecutive, and which gathering types use it. The schema currently models a per-gathering-type consecutive threshold; this is a proposal, not a confirmed policy.
2. **Member identity and onboarding:** confirm who creates accounts, how phone numbers are verified, and what consent is required. Public self-registration is not assumed.
3. **Admin access:** the API now verifies opaque bearer sessions for pre-provisioned active accounts and checks explicit server-side permission grants. Account creation, password reset, and frontend integration remain to be defined; do not introduce a client-held shared token.
4. **Sensitive family data:** confirm which family contacts and confession-father fields members can see, and whether office/coordinator access is allowed.
5. **Content language:** confirm whether public content needs Amharic only or Amharic and English. The schema currently uses Amharic-specific fields in several content tables.
6. **Media storage:** select storage, upload limits, allowed media types, and retention before implementing media upload endpoints.
7. **Calendar:** confirm which Ethiopian-calendar calculations must be authoritative on the server and how recurring events in Ethiopian months are represented.
8. **Phase 1 content ownership:** identify editors and approval rules for posts, resources, events, hymns, gallery albums, and division descriptions.
9. **Bible study schedule:** the CSV files define reading order and the JSON sidecars provide passage links; dates are derived from separate Old and New Testament anchor dates and passages. Configure `CURRICULUM_ANCHOR_DATE` with `OLD_TESTAMENT_ANCHOR_PASSAGE`, and `NEW_TESTAMENT_ANCHOR_DATE` with `NEW_TESTAMENT_ANCHOR_PASSAGE`. These files seed the database; the API serves reading data from PostgreSQL.

## Baseline gaps

- Complete the remaining Phase 1 pages for Divisions, Events, and Songs/Hymns; add signup and admin controls to Volunteering after integrating real frontend authentication.
- Implement the remaining backend routes from the contract and schema draft.
- Replace mock frontend authentication with the implemented API session contract and build the remaining permission-checked staff tools.
- Extend backend API contract and unit coverage as additional routes are implemented. The reviewed Bible study data loader is in `backend/app/bible_study/`; GitHub Actions runs frontend lint/build and backend tests.
- Set up a deployed API origin and production secrets before enabling API-backed interactions in production.

## Local API proxy

The Vite proxy target is configured by `VITE_API_PROXY_TARGET` and defaults to `http://localhost:8000`. It forwards `/api`. Public images currently live under `frontend/public/`; future uploaded media should be returned as URLs by the API rather than rely on filesystem layout.

Create `frontend/.env.local` (see the root `.env.example`) only when you need a non-default local API target. Never commit `.env` or `.env.local`.

## Content data and seeding

- Public About-page copy and social links are maintained in `frontend/src/data/siteContent.js`.
- About history, milestones, goals, and leadership content is not invented; publish it only after the Gibi Gubae provides and approves the source text.
- Run `database/seed_phase1.sql` after `alembic upgrade head` to seed known divisions and unpublished sample content. The script is repeatable and creates no user accounts. Static About/social content remains in the frontend data file until a public-content API is approved.
- Run `database/setup_storage_buckets.sql` as a Supabase database owner to create the four public-read buckets. Upload policies are intentionally not included.
- Attendance thresholds and fake member/admin accounts remain unseeded until the attendance policy and permission model are implemented and approved.
