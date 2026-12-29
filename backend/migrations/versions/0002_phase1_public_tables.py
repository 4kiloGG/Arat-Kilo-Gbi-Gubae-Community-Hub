"""Create Phase 1 public tables and shared user identity anchor."""

from alembic import op
import sqlalchemy as sa

revision = "0002_phase1_public"
down_revision = "0001_bible_study"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE SCHEMA IF NOT EXISTS gg")

    op.create_table(
        "users",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("phone", sa.String(), nullable=False),
        sa.Column("email", sa.String(), nullable=True),
        sa.Column("password_hash", sa.String(), nullable=False),
        sa.Column("full_name", sa.String(), nullable=False),
        sa.Column("gender", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False, server_default="pending"),
        sa.Column("consented_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_login_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.UniqueConstraint("phone", name="uq_users_phone"),
        sa.CheckConstraint("gender IN ('male', 'female')", name="ck_users_gender"),
        sa.CheckConstraint(
            "status IN ('pending', 'active', 'graduated', 'suspended', 'deleted')",
            name="ck_users_status",
        ),
        sa.CheckConstraint(
            "status <> 'active' OR consented_at IS NOT NULL", name="ck_users_consent"
        ),
        schema="gg",
    )
    op.create_index(
        "uq_users_email_lower",
        "users",
        [sa.text("lower(email)")],
        unique=True,
        schema="gg",
        postgresql_where=sa.text("email IS NOT NULL"),
    )

    op.create_table(
        "divisions",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("parent_id", sa.BigInteger(), nullable=True),
        sa.Column("slug", sa.String(), nullable=False),
        sa.Column("name_am", sa.String(), nullable=False),
        sa.Column("summary_am", sa.Text(), nullable=True),
        sa.Column("details_am", sa.Text(), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["parent_id"], ["gg.divisions.id"], ondelete="RESTRICT"),
        sa.UniqueConstraint("slug", name="uq_divisions_slug"),
        sa.CheckConstraint("parent_id <> id", name="ck_divisions_not_self_parent"),
        schema="gg",
    )
    op.create_index("ix_divisions_parent_id", "divisions", ["parent_id"], schema="gg")

    op.create_table(
        "media_assets",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("storage_key", sa.String(), nullable=True),
        sa.Column("external_url", sa.String(), nullable=True),
        sa.Column("mime_type", sa.String(), nullable=False),
        sa.Column("byte_size", sa.BigInteger(), nullable=True),
        sa.Column("alt_text", sa.Text(), nullable=True),
        sa.Column("uploaded_by", sa.BigInteger(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["uploaded_by"], ["gg.users.id"]),
        sa.UniqueConstraint("storage_key", name="uq_media_assets_storage_key"),
        sa.CheckConstraint(
            "external_url IS NULL OR external_url LIKE 'https://%'",
            name="ck_media_assets_https_url",
        ),
        sa.CheckConstraint("byte_size IS NULL OR byte_size > 0", name="ck_media_assets_byte_size"),
        sa.CheckConstraint(
            "(storage_key IS NOT NULL AND external_url IS NULL) "
            "OR (storage_key IS NULL AND external_url IS NOT NULL)",
            name="ck_media_assets_single_location",
        ),
        schema="gg",
    )

    op.create_table(
        "posts",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("division_id", sa.BigInteger(), nullable=False),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("body", sa.Text(), nullable=True),
        sa.Column("cover_id", sa.BigInteger(), nullable=True),
        sa.Column("status", sa.String(), nullable=False, server_default="draft"),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_by", sa.BigInteger(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["division_id"], ["gg.divisions.id"]),
        sa.ForeignKeyConstraint(["cover_id"], ["gg.media_assets.id"]),
        sa.ForeignKeyConstraint(["created_by"], ["gg.users.id"]),
        sa.CheckConstraint(
            "kind IN ('announcement', 'course_ad', 'volunteer_call', 'incident', 'abnet')",
            name="ck_posts_kind",
        ),
        sa.CheckConstraint("status IN ('draft', 'published', 'archived')", name="ck_posts_status"),
        sa.CheckConstraint(
            "status <> 'published' OR published_at IS NOT NULL",
            name="ck_posts_published_has_timestamp",
        ),
        sa.CheckConstraint(
            "expires_at IS NULL OR expires_at > published_at",
            name="ck_posts_expires_after_publish",
        ),
        schema="gg",
    )
    op.create_index(
        "ix_posts_published_at",
        "posts",
        [sa.text("published_at DESC")],
        schema="gg",
        postgresql_where=sa.text("status = 'published'"),
    )

    op.create_table(
        "events",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("division_id", sa.BigInteger(), nullable=True),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("category", sa.String(), nullable=False),
        sa.Column("recurrence", sa.String(), nullable=False, server_default="none"),
        sa.Column("rrule", sa.Text(), nullable=True),
        sa.Column("location", sa.Text(), nullable=True),
        sa.Column("is_public", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.ForeignKeyConstraint(["division_id"], ["gg.divisions.id"]),
        sa.CheckConstraint(
            "category IN ('prayer', 'liturgy', 'course', 'tsiwa', 'abnet', 'journey', 'graduation', 'other')",
            name="ck_events_category",
        ),
        sa.CheckConstraint(
            "recurrence IN ('none', 'weekly', 'monthly')", name="ck_events_recurrence"
        ),
        schema="gg",
    )

    op.create_table(
        "event_occurrences",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("event_id", sa.BigInteger(), nullable=False),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("location", sa.Text(), nullable=True),
        sa.Column("cancelled", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.ForeignKeyConstraint(["event_id"], ["gg.events.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("event_id", "starts_at", name="uq_event_occurrences_event_start"),
        sa.CheckConstraint(
            "ends_at IS NULL OR ends_at > starts_at",
            name="ck_event_occurrences_end_after_start",
        ),
        schema="gg",
    )
    op.create_index(
        "ix_event_occurrences_starts_at", "event_occurrences", ["starts_at"], schema="gg"
    )

    op.create_table(
        "resources",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("category", sa.String(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("english_title", sa.String(), nullable=True),
        sa.Column("author", sa.String(), nullable=True),
        sa.Column("department", sa.String(), nullable=True),
        sa.Column("batch_year", sa.Integer(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("media_id", sa.BigInteger(), nullable=True),
        sa.Column("link_url", sa.String(), nullable=True),
        sa.Column("is_available", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.ForeignKeyConstraint(["media_id"], ["gg.media_assets.id"]),
        sa.CheckConstraint("category IN ('spiritual', 'academic')", name="ck_resources_category"),
        sa.CheckConstraint(
            "batch_year IS NULL OR batch_year BETWEEN 1 AND 7", name="ck_resources_batch_year"
        ),
        sa.CheckConstraint(
            "link_url IS NULL OR link_url LIKE 'https://%'", name="ck_resources_https_url"
        ),
        sa.CheckConstraint(
            "NOT (media_id IS NOT NULL AND link_url IS NOT NULL)",
            name="ck_resources_single_source",
        ),
        schema="gg",
    )

    op.create_table(
        "resource_chapters",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("resource_id", sa.BigInteger(), nullable=False),
        sa.Column("chapter_number", sa.Integer(), nullable=False),
        sa.Column("label", sa.String(), nullable=False),
        sa.Column("link_url", sa.String(), nullable=False),
        sa.ForeignKeyConstraint(["resource_id"], ["gg.resources.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("resource_id", "chapter_number", name="uq_resource_chapters_res_num"),
        sa.CheckConstraint("chapter_number > 0", name="ck_resource_chapters_num_positive"),
        sa.CheckConstraint("link_url LIKE 'https://%'", name="ck_resource_chapters_https_url"),
        schema="gg",
    )

    op.create_table(
        "hymns",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("lyrics", sa.Text(), nullable=True),
        sa.Column("volume", sa.String(), nullable=True),
        sa.Column("is_featured", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.false()),
        schema="gg",
    )

    op.create_table(
        "hymn_media",
        sa.Column("hymn_id", sa.BigInteger(), primary_key=True),
        sa.Column("media_id", sa.BigInteger(), primary_key=True),
        sa.Column("kind", sa.String(), nullable=False),
        sa.ForeignKeyConstraint(["hymn_id"], ["gg.hymns.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["media_id"], ["gg.media_assets.id"]),
        sa.CheckConstraint("kind IN ('audio', 'video')", name="ck_hymn_media_kind"),
        schema="gg",
    )

    op.create_table(
        "albums",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("kind", sa.String(), nullable=False),
        sa.Column("year_ec", sa.Integer(), nullable=False),
        sa.Column("semester", sa.Integer(), nullable=True),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("cover_id", sa.BigInteger(), nullable=True),
        sa.Column("telegram_url", sa.String(), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.ForeignKeyConstraint(["cover_id"], ["gg.media_assets.id"]),
        sa.CheckConstraint("kind IN ('journey', 'graduation', 'other')", name="ck_albums_kind"),
        sa.CheckConstraint("semester IS NULL OR semester IN (1, 2)", name="ck_albums_semester"),
        sa.CheckConstraint(
            "telegram_url IS NULL OR telegram_url LIKE 'https://t.me/%'",
            name="ck_albums_telegram_url",
        ),
        sa.CheckConstraint("kind <> 'journey' OR semester IS NOT NULL", name="ck_albums_journey_sem"),
        schema="gg",
    )
    op.create_index("ix_albums_year_kind", "albums", [sa.text("year_ec DESC"), "kind"], schema="gg")

    op.create_table(
        "album_photos",
        sa.Column("album_id", sa.BigInteger(), primary_key=True),
        sa.Column("media_id", sa.BigInteger(), primary_key=True),
        sa.Column("caption", sa.Text(), nullable=True),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.ForeignKeyConstraint(["album_id"], ["gg.albums.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["media_id"], ["gg.media_assets.id"]),
        schema="gg",
    )

    op.create_table(
        "volunteer_opportunities",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("division_id", sa.BigInteger(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("location", sa.Text(), nullable=True),
        sa.Column("capacity", sa.Integer(), nullable=True),
        sa.Column("is_urgent", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("status", sa.String(), nullable=False, server_default="open"),
        sa.ForeignKeyConstraint(["division_id"], ["gg.divisions.id"]),
        sa.CheckConstraint("capacity IS NULL OR capacity > 0", name="ck_vol_opp_capacity"),
        sa.CheckConstraint("status IN ('open', 'closed', 'cancelled')", name="ck_vol_opp_status"),
        schema="gg",
    )

    op.create_table(
        "service_requests",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("type", sa.String(), nullable=False),
        sa.Column("subject", sa.String(), nullable=False, server_default="general"),
        sa.Column("requester_name", sa.String(200), nullable=False),
        sa.Column("organisation", sa.String(200), nullable=True),
        sa.Column("phone", sa.String(30), nullable=True),
        sa.Column("email", sa.String(), nullable=True),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("improvements", sa.Text(), nullable=True),
        sa.Column("suggested_features", sa.Text(), nullable=True),
        sa.Column("experience", sa.String(), nullable=True),
        sa.Column("status", sa.String(), nullable=False, server_default="new"),
        sa.Column("assigned_to", sa.BigInteger(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["assigned_to"], ["gg.users.id"]),
        sa.CheckConstraint(
            "type IN ('contact', 'deacon', 'teaching', 'labour', 'graduate', 'other')",
            name="ck_service_requests_type",
        ),
        sa.CheckConstraint(
            "subject IN ('general', 'feedback', 'feature_request', 'bug_report', 'suggestion', 'other')",
            name="ck_service_requests_subject",
        ),
        sa.CheckConstraint(
            "length(requester_name) BETWEEN 1 AND 200", name="ck_service_requests_name_len"
        ),
        sa.CheckConstraint(
            "organisation IS NULL OR length(organisation) <= 200",
            name="ck_service_requests_org_len",
        ),
        sa.CheckConstraint(
            "phone IS NULL OR length(phone) <= 30", name="ck_service_requests_phone_len"
        ),
        sa.CheckConstraint("length(message) <= 5000", name="ck_service_requests_message_len"),
        sa.CheckConstraint(
            "improvements IS NULL OR length(improvements) <= 3000",
            name="ck_service_requests_improvements_len",
        ),
        sa.CheckConstraint(
            "suggested_features IS NULL OR length(suggested_features) <= 3000",
            name="ck_service_requests_features_len",
        ),
        sa.CheckConstraint(
            "experience IS NULL OR experience IN ('excellent', 'good', 'average', 'poor')",
            name="ck_service_requests_experience",
        ),
        sa.CheckConstraint(
            "status IN ('new', 'in_progress', 'done', 'rejected', 'spam')",
            name="ck_service_requests_status",
        ),
        sa.CheckConstraint(
            "phone IS NOT NULL OR email IS NOT NULL", name="ck_service_requests_contact"
        ),
        schema="gg",
    )
    op.create_index(
        "ix_service_requests_status_created",
        "service_requests",
        ["status", "created_at"],
        schema="gg",
    )

    op.create_table(
        "fundraising_projects",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("contact_url", sa.String(), nullable=True),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.CheckConstraint(
            "contact_url IS NULL OR contact_url LIKE 'https://%'",
            name="ck_fundraising_https_url",
        ),
        schema="gg",
    )

    op.create_table(
        "content_blocks",
        sa.Column("key", sa.String(), primary_key=True),
        sa.Column("title", sa.String(), nullable=True),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("updated_by", sa.BigInteger(), nullable=True),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["updated_by"], ["gg.users.id"]),
        schema="gg",
    )

    op.create_table(
        "history_milestones",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("year_ec", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("body", sa.Text(), nullable=True),
        schema="gg",
    )

    op.create_table(
        "leadership_teams",
        sa.Column("year_ec", sa.Integer(), primary_key=True),
        sa.Column("photo_id", sa.BigInteger(), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["photo_id"], ["gg.media_assets.id"]),
        schema="gg",
    )

    op.create_table(
        "social_links",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("scope", sa.String(), nullable=False),
        sa.Column("purpose", sa.String(), nullable=False),
        sa.Column("label", sa.String(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("url", sa.String(), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.CheckConstraint("scope IN ('local', 'wider')", name="ck_social_links_scope"),
        sa.CheckConstraint(
            "purpose IN ('main', 'daily_reading', 'gallery', 'hymns', 'youtube', 'map', 'shop')",
            name="ck_social_links_purpose",
        ),
        sa.CheckConstraint("url LIKE 'https://%'", name="ck_social_links_https_url"),
        schema="gg",
    )

    if op.get_bind().dialect.name == "postgresql":
        op.execute(
            """
            ALTER TABLE gg.users
              ADD CONSTRAINT ck_users_phone_e164
              CHECK (phone ~ '^\\+[1-9][0-9]{7,14}$');
            ALTER TABLE gg.users
              ADD CONSTRAINT ck_users_full_name_nonempty
              CHECK (btrim(full_name) <> '');

            CREATE FUNCTION gg.touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN NEW.updated_at := now(); RETURN NEW; END $$;

            CREATE FUNCTION gg.check_division_depth() RETURNS trigger LANGUAGE plpgsql AS $$
            BEGIN
              IF NEW.parent_id IS NOT NULL AND (
                   EXISTS (SELECT 1 FROM gg.divisions WHERE id = NEW.parent_id AND parent_id IS NOT NULL)
                   OR EXISTS (SELECT 1 FROM gg.divisions WHERE parent_id = NEW.id)) THEN
                RAISE EXCEPTION 'divisions can only be two levels deep';
              END IF;
              RETURN NEW;
            END $$;

            CREATE TRIGGER divisions_depth BEFORE INSERT OR UPDATE ON gg.divisions
              FOR EACH ROW EXECUTE FUNCTION gg.check_division_depth();
            CREATE TRIGGER t_users BEFORE UPDATE ON gg.users
              FOR EACH ROW EXECUTE FUNCTION gg.touch_updated_at();
            CREATE TRIGGER t_divisions BEFORE UPDATE ON gg.divisions
              FOR EACH ROW EXECUTE FUNCTION gg.touch_updated_at();
            CREATE TRIGGER t_posts BEFORE UPDATE ON gg.posts
              FOR EACH ROW EXECUTE FUNCTION gg.touch_updated_at();
            CREATE TRIGGER t_content BEFORE UPDATE ON gg.content_blocks
              FOR EACH ROW EXECUTE FUNCTION gg.touch_updated_at();
            """
        )


def downgrade() -> None:
    if op.get_bind().dialect.name == "postgresql":
        op.execute(
            """
            DROP TRIGGER IF EXISTS t_content ON gg.content_blocks;
            DROP TRIGGER IF EXISTS t_posts ON gg.posts;
            DROP TRIGGER IF EXISTS t_divisions ON gg.divisions;
            DROP TRIGGER IF EXISTS t_users ON gg.users;
            DROP TRIGGER IF EXISTS divisions_depth ON gg.divisions;
            DROP FUNCTION IF EXISTS gg.check_division_depth();
            DROP FUNCTION IF EXISTS gg.touch_updated_at();
            """
        )

    op.drop_table("social_links", schema="gg")
    op.drop_table("leadership_teams", schema="gg")
    op.drop_table("history_milestones", schema="gg")
    op.drop_table("content_blocks", schema="gg")
    op.drop_table("fundraising_projects", schema="gg")
    op.drop_index("ix_service_requests_status_created", table_name="service_requests", schema="gg")
    op.drop_table("service_requests", schema="gg")
    op.drop_table("volunteer_opportunities", schema="gg")
    op.drop_table("album_photos", schema="gg")
    op.drop_index("ix_albums_year_kind", table_name="albums", schema="gg")
    op.drop_table("albums", schema="gg")
    op.drop_table("hymn_media", schema="gg")
    op.drop_table("hymns", schema="gg")
    op.drop_table("resource_chapters", schema="gg")
    op.drop_table("resources", schema="gg")
    op.drop_index("ix_event_occurrences_starts_at", table_name="event_occurrences", schema="gg")
    op.drop_table("event_occurrences", schema="gg")
    op.drop_table("events", schema="gg")
    op.drop_index("ix_posts_published_at", table_name="posts", schema="gg")
    op.drop_table("posts", schema="gg")
    op.drop_table("media_assets", schema="gg")
    op.drop_index("ix_divisions_parent_id", table_name="divisions", schema="gg")
    op.drop_table("divisions", schema="gg")
    op.drop_index("uq_users_email_lower", table_name="users", schema="gg")
    op.drop_table("users", schema="gg")
