"""Add bearer sessions, explicit admin permissions, and volunteer signups."""

from alembic import op
import sqlalchemy as sa

revision = "0004_volunteering_admin_access"
down_revision = "0003_runtime_role_privileges"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "sessions",
        sa.Column("token_hash", sa.LargeBinary(), nullable=False),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint("expires_at > created_at", name="ck_sessions_expiry"),
        sa.ForeignKeyConstraint(["user_id"], ["gg.users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("token_hash"),
        schema="gg",
    )
    op.create_index("ix_sessions_user_id", "sessions", ["user_id"], schema="gg")

    op.create_table(
        "admin_permission_grants",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("permission_key", sa.String(), nullable=False),
        sa.Column("granted_by", sa.BigInteger(), nullable=False),
        sa.Column(
            "granted_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("revoked_by", sa.BigInteger(), nullable=True),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "permission_key IN ("
            "'volunteering.manage', 'hymns.manage', 'case_reports.manage', "
            "'programs.manage', 'hawaryat.manage', 'bible_study.manage', "
            "'gallery.manage', 'media_kfl.manage', 'admin.permissions.manage')",
            name="ck_admin_permission_grants_key",
        ),
        sa.ForeignKeyConstraint(["user_id"], ["gg.users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["granted_by"], ["gg.users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["revoked_by"], ["gg.users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
        schema="gg",
    )
    op.create_index(
        "uq_admin_permission_grants_active",
        "admin_permission_grants",
        ["user_id", "permission_key"],
        unique=True,
        schema="gg",
        postgresql_where=sa.text("revoked_at IS NULL"),
    )
    op.create_index(
        "ix_admin_permission_grants_user_id",
        "admin_permission_grants",
        ["user_id"],
        schema="gg",
    )

    op.create_table(
        "volunteer_signups",
        sa.Column("opportunity_id", sa.BigInteger(), nullable=False),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "signed_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["opportunity_id"], ["gg.volunteer_opportunities.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["gg.users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("opportunity_id", "user_id"),
        schema="gg",
    )

    op.execute(
        """
        GRANT SELECT, INSERT, UPDATE, DELETE
          ON TABLE gg.sessions, gg.admin_permission_grants, gg.volunteer_signups TO gg_app;
        GRANT USAGE, SELECT, UPDATE
          ON ALL SEQUENCES IN SCHEMA gg TO gg_app;
        """
    )


def downgrade() -> None:
    op.drop_table("volunteer_signups", schema="gg")
    op.drop_index("ix_admin_permission_grants_user_id", table_name="admin_permission_grants", schema="gg")
    op.drop_index("uq_admin_permission_grants_active", table_name="admin_permission_grants", schema="gg")
    op.drop_table("admin_permission_grants", schema="gg")
    op.drop_index("ix_sessions_user_id", table_name="sessions", schema="gg")
    op.drop_table("sessions", schema="gg")
