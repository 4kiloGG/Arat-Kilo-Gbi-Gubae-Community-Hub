"""SQLAlchemy persistence models for Phase 1 public tables and shared user identity."""

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    LargeBinary,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base

_ID = BigInteger().with_variant(Integer, "sqlite")


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'active', 'graduated', 'suspended', 'deleted')",
            name="ck_users_status",
        ),
        CheckConstraint("gender IN ('male', 'female')", name="ck_users_gender"),
        CheckConstraint("status <> 'active' OR consented_at IS NOT NULL", name="ck_users_consent"),
        Index(
            "uq_users_email_lower",
            text("lower(email)"),
            unique=True,
            postgresql_where=text("email IS NOT NULL"),
        ),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    phone: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    email: Mapped[str | None] = mapped_column(String, nullable=True)
    password_hash: Mapped[str] = mapped_column(String, nullable=False)
    full_name: Mapped[str] = mapped_column(String, nullable=False)
    gender: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="pending")
    consented_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class AuthSession(Base):
    __tablename__ = "sessions"
    __table_args__ = (
        CheckConstraint("expires_at > created_at", name="ck_sessions_expiry"),
        Index("ix_sessions_user_id", "user_id"),
        {"schema": "gg"},
    )

    token_hash: Mapped[bytes] = mapped_column(LargeBinary, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.users.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


ADMIN_PERMISSION_KEYS = (
    "volunteering.manage",
    "hymns.manage",
    "case_reports.manage",
    "programs.manage",
    "hawaryat.manage",
    "bible_study.manage",
    "gallery.manage",
    "media_kfl.manage",
    "admin.permissions.manage",
)


class AdminPermissionGrant(Base):
    __tablename__ = "admin_permission_grants"
    __table_args__ = (
        CheckConstraint(
            "permission_key IN ("
            "'volunteering.manage', 'hymns.manage', 'case_reports.manage', "
            "'programs.manage', 'hawaryat.manage', 'bible_study.manage', "
            "'gallery.manage', 'media_kfl.manage', 'admin.permissions.manage')",
            name="ck_admin_permission_grants_key",
        ),
        Index(
            "uq_admin_permission_grants_active",
            "user_id",
            "permission_key",
            unique=True,
            postgresql_where=text("revoked_at IS NULL"),
            sqlite_where=text("revoked_at IS NULL"),
        ),
        Index("ix_admin_permission_grants_user_id", "user_id"),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    user_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.users.id", ondelete="CASCADE"), nullable=False
    )
    permission_key: Mapped[str] = mapped_column(String, nullable=False)
    granted_by: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.users.id", ondelete="RESTRICT"), nullable=False
    )
    granted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    revoked_by: Mapped[int | None] = mapped_column(
        _ID, ForeignKey("gg.users.id", ondelete="SET NULL"), nullable=True
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Division(Base):
    __tablename__ = "divisions"
    __table_args__ = (
        CheckConstraint("parent_id <> id", name="ck_divisions_not_self_parent"),
        Index("ix_divisions_parent_id", "parent_id"),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    parent_id: Mapped[int | None] = mapped_column(
        _ID, ForeignKey("gg.divisions.id", ondelete="RESTRICT"), nullable=True
    )
    slug: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    name_am: Mapped[str] = mapped_column(String, nullable=False)
    summary_am: Mapped[str | None] = mapped_column(Text, nullable=True)
    details_am: Mapped[str | None] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class MediaAsset(Base):
    __tablename__ = "media_assets"
    __table_args__ = (
        CheckConstraint(
            "external_url IS NULL OR external_url LIKE 'https://%'",
            name="ck_media_assets_https_url",
        ),
        CheckConstraint("byte_size IS NULL OR byte_size > 0", name="ck_media_assets_byte_size"),
        CheckConstraint(
            "(storage_key IS NOT NULL AND external_url IS NULL) "
            "OR (storage_key IS NULL AND external_url IS NOT NULL)",
            name="ck_media_assets_single_location",
        ),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    storage_key: Mapped[str | None] = mapped_column(String, unique=True, nullable=True)
    external_url: Mapped[str | None] = mapped_column(String, nullable=True)
    mime_type: Mapped[str] = mapped_column(String, nullable=False)
    byte_size: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    alt_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[int | None] = mapped_column(_ID, ForeignKey("gg.users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Post(Base):
    __tablename__ = "posts"
    __table_args__ = (
        CheckConstraint(
            "kind IN ('announcement', 'course_ad', 'volunteer_call', 'incident', 'abnet')",
            name="ck_posts_kind",
        ),
        CheckConstraint(
            "status IN ('draft', 'published', 'archived')", name="ck_posts_status"
        ),
        CheckConstraint(
            "status <> 'published' OR published_at IS NOT NULL",
            name="ck_posts_published_has_timestamp",
        ),
        CheckConstraint(
            "expires_at IS NULL OR expires_at > published_at",
            name="ck_posts_expires_after_publish",
        ),
        Index(
            "ix_posts_published_at",
            text("published_at DESC"),
            postgresql_where=text("status = 'published'"),
        ),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    division_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.divisions.id"), nullable=False
    )
    kind: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    body: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_id: Mapped[int | None] = mapped_column(
        _ID, ForeignKey("gg.media_assets.id"), nullable=True
    )
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="draft")
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_by: Mapped[int] = mapped_column(_ID, ForeignKey("gg.users.id"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint(
            "category IN ('prayer', 'liturgy', 'course', 'tsiwa', 'abnet', 'journey', 'graduation', 'other')",
            name="ck_events_category",
        ),
        CheckConstraint(
            "recurrence IN ('none', 'weekly', 'monthly')", name="ck_events_recurrence"
        ),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    division_id: Mapped[int | None] = mapped_column(
        _ID, ForeignKey("gg.divisions.id"), nullable=True
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    recurrence: Mapped[str] = mapped_column(String, nullable=False, server_default="none")
    rrule: Mapped[str | None] = mapped_column(Text, nullable=True)
    location: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_public: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))


class EventOccurrence(Base):
    __tablename__ = "event_occurrences"
    __table_args__ = (
        UniqueConstraint("event_id", "starts_at", name="uq_event_occurrences_event_start"),
        CheckConstraint(
            "ends_at IS NULL OR ends_at > starts_at", name="ck_event_occurrences_end_after_start"
        ),
        Index("ix_event_occurrences_starts_at", "starts_at"),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    event_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.events.id", ondelete="CASCADE"), nullable=False
    )
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    location: Mapped[str | None] = mapped_column(Text, nullable=True)
    cancelled: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))


class Resource(Base):
    __tablename__ = "resources"
    __table_args__ = (
        CheckConstraint("category IN ('spiritual', 'academic')", name="ck_resources_category"),
        CheckConstraint(
            "batch_year IS NULL OR batch_year BETWEEN 1 AND 7", name="ck_resources_batch_year"
        ),
        CheckConstraint(
            "link_url IS NULL OR link_url LIKE 'https://%'", name="ck_resources_https_url"
        ),
        CheckConstraint(
            "NOT (media_id IS NOT NULL AND link_url IS NOT NULL)",
            name="ck_resources_single_source",
        ),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    category: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    english_title: Mapped[str | None] = mapped_column(String, nullable=True)
    author: Mapped[str | None] = mapped_column(String, nullable=True)
    department: Mapped[str | None] = mapped_column(String, nullable=True)
    batch_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    media_id: Mapped[int | None] = mapped_column(
        _ID, ForeignKey("gg.media_assets.id"), nullable=True
    )
    link_url: Mapped[str | None] = mapped_column(String, nullable=True)
    is_available: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))


class ResourceChapter(Base):
    __tablename__ = "resource_chapters"
    __table_args__ = (
        CheckConstraint("chapter_number > 0", name="ck_resource_chapters_num_positive"),
        CheckConstraint("link_url LIKE 'https://%'", name="ck_resource_chapters_https_url"),
        UniqueConstraint("resource_id", "chapter_number", name="uq_resource_chapters_res_num"),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    resource_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.resources.id", ondelete="CASCADE"), nullable=False
    )
    chapter_number: Mapped[int] = mapped_column(Integer, nullable=False)
    label: Mapped[str] = mapped_column(String, nullable=False)
    link_url: Mapped[str] = mapped_column(String, nullable=False)


class Hymn(Base):
    __tablename__ = "hymns"
    __table_args__ = {"schema": "gg"}

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    lyrics: Mapped[str | None] = mapped_column(Text, nullable=True)
    volume: Mapped[str | None] = mapped_column(String, nullable=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))


class HymnMedia(Base):
    __tablename__ = "hymn_media"
    __table_args__ = (
        CheckConstraint("kind IN ('audio', 'video')", name="ck_hymn_media_kind"),
        {"schema": "gg"},
    )

    hymn_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.hymns.id", ondelete="CASCADE"), primary_key=True
    )
    media_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.media_assets.id"), primary_key=True
    )
    kind: Mapped[str] = mapped_column(String, nullable=False)


