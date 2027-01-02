-- 4 Kilo Gibi Gubae website: PostgreSQL 15+ schema
-- Dates are stored as Gregorian DATE / TIMESTAMPTZ. Ethiopian dates are converted in the app.
-- The API authenticates as gg_api, a LOGIN role granted membership in gg_app (NOLOGIN).
-- Provision gg_api separately with database/provision_api_role.sql; never store its password here.
-- The API uses a transaction-local app.user_id for RLS; only the sensitive tables below enable RLS.
BEGIN;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE SCHEMA gg;
SET LOCAL search_path = gg, public;

CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;

-- 1. IDENTITY ---------------------------------------------------------------
CREATE TABLE users (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone         text NOT NULL UNIQUE CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
  email         citext UNIQUE,
  password_hash text NOT NULL,
  full_name     text NOT NULL CHECK (btrim(full_name) <> ''),
  gender        text NOT NULL CHECK (gender IN ('male','female')),
  status        text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','active','graduated','suspended','deleted')),
  consented_at  timestamptz,
  last_login_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'active' OR consented_at IS NOT NULL)
);

CREATE TABLE member_profiles (
  user_id         bigint PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  department      text,
  entry_year_ec   int CHECK (entry_year_ec BETWEEN 1990 AND 2200),
  grad_year_ec    int CHECK (grad_year_ec BETWEEN 1990 AND 2200),
  dorm            text,
  telegram_handle text,
  CHECK (grad_year_ec >= entry_year_ec)
);

CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  CHECK (expires_at > created_at)
);
CREATE INDEX ix_sessions_user_id ON sessions (user_id);

-- 2. ORGANISATION -----------------------------------------------------------
CREATE TABLE divisions (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  parent_id   bigint REFERENCES divisions ON DELETE RESTRICT,
  slug        text NOT NULL UNIQUE,
  name_am     text NOT NULL,
  summary_am  text,
  details_am  text,
  sort_order  int NOT NULL DEFAULT 0,
  is_active   boolean NOT NULL DEFAULT true,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (parent_id <> id)
);
CREATE INDEX ON divisions (parent_id);

-- Only two levels: ክፍል and ንኡስ ክፍል
CREATE FUNCTION check_division_depth() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL AND (
       EXISTS (SELECT 1 FROM gg.divisions WHERE id = NEW.parent_id AND parent_id IS NOT NULL)
       OR EXISTS (SELECT 1 FROM gg.divisions WHERE parent_id = NEW.id)) THEN
    RAISE EXCEPTION 'divisions can only be two levels deep';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER divisions_depth BEFORE INSERT OR UPDATE ON divisions
  FOR EACH ROW EXECUTE FUNCTION check_division_depth();

-- A role is held by a person, optionally inside one division, for a period
CREATE TABLE role_assignments (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  role        text NOT NULL CHECK (role IN
              ('admin','office','executive','division_head','division_staff','hawarya','auditor','member')),
  division_id bigint REFERENCES divisions,
  starts_on   date NOT NULL DEFAULT current_date,
  ends_on     date,
  granted_by  bigint REFERENCES users,
  CHECK (ends_on >= starts_on),
  CHECK ((role IN ('division_head','division_staff')) = (division_id IS NOT NULL))
);
CREATE UNIQUE INDEX role_one_open ON role_assignments (user_id, role, coalesce(division_id,0))
  WHERE ends_on IS NULL;

-- Admin access is granted per module; permission-management access grants no content access.
CREATE TABLE admin_permission_grants (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  permission_key text NOT NULL CHECK (permission_key IN (
                  'volunteering.manage','hymns.manage','case_reports.manage',
                  'programs.manage','hawaryat.manage','bible_study.manage',
                  'gallery.manage','media_kfl.manage','admin.permissions.manage')),
  granted_by    bigint NOT NULL REFERENCES users ON DELETE RESTRICT,
  granted_at    timestamptz NOT NULL DEFAULT now(),
  revoked_by    bigint REFERENCES users ON DELETE SET NULL,
  revoked_at    timestamptz
);
CREATE UNIQUE INDEX uq_admin_permission_grants_active
  ON admin_permission_grants (user_id, permission_key) WHERE revoked_at IS NULL;
CREATE INDEX ix_admin_permission_grants_user_id ON admin_permission_grants (user_id);

-- 3. FAMILIES, HAWARYAT, CONFESSION FATHERS ---------------------------------
CREATE TABLE families (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  year_ec    int NOT NULL,
  is_active  boolean NOT NULL DEFAULT true,
  UNIQUE (name, year_ec)
);

