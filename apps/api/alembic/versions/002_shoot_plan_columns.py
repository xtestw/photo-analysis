"""shoot plan columns on analyses

Revision ID: 002
Revises: 001
Create Date: 2026-05-16

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("analyses", sa.Column("reference_profile", sa.JSON(), nullable=True))
    op.add_column("analyses", sa.Column("shoot_plan", sa.JSON(), nullable=True))
    op.add_column("analyses", sa.Column("shoot_context", sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column("analyses", "shoot_context")
    op.drop_column("analyses", "shoot_plan")
    op.drop_column("analyses", "reference_profile")
