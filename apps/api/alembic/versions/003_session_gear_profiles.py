"""session gear profiles for cloud sync

Revision ID: 003
Revises: 002
Create Date: 2026-05-16

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("sessions", sa.Column("gear_profiles", sa.JSON(), nullable=True))
    op.add_column("sessions", sa.Column("active_gear_id", sa.String(64), nullable=True))


def downgrade() -> None:
    op.drop_column("sessions", "active_gear_id")
    op.drop_column("sessions", "gear_profiles")
