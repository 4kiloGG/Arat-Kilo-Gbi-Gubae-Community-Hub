# Architecture and contributor guide

## Current baseline

This is a frontend-first repository. The React application under `frontend/` is the only runnable application. There is no API server, migration runner, authentication service, or production database in this checkout.

The files under `database/` and `docs/openapi.yaml` are design artifacts. They describe the proposed PostgreSQL model and HTTP interface; they are not proof that those features work. The SQLite file, old Python scripts, and old backend were removed during cleanup.

## Sources of truth

| Concern | Source of truth | Rule |
| --- | --- | --- |
| Product scope and role requests | [`Requirements document.md`](Requirements%20document.md) | Keep the original requests intact; track decisions and confirmed interpretations here. |
| HTTP paths, fields, status codes, and auth | [`openapi.yaml`](openapi.yaml) | Update the contract before or with any frontend/server change. |
| Bible reading plan draft | [`bible-study-reading-plan-draft.txt`](bible-study-reading-plan-draft.txt) | Planning input only; it contains placeholder links and is not published by the API. |
| Relational model | [`../database/gibi_gubae_schema.sql`](../database/gibi_gubae_schema.sql) | PostgreSQL draft. Schema changes require a matching API/data migration plan. |
| Visual direction | `frontend/ui design/` | Use these files as design references; implementation belongs in `frontend/src/`. |
| Frontend tooling | `frontend/package.json` and `frontend/vite.config.js` | Do not add a second frontend toolchain at the repository root. |

## Runtime boundaries

- `frontend/src/` contains page, layout, and API client code.
- The browser calls `/api/v1` on the same origin. Local Vite development forwards `/api` to `http://localhost:8000`.
- The backend is a future workstream. It must implement the contract in `docs/openapi.yaml`, own validation and authorization, and connect to PostgreSQL using migrations.
- No credentials, tokens, private contact details, or member data belong in frontend source or public assets.
- Public content is readable without authentication. Member, staff, and administrative operations require bearer authentication and role checks as specified by the contract.

## Contract conventions

- OpenAPI 3.1, JSON request/response bodies, UTF-8, and `/api/v1` paths.
- IDs are strings on the wire. This avoids JavaScript precision loss for PostgreSQL `bigint` identifiers.
- Timestamps are RFC 3339 UTC timestamps; dates are ISO `YYYY-MM-DD` calendar dates.
- Lists use `items`, `page`, `pageSize`, and `total` unless the operation explicitly returns a small grouped object.
- Errors use `application/problem+json` and the RFC 9457 fields `type`, `title`, `status`, `detail`, and optional `code`/`errors`.
- Every breaking API change requires a version decision. Additive optional fields and endpoints may stay in v1.

## Phasing

### Phase 1: public website

Public site content, divisions, events, posts, resources, hymns, albums, and contact/service requests. The calendar calculation can stay client-side until there is a stated need for a server endpoint. Public content writes and staff dashboards are out of phase 1.

### Phase 2: member services

Login, member profile, family allocation, confession-father details, attendance, notifications, reading progress, and volunteer sign-up. The API contract describes these routes, but they must not be exposed until authentication, consent, authorization, and data retention behavior are implemented.

### Staff operations

Content management, attendance recording, case reports, audit access, media uploads, and division dashboards need role-specific endpoints and permissions. The database draft identifies the entities; this first API contract intentionally does not invent unrestricted CRUD routes. Design these routes with the responsible task owner before implementation.

## Decisions to confirm before the related work starts

1. **Attendance alerts:** the requirements ask for a notification after “2 or 3” misses. Confirm the threshold, whether misses must be consecutive, and which gathering types use it. The schema currently models a per-gathering-type consecutive threshold; this is a proposal, not a confirmed policy.
2. **Member identity and onboarding:** confirm who creates accounts, how phone numbers are verified, and what consent is required. Public self-registration is not assumed.
3. **Admin access:** the frontend uses the planned account-session contract, but no server currently verifies it. Use managed accounts and role assignments before production; do not introduce a client-held shared token.
4. **Sensitive family data:** confirm which family contacts and confession-father fields members can see, and whether office/coordinator access is allowed.
5. **Content language:** confirm whether public content needs Amharic only or Amharic and English. The schema currently uses Amharic-specific fields in several content tables.
6. **Media storage:** select storage, upload limits, allowed media types, and retention before implementing media upload endpoints.
7. **Calendar:** confirm which Ethiopian-calendar calculations must be authoritative on the server and how recurring events in Ethiopian months are represented.
8. **Phase 1 content ownership:** identify editors and approval rules for posts, resources, events, hymns, gallery albums, and division descriptions.
9. **Bible study schedule:** confirm the reading plan dates and replace every placeholder link before publishing or connecting it to member progress.

## Baseline gaps

- Add the missing Phase 1 routes/pages for About, Divisions, Events, Volunteering, and Songs/Hymns.
- Implement backend service and database migrations from the contract and schema draft.
- Replace the prototype admin screen with managed authentication and role-checked staff tools.
- Add frontend tests, API contract validation, backend tests, and a development seed-data path as their owning workstreams are selected. GitHub Actions currently runs frontend lint and build checks only.
- Set up a deployed API origin and production secrets before enabling API-backed interactions in production.

## Local API proxy

The Vite proxy target is configured by `VITE_API_PROXY_TARGET` and defaults to `http://localhost:8000`. It forwards `/api`. Public images currently live under `frontend/public/`; future uploaded media should be returned as URLs by the API rather than rely on filesystem layout.

Copy `frontend/.env.example` to `frontend/.env.local` only when you need a non-default local API target. Never commit `.env.local`.
