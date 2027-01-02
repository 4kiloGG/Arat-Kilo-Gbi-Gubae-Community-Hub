# Project Freeze & Business Decision Register

- **Date:** 2026-12-29
- **Status:** Active governance freeze for the `fullstack` baseline

This document separates what is **settled and frozen** (technical architecture, common database, and UI reference) from what is **frozen against implementation** until leadership or the owning ክፍል confirms the underlying business rules.

---

## 1. Settled Technical Baseline (Frozen)

| Area | Settled Decision | Reference |
| :--- | :--- | :--- |
| **Frontend stack** | React 19 + Vite + JavaScript (`frontend/`) | [`decisions/001-frontend-stack.md`](decisions/001-frontend-stack.md) |
| **UI source of truth** | Editable HTML prototype (`frontend/ui design/editable_html/፬ኪሎ ግቢ ጉባኤ — Website UI.html`); static PNGs removed | [`decisions/001-frontend-stack.md`](decisions/001-frontend-stack.md) |
| **Backend service** | Python FastAPI + SQLAlchemy + Alembic (`backend/`) | [`architecture.md`](architecture.md) |
| **Common database** | Supabase Managed PostgreSQL using schema `gg` (server-side `DATABASE_URL`) | [`decisions/002-supabase-database-and-storage.md`](decisions/002-supabase-database-and-storage.md) |
| **Media storage** | Supabase Storage buckets (`gallery`, `posters`, `hymns`, `resources`) accessed server-side | [`decisions/002-supabase-database-and-storage.md`](decisions/002-supabase-database-and-storage.md) |
| **HTTP API contract** | OpenAPI 3.1 under `/api/v1`, string IDs, RFC 9457 `application/problem+json` | [`openapi.yaml`](openapi.yaml) |

---

## 2. Database & Implementation Boundary

### Migrated in Alembic (Unblocked)

- **`0001_bible_study`:** `gg.reading_plans`, `gg.reading_items` (applied on Supabase and served via `/api/v1/reading-plans` and `/api/v1/reading-plans/{planId}/items`).
- **`0002_phase1_public` ([`0002_phase1_public_tables.py`](../backend/migrations/versions/0002_phase1_public_tables.py)):** `gg.users` (identity anchor), `gg.divisions`, `gg.media_assets`, `gg.posts`, `gg.events`, `gg.event_occurrences`, `gg.resources`, `gg.resource_chapters`, `gg.hymns`, `gg.hymn_media`, `gg.albums`, `gg.album_photos`, `gg.volunteer_opportunities`, `gg.service_requests`, `gg.fundraising_projects`, `gg.content_blocks`, `gg.history_milestones`, `gg.leadership_teams`, `gg.social_links` (applied on Supabase; most Phase 1 content endpoints remain planned).
- **`0003_runtime_role_privileges` ([`0003_runtime_role_privileges.py`](../backend/migrations/versions/0003_runtime_role_privileges.py)):** grants the API privilege group access to migrated tables and sequences.
- **`0004_volunteering_admin_access` ([`0004_volunteering_admin_access.py`](../backend/migrations/versions/0004_volunteering_admin_access.py)):** creates hashed bearer sessions, audited per-user admin permission grants, and volunteer signups; implements the initial volunteering and admin APIs. Applied on Supabase; current Alembic head is `0004_volunteering_admin_access`.

### Remaining Frozen Tables & Features (Do Not Implement Until Signed Off)

The remaining tables in [`../database/gibi_gubae_schema.sql`](../database/gibi_gubae_schema.sql) and their associated member/staff endpoints and UI dashboards are **frozen**:

- **Phase 2 (Member & Staff Services):** `member_profiles`, `role_assignments`, `families`, `family_members`, `family_hawaryat`, `confession_fathers`, `confession_assignments`, `gathering_types`, `gatherings`, `attendance`, `notifications`, `notification_recipients`, `reading_progress`, `feedback`, `office_messages`, `audit_log`.
- **Phase 3 (Backlog):** `courses`, `course_lessons`, `enrollments` (digitized courses), `books`, `book_copies`, `book_loans` (digital book lending), `cases`, `case_notes` (case report dashboard), plus incident alert workflows, dorm/4K Shop orders, and alumni coordination.

### Repeatable local and Supabase setup

