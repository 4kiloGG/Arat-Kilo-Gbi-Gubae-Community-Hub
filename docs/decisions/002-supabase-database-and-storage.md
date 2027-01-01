# ADR-002: Common Database (Supabase PostgreSQL, `gg` Schema) and Storage

- **Status:** Accepted (Frozen for Phase 1; Phase 2/3 policy items frozen pending sign-off)
- **Date:** 2026-12-29

## Decision

1. **Common database:** Use **Supabase Managed PostgreSQL** (project URL `https://woubauqprpwsmymmezrk.supabase.co`) as the single shared database for all environments (staging and production), replacing divergent local-only databases.
2. **Backend data access:** Keep **Python FastAPI + SQLAlchemy + Alembic (`psycopg`)** under `backend/` as the sole database owner. The running API connects server-side using `DATABASE_URL` (Supabase PostgreSQL **Session pooler** URI on port `5432`) as `gg_api`, a login role that inherits grants from the non-login `gg_app` role. Alembic uses the separate database-owner `MIGRATION_DATABASE_URL`; do not run the API with that owner credential.
   - Local development and CI tests may still use SQLite (`sqlite:///./local.db` or `:memory:` via `schema_translate_map={"gg": None}`) for offline previews and unit tests, while schema migrations target PostgreSQL.
3. **PostgreSQL schema (`gg`):** Keep all application tables inside the **`gg` schema** (matching [`database/gibi_gubae_schema.sql`](../../database/gibi_gubae_schema.sql) and Alembic migration `0001_bible_study`).
   - Keeping application tables in `gg` (and leaving `gg` unexposed in Supabase PostgREST Data API settings) prevents accidental public REST exposure through the Supabase `anon` key.
   - All mutations and private member reads go through the FastAPI `/api/v1` contract.
4. **Schema migration boundary:**
   - **Migrated now (Phase 1 + shared `users` identity anchor):** `0001_bible_study` (`reading_plans`, `reading_items`) and `0002_phase1_public` (`0002_phase1_public_tables.py`: `users`, `divisions`, `media_assets`, `posts`, `events`, `event_occurrences`, `resources`, `resource_chapters`, `hymns`, `hymn_media`, `albums`, `album_photos`, `volunteer_opportunities`, `service_requests`, `fundraising_projects`, `content_blocks`, `history_milestones`, `leadership_teams`, `social_links`).
   - **Frozen until business decisions are confirmed (Phase 2 & Phase 3):** `sessions`, `member_profiles`, `role_assignments`, `families`, `family_members`, `family_hawaryat`, `confession_fathers`, `confession_assignments`, `gathering_types`, `gatherings`, `attendance`, `notifications`, `notification_recipients`, `reading_progress`, `volunteer_signups`, `courses`, `course_lessons`, `enrollments`, `books`, `book_copies`, `book_loans`, `cases`, `case_notes`, `feedback`, `office_messages`, `audit_log`.
5. **Media storage:** Use **Supabase Storage** buckets (`gallery`, `posters`, `hymns`, `resources`) managed server-side by the FastAPI backend (`SUPABASE_SERVICE_ROLE_KEY` server-only). Upload endpoints stay unimplemented until upload size/MIME limits and audio/video hosting rules are confirmed.
6. **Tests and review:** Use Vitest for frontend tests and pytest for backend tests. Target pull-request review within 48 hours.

## Rejected Alternatives

- **Using the `public` schema in Supabase:** Rejected because existing Alembic migration `0001_bible_study`, SQLAlchemy models, and `database/gibi_gubae_schema.sql` already target `gg`, and `public` is exposed by default in Supabase PostgREST.
- **Rewriting the backend to Node.js / Express:** Rejected because `backend/` already implements FastAPI, Alembic, pytest coverage, GitHub Actions CI, and the Bible study API.
- **Migrating Phase 2 and Phase 3 tables before policy sign-off:** Rejected to avoid baking unconfirmed business rules (attendance thresholds, phone visibility, case-report access) into production migrations.

## Consequences

- `DATABASE_URL` in production/staging points to Supabase PostgreSQL; `.env` files with credentials are never committed.
- `docs/openapi.yaml` remains the HTTP API contract between `frontend/` and `backend/`.
- Any Supabase-specific table extensions (`citext` / custom roles) are avoided or handled portably so migrations apply cleanly to Supabase Postgres without manual superuser setup.
