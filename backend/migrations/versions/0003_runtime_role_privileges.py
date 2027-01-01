"""Grant the non-login application role access to migrated application tables."""

from alembic import op

revision = "0003_runtime_role_privileges"
down_revision = "0002_phase1_public"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gg_app') THEN
            EXECUTE 'CREATE ROLE gg_app NOLOGIN';
          END IF;
        END
        $$;
        GRANT USAGE ON SCHEMA gg TO gg_app;
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA gg TO gg_app;
        GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA gg TO gg_app;
        ALTER DEFAULT PRIVILEGES IN SCHEMA gg
          GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO gg_app;
        ALTER DEFAULT PRIVILEGES IN SCHEMA gg
          GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO gg_app;
        """
    )


def downgrade() -> None:
    op.execute(
        """
        ALTER DEFAULT PRIVILEGES IN SCHEMA gg
          REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLES FROM gg_app;
        ALTER DEFAULT PRIVILEGES IN SCHEMA gg
          REVOKE USAGE, SELECT, UPDATE ON SEQUENCES FROM gg_app;
        REVOKE SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA gg FROM gg_app;
        REVOKE USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA gg FROM gg_app;
        REVOKE USAGE ON SCHEMA gg FROM gg_app;
        """
    )