class Album(Base):
    __tablename__ = "albums"
    __table_args__ = (
        CheckConstraint("kind IN ('journey', 'graduation', 'other')", name="ck_albums_kind"),
        CheckConstraint("semester IS NULL OR semester IN (1, 2)", name="ck_albums_semester"),
        CheckConstraint(
            "telegram_url IS NULL OR telegram_url LIKE 'https://t.me/%'",
            name="ck_albums_telegram_url",
        ),
        CheckConstraint("kind <> 'journey' OR semester IS NOT NULL", name="ck_albums_journey_sem"),
        Index("ix_albums_year_kind", text("year_ec DESC"), "kind"),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    kind: Mapped[str] = mapped_column(String, nullable=False)
    year_ec: Mapped[int] = mapped_column(Integer, nullable=False)
    semester: Mapped[int | None] = mapped_column(Integer, nullable=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_id: Mapped[int | None] = mapped_column(
        _ID, ForeignKey("gg.media_assets.id"), nullable=True
    )
    telegram_url: Mapped[str | None] = mapped_column(String, nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))


class AlbumPhoto(Base):
    __tablename__ = "album_photos"
    __table_args__ = {"schema": "gg"}

    album_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.albums.id", ondelete="CASCADE"), primary_key=True
    )
    media_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.media_assets.id"), primary_key=True
    )
    caption: Mapped[str | None] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")


