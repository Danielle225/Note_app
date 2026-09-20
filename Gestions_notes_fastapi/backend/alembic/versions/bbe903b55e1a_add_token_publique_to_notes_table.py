"""Create initial schema

Revision ID: bbe903b55e1a
Revises:
Create Date: 2025-08-10 09:35:07.232364

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'bbe903b55e1a'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Création du schéma initial."""
    op.create_table(
        'utilisateurs',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('mot_de_passe', sa.String(length=255), nullable=False),
        sa.Column('est_actif', sa.Boolean(), server_default=sa.text('true'), nullable=True),
        sa.Column('date_creation', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('date_modification', sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint('email'),
    )

    op.create_table(
        'notes',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('titre', sa.String(length=255), nullable=False),
        sa.Column('contenu', sa.Text(), nullable=True),
        sa.Column('owner_id', sa.Integer(), sa.ForeignKey('utilisateurs.id', ondelete='CASCADE'), nullable=False),
        sa.Column('date_creation', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Column('date_modification', sa.DateTime(timezone=True), nullable=True),
        sa.Column('visibilite', sa.String(length=50), server_default='prive', nullable=True),
        sa.Column('token_publique', sa.String(length=255), nullable=True),
    )

    op.create_table(
        'partage_notes',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('note_id', sa.Integer(), sa.ForeignKey('notes.id', ondelete='CASCADE'), nullable=False),
        sa.Column('utilisateur_id', sa.Integer(), sa.ForeignKey('utilisateurs.id', ondelete='CASCADE'), nullable=False),
        sa.Column('partage_avec_utilisateur_id', sa.Integer(), sa.ForeignKey('utilisateurs.id', ondelete='CASCADE'), nullable=False),
        sa.Column('permission', sa.String(length=50), server_default='read', nullable=True),
        sa.Column('date_partage', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
    )

    op.create_table(
        'tags',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('nom', sa.String(length=100), nullable=False),
        sa.Column('date_creation', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=True),
        sa.Index('ix_tags_nom', 'nom'),
    )

    op.create_table(
        'note_tags',
        sa.Column('note_id', sa.Integer(), sa.ForeignKey('notes.id', ondelete='CASCADE'), nullable=True),
        sa.Column('tag_id', sa.Integer(), sa.ForeignKey('tags.id', ondelete='CASCADE'), nullable=True),
    )


def downgrade() -> None:
    """Suppression du schéma."""
    op.drop_table('note_tags')
    op.drop_table('tags')
    op.drop_table('partage_notes')
    op.drop_table('notes')
    op.drop_table('utilisateurs')