CREATE TABLE family_members (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  family_id bigint NOT NULL REFERENCES families,
  user_id   bigint NOT NULL REFERENCES users,
  role      text NOT NULL CHECK (role IN ('father','mother','child')),
  joined_on date NOT NULL DEFAULT current_date,
  left_on   date,
  CHECK (left_on >= joined_on)
);
CREATE UNIQUE INDEX one_current_family ON family_members (user_id) WHERE left_on IS NULL;
CREATE UNIQUE INDEX one_current_parent ON family_members (family_id, role)
  WHERE left_on IS NULL AND role IN ('father','mother');
CREATE INDEX ON family_members (family_id) WHERE left_on IS NULL;

CREATE FUNCTION check_parent_gender() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE g text;
BEGIN
  SELECT gender INTO g FROM gg.users WHERE id = NEW.user_id;
  IF (NEW.role = 'father' AND g <> 'male') OR (NEW.role = 'mother' AND g <> 'female') THEN
    RAISE EXCEPTION 'family role % does not match gender', NEW.role;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER family_parent_gender BEFORE INSERT OR UPDATE ON family_members
  FOR EACH ROW EXECUTE FUNCTION check_parent_gender();

CREATE TABLE family_hawaryat (
  family_id  bigint NOT NULL REFERENCES families,
  user_id    bigint NOT NULL REFERENCES users,
  starts_on  date NOT NULL DEFAULT current_date,
  ends_on    date,
  PRIMARY KEY (family_id, user_id, starts_on),
  CHECK (ends_on >= starts_on)
);
CREATE UNIQUE INDEX one_current_hawarya ON family_hawaryat (family_id) WHERE ends_on IS NULL;

CREATE TABLE confession_fathers (
  id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  full_name           text NOT NULL,
  phone               text,
  share_phone         boolean NOT NULL DEFAULT false,
  coordinator_user_id bigint REFERENCES users,
  is_active           boolean NOT NULL DEFAULT true
);
CREATE TABLE confession_assignments (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id   bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  father_id bigint NOT NULL REFERENCES confession_fathers,
  starts_on date NOT NULL DEFAULT current_date,
  ends_on   date,
  CHECK (ends_on >= starts_on)
);
CREATE UNIQUE INDEX one_current_father ON confession_assignments (user_id) WHERE ends_on IS NULL;

-- 4. ATTENDANCE AND NOTIFICATIONS -------------------------------------------
CREATE TABLE gathering_types (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code           text NOT NULL UNIQUE,
  name_am        text NOT NULL,
  miss_threshold int CHECK (miss_threshold > 0)  -- NULL = no alerts
);
CREATE TABLE gatherings (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type_id bigint NOT NULL REFERENCES gathering_types,
  held_on date NOT NULL,
  UNIQUE (type_id, held_on)
);
CREATE TABLE attendance (
  gathering_id bigint NOT NULL REFERENCES gatherings ON DELETE CASCADE,
  user_id      bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  status       text NOT NULL CHECK (status IN ('present','absent','excused')),
  recorded_by  bigint NOT NULL REFERENCES users,
  recorded_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (gathering_id, user_id)
);
CREATE INDEX ON attendance (user_id);

-- Consecutive absences since the last time present (excused neither counts nor resets)
CREATE VIEW v_miss_streaks WITH (security_invoker = true) AS
SELECT a.user_id, g.type_id, count(*) AS misses, max(g.held_on) AS latest_miss
FROM attendance a JOIN gatherings g ON g.id = a.gathering_id
WHERE a.status = 'absent' AND g.held_on > coalesce((
  SELECT max(g2.held_on) FROM attendance a2 JOIN gatherings g2 ON g2.id = a2.gathering_id
  WHERE a2.user_id = a.user_id AND g2.type_id = g.type_id AND a2.status = 'present'), DATE '-infinity')
GROUP BY a.user_id, g.type_id;

