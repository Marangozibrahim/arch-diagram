"""add auth: users, diagram_access, user_id on diagrams

Revision ID: 0002
Revises: 0001
Create Date: 2026-05-19
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. users table (must exist before diagrams.user_id FK)
    op.create_table(
        "users",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("username", sa.String(64), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_users_username", "users", ["username"], unique=True)
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    # 2. user_id FK on diagrams (nullable — existing rows become orphaned)
    op.add_column("diagrams", sa.Column("user_id", UUID(as_uuid=True), nullable=True))
    op.create_foreign_key("fk_diagrams_user_id", "diagrams", "users", ["user_id"], ["id"], ondelete="SET NULL")
    op.create_index("ix_diagrams_user_id", "diagrams", ["user_id"])

    # 3. diagram_access table (FKs to both diagrams and users)
    op.create_table(
        "diagram_access",
        sa.Column("id", UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("diagram_id", UUID(as_uuid=True), sa.ForeignKey("diagrams.id", ondelete="CASCADE"), nullable=False),
        sa.Column("token", UUID(as_uuid=True), nullable=False, server_default=sa.text("gen_random_uuid()")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("created_by", UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
    )
    op.create_index("ix_diagram_access_diagram_id", "diagram_access", ["diagram_id"])
    op.create_index("ix_diagram_access_token", "diagram_access", ["token"], unique=True)


def downgrade() -> None:
    op.drop_table("diagram_access")
    op.drop_constraint("fk_diagrams_user_id", "diagrams", type_="foreignkey")
    op.drop_index("ix_diagrams_user_id", table_name="diagrams")
    op.drop_column("diagrams", "user_id")
    op.drop_table("users")
