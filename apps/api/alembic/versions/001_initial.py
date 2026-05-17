"""initial sessions analyses

Revision ID: 001
Revises:
Create Date: 2026-05-15

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "sessions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("client_fingerprint", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "analyses",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("sessions.id"), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("scene", sa.String(32), nullable=False),
        sa.Column("scene_source", sa.String(16), nullable=False),
        sa.Column("scene_confidence", sa.Float(), nullable=False),
        sa.Column("params", postgresql.JSONB(), nullable=False),
        sa.Column("suggestions", postgresql.JSONB(), nullable=False),
        sa.Column("interpretation", sa.String(2048), nullable=False),
        sa.Column("exif_raw", postgresql.JSONB(), nullable=True),
        sa.Column("image_key", sa.String(512), nullable=False),
        sa.Column("thumb_key", sa.String(512), nullable=False),
        sa.Column("partial", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_analyses_session_created", "analyses", ["session_id", "created_at"])
    op.create_index("ix_analyses_expires_at", "analyses", ["expires_at"])


def downgrade() -> None:
    op.drop_index("ix_analyses_expires_at", table_name="analyses")
    op.drop_index("ix_analyses_session_created", table_name="analyses")
    op.drop_table("analyses")
    op.drop_table("sessions")