- Apply Alembic migrations with `MIGRATION_DATABASE_URL`, provision the `gg_api` runtime login with [`../database/provision_api_role.sql`](../database/provision_api_role.sql), then seed unpublished Phase 1 examples with [`../database/seed_phase1.sql`](../database/seed_phase1.sql).
- Create the public-read Supabase Storage buckets with [`../database/setup_storage_buckets.sql`](../database/setup_storage_buckets.sql). No write/upload policies are granted.
- Attendance thresholds and fake member/admin accounts are intentionally not seeded. The session API accepts only active, consented accounts provisioned through an approved process. Bootstrap the first Super Admin separately with [`../database/bootstrap_super_admin.sql`](../database/bootstrap_super_admin.sql); that grant does not provide content-module access.

---

## 3. Items Frozen Pending Business & ክፍል Decisions

No migrations, endpoints, or UI workflows for the items below may be built until the owning ክፍል and Gibi Gubae leadership record a decision in `docs/decisions/`:

### A. Phase 1 Content & Media Decisions

1. **Public content ownership & approval (all 12 ክፍላት):**
   - Identify who authors and approves copy for About (history, milestones, leadership teams), all 12 Division descriptions (including ክፍላት without full input such as ሒሳብ እና ንብረት, መረጃ, ቋንቋ እና ልዩ ፍላጎት), resources, events, and gallery albums.
   - Never invent church history, doctrine, or member records.
2. **Content language policy:**
   - Confirm whether public content is Amharic-only initially or bilingual (Amharic + English) across divisions, posts, events, and resources.
3. **Hymn & media hosting / upload policy:**
   - Confirm audio/video hosting strategy for `መዝሙር` (Supabase Storage buckets vs. external links such as YouTube/Telegram), maximum file sizes, allowed MIME types, and retention rules before implementing upload endpoints or `media_team` uploads.
4. **Authoritative Ethiopian Calendar rules:**
   - Confirm which Ethiopian-calendar conversions and recurring monthly/annual feast or Tsiwa rules must run authoritatively on the server vs. staying client-side in `BahreHasabPage.jsx`.
5. **Production FastAPI hosting & CORS configuration:**
   - The shared Supabase PostgreSQL database (`gg` schema) is provisioned, migrated through `0004_volunteering_admin_access`, and seeded with both Bible study curricula. Before public launch, deploy the FastAPI backend host with runtime `DATABASE_URL` (Session pooler) and production `CORS_ORIGINS`, configure rate limiting at the selected gateway/shared store, and keep `gg` excluded from Supabase Data API exposed schemas.

### B. Phase 2 Member, Privacy & Authorization Decisions

6. **Member identity, onboarding & consent:**
   - Confirm who creates member accounts, whether public self-registration is prohibited, how E.164 phone numbers are verified, and what explicit consent text/timestamp is required before setting a member to `active`.
7. **Attendance alert threshold (አባላት እንክብካቤ ክፍል):**
   - Requirements mention alerts after **"2 or 3"** misses for Wednesday/Friday prayer (`Ye arb tselot`) and Sunday liturgy (`Ehud kidase`). Confirm exact count (`2` vs. `3`), whether misses must be consecutive, and whether `excused` resets or pauses the streak.
8. **Confession father & family data visibility (አባላት እንክብካቤ ክፍል):**
   - Confirm whether confession-father (`ንስሐ አባት`) assignment and coordinator (`አስተባባሪ`) phone numbers are visible strictly to the assigned member, and confirm who is authorized to manage or view coordinator contacts.
   - **Hard privacy rule:** Never store confession text or confession details anywhere in the database or API.

9. **Staff access, audit & office privacy (ኦዲት ክፍል & ፅህፈት ቤት):**
   - The initial fixed permission catalog and Super Admin grant/revoke API are implemented. Confirm who can view anonymous vs. attributed division feedback, office message threads, and audit records before implementing those modules. Do not create a role for every permission combination; the role enum in the full schema remains a draft and is not the admin authorization implementation.

### C. Phase 3 Backlog Decisions (Blocked Until Clarified)

10. **Case report dashboard (እቅበተ እምነት ክፍል):** Who can open cases, who can read sensitive case notes, and data retention/anonymity rules.
11. **Digitized courses (እቅበተ እምነት ክፍል):** Lesson structure, enrollment rules, and video hosting.
12. **Incident alerts (ሙያ እና በጎ አድራጎት ክፍል):** Target audience, approval gate, and delivery channels (in-app vs. external).
13. **Digital book lending (ሙያ እና በጎ አድራጎት ክፍል):** Copy inventory rules, loan duration, and overdue handling.
14. **Dorm sales & 4K Shop (ልማት ክፍል):** Confirm whether the site only links to `@z4k_shop` or accepts order inquiries (no online payments without leadership approval).
15. **Graduates (`ምሩቃን`) coordination (ግንኙነት ክፍል):** Alumni opt-in/privacy rules and event invitation flow.