CREATE TABLE notifications (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind       text NOT NULL CHECK (kind IN ('attendance','incident','announcement','system')),
  title      text NOT NULL,
  body       text,
  link_path  text,
  dedupe_key text UNIQUE,  -- stops the same alert being created twice
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE notification_recipients (
  notification_id bigint NOT NULL REFERENCES notifications ON DELETE CASCADE,
  user_id         bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  sent_at         timestamptz,
  read_at         timestamptz,
  PRIMARY KEY (notification_id, user_id)
);
CREATE INDEX ON notification_recipients (user_id) WHERE read_at IS NULL;

-- 5. MEDIA, POSTS, EVENTS ---------------------------------------------------
CREATE TABLE media_assets (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  storage_key text UNIQUE,
  external_url text CHECK (external_url ~ '^https://'),
  mime_type   text NOT NULL,
  byte_size   bigint CHECK (byte_size > 0),
  alt_text    text,
  uploaded_by bigint REFERENCES users,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(storage_key, external_url) = 1)
);

CREATE TABLE posts (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  division_id  bigint NOT NULL REFERENCES divisions,
  kind         text NOT NULL CHECK (kind IN ('announcement','course_ad','volunteer_call','incident','abnet')),
  title        text NOT NULL,
  body         text,
  cover_id     bigint REFERENCES media_assets,
  status       text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  published_at timestamptz,
  expires_at   timestamptz,
  created_by   bigint NOT NULL REFERENCES users,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'published' OR published_at IS NOT NULL),
  CHECK (expires_at > published_at)
);
CREATE INDEX ON posts (published_at DESC) WHERE status = 'published';

CREATE TABLE events (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  division_id bigint REFERENCES divisions,
  title       text NOT NULL,
  category    text NOT NULL CHECK (category IN ('prayer','liturgy','course','tsiwa','abnet','journey','graduation','other')),
  recurrence  text NOT NULL DEFAULT 'none' CHECK (recurrence IN ('none','weekly','monthly')),
  rrule       text,  -- iCalendar rule; Ethiopian-month rules are expanded by the app
  location    text,
  is_public   boolean NOT NULL DEFAULT true
);
CREATE TABLE event_occurrences (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id  bigint NOT NULL REFERENCES events ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at   timestamptz,
  location  text,
  cancelled boolean NOT NULL DEFAULT false,
  UNIQUE (event_id, starts_at),
  CHECK (ends_at > starts_at)
);
CREATE INDEX ON event_occurrences (starts_at);

-- 6. LEARNING ---------------------------------------------------------------
CREATE TABLE courses (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  division_id bigint NOT NULL REFERENCES divisions,
  title       text NOT NULL,
  description text,
  batch_year  int CHECK (batch_year BETWEEN 1 AND 7),
  is_published boolean NOT NULL DEFAULT false
);
CREATE TABLE course_lessons (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id bigint NOT NULL REFERENCES courses ON DELETE CASCADE,
  position  int NOT NULL CHECK (position > 0),
  title     text NOT NULL,
  body      text,
  media_id  bigint REFERENCES media_assets,
  UNIQUE (course_id, position)
);
CREATE TABLE enrollments (
  course_id    bigint NOT NULL REFERENCES courses ON DELETE CASCADE,
  user_id      bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  enrolled_at  timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  PRIMARY KEY (course_id, user_id)
);

