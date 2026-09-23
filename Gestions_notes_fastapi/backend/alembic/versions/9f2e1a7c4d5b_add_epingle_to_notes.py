"""add epingle to notes table

Revision ID: 9f2e1a7c4d5b
Revises: bbe903b55e1a
Create Date: 2026-09-20 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9f2e1a7c4d5b'
down_revision: Union[str, Sequence[str], None] = 'bbe903b55e1a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Ajout de la colonne epingle (notes épinglées en haut)."""
    op.add_column(
        'notes',
        sa.Column('epingle', sa.Boolean(), server_default=sa.text('false'), nullable=False),
    )


def downgrade() -> None:
    """Suppression de la colonne epingle."""
    op.drop_column('notes', 'epingle')