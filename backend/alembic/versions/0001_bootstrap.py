"""Create private Sprout library and review foundation."""
from alembic import op
import sqlalchemy as sa

revision = "0001_bootstrap"
down_revision = None
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.execute("CREATE SCHEMA IF NOT EXISTS sprout")
    op.execute("DO $$ BEGIN CREATE ROLE sprout_app NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$")
    op.execute("REVOKE ALL ON SCHEMA sprout FROM PUBLIC, anon, authenticated")
    op.execute("GRANT USAGE ON SCHEMA sprout TO sprout_app")
    op.create_table("domains", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("code", sa.Text(), unique=True, nullable=False), sa.Column("name", sa.Text(), nullable=False), schema="sprout")
    op.create_table("subdomains", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("domain_id", sa.Uuid(), sa.ForeignKey("sprout.domains.id"), nullable=False), sa.Column("code", sa.Text(), unique=True, nullable=False), sa.Column("name", sa.Text(), nullable=False), sa.Column("catalog_status", sa.Text()), schema="sprout")
    op.create_table("skill_families", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("subdomain_id", sa.Uuid(), sa.ForeignKey("sprout.subdomains.id")), sa.Column("name", sa.Text(), nullable=False), schema="sprout")
    op.create_table("skills", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("external_id", sa.Text(), unique=True, nullable=False), sa.Column("domain_id", sa.Uuid(), sa.ForeignKey("sprout.domains.id")), sa.Column("subdomain_id", sa.Uuid(), sa.ForeignKey("sprout.subdomains.id")), sa.Column("family_id", sa.Uuid(), sa.ForeignKey("sprout.skill_families.id")), sa.Column("canonical_text", sa.Text(), nullable=False), sa.Column("esdm_level_raw", sa.Text()), sa.Column("esdm_level_min", sa.SmallInteger()), sa.Column("status", sa.Text()), sa.Column("normative_age_months", sa.SmallInteger()), sa.Column("is_anchor", sa.Boolean(), nullable=False, server_default=sa.false()), sa.Column("pilot_scope", sa.Boolean(), nullable=False, server_default=sa.false()), schema="sprout")
    op.create_table("library_versions", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("label", sa.Text(), nullable=False), sa.Column("imported_at", sa.DateTime(timezone=True), server_default=sa.func.now()), sa.Column("source_filename", sa.Text(), nullable=False), sa.Column("source_sha256", sa.Text(), nullable=False), sa.Column("record_counts", sa.JSON(), nullable=False), schema="sprout")
    op.create_table("activities", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("external_id", sa.Text(), unique=True, nullable=False), sa.Column("library_type", sa.Text(), nullable=False), sa.Column("name", sa.Text(), nullable=False), sa.Column("objective", sa.Text()), sa.Column("steps", sa.JSON()), sa.Column("materials_text", sa.Text()), sa.Column("materials", sa.JSON()), sa.Column("outcome_text", sa.Text()), sa.Column("progression_text", sa.Text()), sa.Column("safety_text", sa.Text()), sa.Column("duration_min", sa.SmallInteger()), sa.Column("effort", sa.SmallInteger()), sa.Column("l_in", sa.SmallInteger()), sa.Column("sensory_load", sa.JSON()), sa.Column("theme_tags", sa.ARRAY(sa.Text())), sa.Column("setting_tags", sa.ARRAY(sa.Text())), sa.Column("source_citation", sa.Text()), sa.Column("provenance_class", sa.Text()), sa.Column("evidence_status", sa.Text()), sa.Column("library_version_id", sa.Uuid(), sa.ForeignKey("sprout.library_versions.id")), schema="sprout")
    op.create_table("activity_skills", sa.Column("activity_id", sa.Uuid(), sa.ForeignKey("sprout.activities.id", ondelete="CASCADE"), primary_key=True), sa.Column("skill_id", sa.Uuid(), sa.ForeignKey("sprout.skills.id"), primary_key=True), sa.Column("role", sa.Text(), nullable=False), schema="sprout")
    op.create_table("activity_review", sa.Column("activity_id", sa.Uuid(), sa.ForeignKey("sprout.activities.id", ondelete="CASCADE"), primary_key=True), sa.Column("state", sa.Text(), nullable=False, server_default="draft"), sa.Column("reviewer_id", sa.Uuid()), sa.Column("reviewed_at", sa.DateTime(timezone=True)), sa.Column("notes", sa.Text()), schema="sprout")
    op.create_table("review_issues", sa.Column("id", sa.Uuid(), primary_key=True), sa.Column("external_review_id", sa.Text()), sa.Column("activity_id", sa.Uuid(), sa.ForeignKey("sprout.activities.id")), sa.Column("skill_id", sa.Uuid(), sa.ForeignKey("sprout.skills.id")), sa.Column("priority", sa.Text(), nullable=False), sa.Column("issue_type", sa.Text(), nullable=False), sa.Column("finding", sa.Text()), sa.Column("required_action", sa.Text()), sa.Column("status", sa.Text(), nullable=False, server_default="open"), sa.Column("resolved_by", sa.Uuid()), sa.Column("resolved_at", sa.DateTime(timezone=True)), schema="sprout")
    tables = ["domains", "subdomains", "skill_families", "skills", "library_versions", "activities", "activity_skills", "activity_review", "review_issues"]
    for table in tables:
        op.execute(f'ALTER TABLE sprout."{table}" ENABLE ROW LEVEL SECURITY')
        op.execute(f'CREATE POLICY "sprout_app access" ON sprout."{table}" TO sprout_app USING (true) WITH CHECK (true)')
        op.execute(f'GRANT SELECT, INSERT, UPDATE, DELETE ON sprout."{table}" TO sprout_app')

def downgrade() -> None:
    op.execute("DROP SCHEMA sprout CASCADE")
