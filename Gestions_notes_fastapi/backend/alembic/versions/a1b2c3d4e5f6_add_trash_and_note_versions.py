"""add trash and note versions

Revision ID: a1b2c3d4e5f6
Revises: 9f2e1a7c4d5b
Create Date: 2026-09-20 16:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = '9f2e1a7c4d5b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Corbeille (soft delete) + historique des versions de notes."""
    op.add_column(
        'notes',
        sa.Column('est_supprime', sa.Boolean(), server_default=sa.text('false'), nullable=False),
    )
    op.add_column(
        'notes',
        sa.Column('date_suppression', sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        'note_versions',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('note_id', sa.Integer(), sa.ForeignKey('notes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('utilisateur_id', sa.Integer(), sa.ForeignKey('utilisateurs.id', ondelete='CASCADE'), nullable=False),
        sa.Column('titre', sa.String(length=255), nullable=False),
        sa.Column('contenu', sa.Text(), nullable=True),
        sa.Column('visibilite', sa.String(length=50), server_default='prive', nullable=True),
        sa.Column('date_version', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
    )
    op.create_index(op.f('ix_note_versions_note_id'), 'note_versions', ['note_id'])


def downgrade() -> None:
    """Suppression de la corbeille et des versions."""
    op.drop_index(op.f('ix_note_versions_note_id'), table_name='note_versions')
    op.drop_table('note_versions')
    op.drop_column('notes', 'date_suppression')
    op.drop_column('notes', 'est_supprime')