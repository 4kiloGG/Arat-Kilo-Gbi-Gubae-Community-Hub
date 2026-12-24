"""Create Bible study reading plan tables."""

from alembic import op
import sqlalchemy as sa

revision = "0001_bible_study"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE SCHEMA IF NOT EXISTS gg")
    op.create_table(
        "reading_plans",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("testament", sa.String(), nullable=False),
        sa.Column("title", sa.String(), nullable=False),
        sa.Column("year_ec", sa.Integer(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.CheckConstraint("testament IN ('old', 'new')", name="ck_reading_plans_testament"),
        schema="gg",
    )
    op.create_index(
        "one_active_plan", "reading_plans", ["testament"], unique=True,
        schema="gg", postgresql_where=sa.text("is_active"),
    )
    op.create_table(
        "reading_items",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("plan_id", sa.BigInteger(), nullable=False),
        sa.Column("schedule_no", sa.Integer(), nullable=False),
        sa.Column("week_no", sa.Integer(), nullable=False),
        sa.Column("day_no", sa.Integer(), nullable=True),
        sa.Column("weekday", sa.String(), nullable=False),
        sa.Column("reading_date", sa.Date(), nullable=True),
        sa.Column("passage", sa.String(), nullable=False),
        sa.Column("verse_count", sa.Integer(), nullable=True),
        sa.Column("is_rest_day", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("topic", sa.String(), nullable=True),
        sa.Column("link_url", sa.String(), nullable=True),
        sa.CheckConstraint("schedule_no > 0", name="ck_reading_items_schedule_positive"),
        sa.CheckConstraint("week_no > 0", name="ck_reading_items_week_positive"),
        sa.CheckConstraint("day_no IS NULL OR day_no > 0", name="ck_reading_items_day_positive"),
        sa.ForeignKeyConstraint(["plan_id"], ["gg.reading_plans.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("plan_id", "schedule_no", name="uq_reading_items_plan_schedule"),
        schema="gg",
    )
    op.create_index(
        "reading_items_plan_day_unique", "reading_items", ["plan_id", "day_no"],
        unique=True, schema="gg", postgresql_where=sa.text("day_no IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index("reading_items_plan_day_unique", table_name="reading_items", schema="gg")
    op.drop_table("reading_items", schema="gg")
    op.drop_index("one_active_plan", table_name="reading_plans", schema="gg")
    op.drop_table("reading_plans", schema="gg")
