"""Link reports to users and keep findings in the shape of the v0 contract.

The prototype reports of 0001 have no owner, so they are deleted: nobody could open them through
the v0 endpoints. evidence_phrases is replaced by report_findings.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-28
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_table("evidence_phrases")
    op.execute("DELETE FROM reports")

    op.alter_column("reports", "risk_level", new_column_name="level")
    op.add_column("reports", sa.Column("user_id", sa.Uuid(), nullable=False))
    op.create_foreign_key(
        "reports_user_id_fkey", "reports", "users", ["user_id"], ["id"], ondelete="CASCADE"
    )
    op.add_column("reports", sa.Column("languages", postgresql.ARRAY(sa.String(2)), nullable=False))
    op.add_column("reports", sa.Column("taxonomy_version", sa.String(16), nullable=False))
    op.create_check_constraint(
        "ck_reports_level", "reports", "level IN ('none', 'low', 'moderate', 'high')"
    )
    op.create_index("ix_reports_user_created", "reports", ["user_id", "created_at", "id"])

    op.create_table(
        "report_findings",
        sa.Column("id", sa.BigInteger(), primary_key=True),
        sa.Column(
            "report_id",
            sa.Uuid(),
            sa.ForeignKey("reports.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("kind", sa.String(16), nullable=False),
        sa.Column("type", sa.String(32), nullable=False),
        sa.Column("speaker", sa.String(8), nullable=False),
        sa.Column("phrase", sa.String(300), nullable=False),
        sa.Column("unclear", sa.Boolean(), nullable=False),
        sa.Column("recent", sa.Boolean(), nullable=True),
        sa.CheckConstraint("kind IN ('risk', 'protective')", name="ck_report_findings_kind"),
        sa.CheckConstraint("speaker IN ('user', 'other')", name="ck_report_findings_speaker"),
    )
    op.create_index("ix_report_findings_report_id", "report_findings", ["report_id"])


def downgrade() -> None:
    # The reports of users cannot be kept without their owner, as in 0001.
    op.drop_table("report_findings")
    op.execute("DELETE FROM reports")

    op.drop_index("ix_reports_user_created", table_name="reports")
    op.drop_constraint("ck_reports_level", "reports", type_="check")
    op.drop_column("reports", "taxonomy_version")
    op.drop_column("reports", "languages")
    op.drop_column("reports", "user_id")
    op.alter_column("reports", "level", new_column_name="risk_level")

    op.create_table(
        "evidence_phrases",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "report_id",
            sa.Uuid(),
            sa.ForeignKey("reports.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("phrase", sa.Text(), nullable=False),
        sa.Column("indicator", sa.String(64), nullable=True),
    )