class VolunteerOpportunity(Base):
    __tablename__ = "volunteer_opportunities"
    __table_args__ = (
        CheckConstraint("capacity IS NULL OR capacity > 0", name="ck_vol_opp_capacity"),
        CheckConstraint(
            "status IN ('open', 'closed', 'cancelled')", name="ck_vol_opp_status"
        ),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    division_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.divisions.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    starts_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    location: Mapped[str | None] = mapped_column(Text, nullable=True)
    capacity: Mapped[int | None] = mapped_column(Integer, nullable=True)
    is_urgent: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="open")


class VolunteerSignup(Base):
    __tablename__ = "volunteer_signups"
    __table_args__ = {"schema": "gg"}

    opportunity_id: Mapped[int] = mapped_column(
        _ID,
        ForeignKey("gg.volunteer_opportunities.id", ondelete="CASCADE"),
        primary_key=True,
    )
    user_id: Mapped[int] = mapped_column(
        _ID, ForeignKey("gg.users.id", ondelete="CASCADE"), primary_key=True
    )
    signed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ServiceRequest(Base):
    __tablename__ = "service_requests"
    __table_args__ = (
        CheckConstraint(
            "type IN ('contact', 'deacon', 'teaching', 'labour', 'graduate', 'other')",
            name="ck_service_requests_type",
        ),
        CheckConstraint(
            "subject IN ('general', 'feedback', 'feature_request', 'bug_report', 'suggestion', 'other')",
            name="ck_service_requests_subject",
        ),
        CheckConstraint(
            "length(requester_name) BETWEEN 1 AND 200", name="ck_service_requests_name_len"
        ),
        CheckConstraint(
            "organisation IS NULL OR length(organisation) <= 200",
            name="ck_service_requests_org_len",
        ),
        CheckConstraint(
            "phone IS NULL OR length(phone) <= 30", name="ck_service_requests_phone_len"
        ),
        CheckConstraint("length(message) <= 5000", name="ck_service_requests_message_len"),
        CheckConstraint(
            "improvements IS NULL OR length(improvements) <= 3000",
            name="ck_service_requests_improvements_len",
        ),
        CheckConstraint(
            "suggested_features IS NULL OR length(suggested_features) <= 3000",
            name="ck_service_requests_features_len",
        ),
        CheckConstraint(
            "experience IS NULL OR experience IN ('excellent', 'good', 'average', 'poor')",
            name="ck_service_requests_experience",
        ),
        CheckConstraint(
            "status IN ('new', 'in_progress', 'done', 'rejected', 'spam')",
            name="ck_service_requests_status",
        ),
        CheckConstraint(
            "phone IS NOT NULL OR email IS NOT NULL", name="ck_service_requests_contact"
        ),
        Index("ix_service_requests_status_created", "status", "created_at"),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    type: Mapped[str] = mapped_column(String, nullable=False)
    subject: Mapped[str] = mapped_column(String, nullable=False, server_default="general")
    requester_name: Mapped[str] = mapped_column(String(200), nullable=False)
    organisation: Mapped[str | None] = mapped_column(String(200), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    email: Mapped[str | None] = mapped_column(String, nullable=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    improvements: Mapped[str | None] = mapped_column(Text, nullable=True)
    suggested_features: Mapped[str | None] = mapped_column(Text, nullable=True)
    experience: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="new")
    assigned_to: Mapped[int | None] = mapped_column(_ID, ForeignKey("gg.users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class FundraisingProject(Base):
    __tablename__ = "fundraising_projects"
    __table_args__ = (
        CheckConstraint(
            "contact_url IS NULL OR contact_url LIKE 'https://%'",
            name="ck_fundraising_https_url",
        ),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    contact_url: Mapped[str | None] = mapped_column(String, nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))


class ContentBlock(Base):
    __tablename__ = "content_blocks"
    __table_args__ = {"schema": "gg"}

    key: Mapped[str] = mapped_column(String, primary_key=True)
    title: Mapped[str | None] = mapped_column(String, nullable=True)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    updated_by: Mapped[int | None] = mapped_column(_ID, ForeignKey("gg.users.id"), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )


class HistoryMilestone(Base):
    __tablename__ = "history_milestones"
    __table_args__ = {"schema": "gg"}

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    year_ec: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    body: Mapped[str | None] = mapped_column(Text, nullable=True)


class LeadershipTeam(Base):
    __tablename__ = "leadership_teams"
    __table_args__ = {"schema": "gg"}

    year_ec: Mapped[int] = mapped_column(Integer, primary_key=True)
    photo_id: Mapped[int | None] = mapped_column(
        _ID, ForeignKey("gg.media_assets.id"), nullable=True
    )
    note: Mapped[str | None] = mapped_column(Text, nullable=True)


class SocialLink(Base):
    __tablename__ = "social_links"
    __table_args__ = (
        CheckConstraint("scope IN ('local', 'wider')", name="ck_social_links_scope"),
        CheckConstraint(
            "purpose IN ('main', 'daily_reading', 'gallery', 'hymns', 'youtube', 'map', 'shop')",
            name="ck_social_links_purpose",
        ),
        CheckConstraint("url LIKE 'https://%'", name="ck_social_links_https_url"),
        {"schema": "gg"},
    )

    id: Mapped[int] = mapped_column(_ID, primary_key=True)
    scope: Mapped[str] = mapped_column(String, nullable=False)
    purpose: Mapped[str] = mapped_column(String, nullable=False)
    label: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