CREATE TABLE reading_plans (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  testament text NOT NULL CHECK (testament IN ('old','new')),
  title     text NOT NULL,
  year_ec   int,
  is_active boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX one_active_plan ON reading_plans (testament) WHERE is_active;
CREATE TABLE reading_items (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  plan_id      bigint NOT NULL REFERENCES reading_plans ON DELETE CASCADE,
  schedule_no  int NOT NULL CHECK (schedule_no > 0),
  week_no      int NOT NULL CHECK (week_no > 0),
  day_no       int CHECK (day_no > 0),  -- NULL for a rest / catch-up day
  weekday      text NOT NULL,
  reading_date date,
  passage      text NOT NULL,
  verse_count  int CHECK (verse_count >= 0),
  is_rest_day  boolean NOT NULL DEFAULT false,
  topic        text,
  link_url text CHECK (link_url IS NULL OR link_url ~ '^https://'),
  UNIQUE (plan_id, schedule_no)
);
CREATE UNIQUE INDEX reading_items_plan_day_unique
  ON reading_items (plan_id, day_no) WHERE day_no IS NOT NULL;
CREATE TABLE reading_progress (
  item_id bigint NOT NULL REFERENCES reading_items ON DELETE CASCADE,
  user_id bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE resources (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category    text NOT NULL CHECK (category IN ('spiritual','academic')),
  title       text NOT NULL,
  english_title text,
  author      text,
  department  text,
  batch_year  int CHECK (batch_year BETWEEN 1 AND 7),
  description text,
  media_id    bigint REFERENCES media_assets,
  link_url    text CHECK (link_url ~ '^https://'),
  is_available boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT false,
  CHECK (num_nonnulls(media_id, link_url) <= 1)
);
CREATE TABLE resource_chapters (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  resource_id   bigint NOT NULL REFERENCES resources ON DELETE CASCADE,
  chapter_number int NOT NULL CHECK (chapter_number > 0),
  label         text NOT NULL,
  link_url      text NOT NULL CHECK (link_url ~ '^https://'),
  UNIQUE (resource_id, chapter_number)
);

-- 7. HYMNS AND GALLERY ------------------------------------------------------
CREATE TABLE hymns (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title        text NOT NULL,
  lyrics       text,
  volume       text,  -- መዝሙር ጥራዝ
  is_featured  boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false
);
CREATE TABLE hymn_media (
  hymn_id  bigint NOT NULL REFERENCES hymns ON DELETE CASCADE,
  media_id bigint NOT NULL REFERENCES media_assets,
  kind     text NOT NULL CHECK (kind IN ('audio','video')),
  PRIMARY KEY (hymn_id, media_id)
);

CREATE TABLE albums (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind         text NOT NULL CHECK (kind IN ('journey','graduation','other')),
  year_ec      int NOT NULL,
  semester     int CHECK (semester IN (1,2)),
  title        text NOT NULL,
  description  text,
  cover_id     bigint REFERENCES media_assets,
  telegram_url text CHECK (telegram_url ~ '^https://t\.me/'),
  is_published boolean NOT NULL DEFAULT false,
  CHECK (kind <> 'journey' OR semester IS NOT NULL)
);
CREATE INDEX ON albums (year_ec DESC, kind);
CREATE TABLE album_photos (
  album_id   bigint NOT NULL REFERENCES albums ON DELETE CASCADE,
  media_id   bigint NOT NULL REFERENCES media_assets,
  caption    text,
  sort_order int NOT NULL DEFAULT 0,
  PRIMARY KEY (album_id, media_id)
);

-- 8. SERVICE ----------------------------------------------------------------
CREATE TABLE volunteer_opportunities (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  division_id bigint NOT NULL REFERENCES divisions,
  title       text NOT NULL,
  description text,
  starts_at   timestamptz,
  location    text,
  capacity    int CHECK (capacity > 0),
  is_urgent   boolean NOT NULL DEFAULT false,
  status      text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','cancelled'))
);
CREATE TABLE volunteer_signups (
  opportunity_id bigint NOT NULL REFERENCES volunteer_opportunities ON DELETE CASCADE,
  user_id        bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  signed_at      timestamptz NOT NULL DEFAULT now(),
  cancelled_at   timestamptz,
  PRIMARY KEY (opportunity_id, user_id)
);

CREATE TABLE books (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title  text NOT NULL,
  author text
);
CREATE TABLE book_copies (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  book_id bigint NOT NULL REFERENCES books,
  code    text NOT NULL UNIQUE
);
CREATE TABLE book_loans (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  copy_id     bigint NOT NULL REFERENCES book_copies,
  user_id     bigint NOT NULL REFERENCES users,
  loaned_on   date NOT NULL DEFAULT current_date,
  due_on      date NOT NULL,
  returned_on date,
  CHECK (due_on >= loaned_on),
  CHECK (returned_on >= loaned_on)
);
CREATE UNIQUE INDEX copy_one_open_loan ON book_loans (copy_id) WHERE returned_on IS NULL;

CREATE TABLE service_requests (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type            text NOT NULL CHECK (type IN ('contact','deacon','teaching','labour','graduate','other')),
  subject         text NOT NULL DEFAULT 'general'
                  CHECK (subject IN ('general','feedback','feature_request','bug_report','suggestion','other')),
  requester_name  text NOT NULL CHECK (length(requester_name) BETWEEN 1 AND 200),
  organisation    text CHECK (organisation IS NULL OR length(organisation) <= 200),
  phone           text CHECK (phone IS NULL OR length(phone) <= 30),
  email           citext,
  message         text NOT NULL CHECK (length(message) <= 5000),
  improvements    text CHECK (improvements IS NULL OR length(improvements) <= 3000),
  suggested_features text CHECK (suggested_features IS NULL OR length(suggested_features) <= 3000),
  experience      text CHECK (experience IS NULL OR experience IN ('excellent','good','average','poor')),
  status          text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','done','rejected','spam')),
  assigned_to     bigint REFERENCES users,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (phone IS NOT NULL OR email IS NOT NULL)
);
CREATE INDEX ON service_requests (status, created_at);

CREATE TABLE fundraising_projects (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title       text NOT NULL,
  description text,
  contact_url text CHECK (contact_url ~ '^https://'),
  is_published boolean NOT NULL DEFAULT false
);

-- 9. CASES, FEEDBACK, OFFICE ------------------------------------------------
CREATE TABLE cases (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  division_id bigint NOT NULL REFERENCES divisions,
  reference   text NOT NULL UNIQUE,
  summary     text NOT NULL,
  status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new','in_progress','resolved','closed')),
  owner_id    bigint REFERENCES users,
  created_by  bigint NOT NULL REFERENCES users,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE case_notes (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  case_id    bigint NOT NULL REFERENCES cases ON DELETE CASCADE,
  author_id  bigint NOT NULL REFERENCES users,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE feedback (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  division_id  bigint NOT NULL REFERENCES divisions,
  author_id    bigint REFERENCES users,  -- NULL = anonymous
  body         text NOT NULL CHECK (length(body) <= 3000),
  is_hidden    boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON feedback (division_id, created_at DESC);
CREATE TABLE office_messages (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  division_id bigint NOT NULL REFERENCES divisions,  -- thread between this division and the office
  sender_id   bigint NOT NULL REFERENCES users,
  body        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  read_at     timestamptz
);

-- 10. SITE CONTENT AND AUDIT ------------------------------------------------
CREATE TABLE content_blocks (
  key        text PRIMARY KEY,  -- about.history, about.mission, ...
  title      text,
  body       text NOT NULL,
  updated_by bigint REFERENCES users,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE history_milestones (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  year_ec int NOT NULL,
  title   text NOT NULL,
  body    text
);
CREATE TABLE leadership_teams (
  year_ec  int PRIMARY KEY,
  photo_id bigint REFERENCES media_assets,
  note     text
);
CREATE TABLE social_links (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope      text NOT NULL CHECK (scope IN ('local','wider')),
  purpose    text NOT NULL CHECK (purpose IN ('main','daily_reading','gallery','hymns','youtube','map','shop')),
  label      text NOT NULL,
  description text NOT NULL,
  url        text NOT NULL CHECK (url ~ '^https://'),
  sort_order int NOT NULL DEFAULT 0
);
CREATE TABLE audit_log (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id  bigint REFERENCES users,
  action    text NOT NULL,
  entity    text NOT NULL,
  entity_id text,
  details   jsonb,
  at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON audit_log (entity, entity_id);

CREATE TRIGGER t_users     BEFORE UPDATE ON users     FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER t_divisions BEFORE UPDATE ON divisions FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER t_posts     BEFORE UPDATE ON posts     FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER t_cases     BEFORE UPDATE ON cases     FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER t_content   BEFORE UPDATE ON content_blocks FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- 11. ROW-LEVEL SECURITY for the most sensitive tables ----------------------
-- The API connects as gg_app and runs SET LOCAL app.user_id = '<id>' in each transaction.
CREATE FUNCTION current_user_id() RETURNS bigint LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('app.user_id', true), '')::bigint $$;

CREATE FUNCTION in_division(div bigint) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM gg.role_assignments r
    WHERE r.user_id = gg.current_user_id() AND r.division_id = div
      AND r.starts_on <= current_date AND (r.ends_on IS NULL OR r.ends_on >= current_date)) $$;

ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY case_team ON cases USING (in_division(division_id)) WITH CHECK (in_division(division_id));
ALTER TABLE case_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY case_note_team ON case_notes
  USING (EXISTS (SELECT 1 FROM cases c WHERE c.id = case_id))
  WITH CHECK (EXISTS (SELECT 1 FROM cases c WHERE c.id = case_id) AND author_id = current_user_id());

ALTER TABLE confession_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_or_coordinator ON confession_assignments
  USING (user_id = current_user_id() OR EXISTS (SELECT 1 FROM confession_fathers f
         WHERE f.id = father_id AND f.coordinator_user_id = current_user_id()))
  WITH CHECK (EXISTS (SELECT 1 FROM confession_fathers f
         WHERE f.id = father_id AND f.coordinator_user_id = current_user_id()));

CREATE ROLE gg_app NOLOGIN;
GRANT USAGE ON SCHEMA gg TO gg_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA gg TO gg_app;
REVOKE UPDATE, DELETE ON audit_log FROM gg_app;
COMMIT;
