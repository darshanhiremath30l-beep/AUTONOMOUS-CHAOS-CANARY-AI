"""add_detected_elements_table

Revision ID: d7f39b12a8c4
Revises: c4e21a90f3b1
Create Date: 2026-12-12 11:40:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'd7f39b12a8c4'
down_revision: Union[str, None] = 'c4e21a90f3b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'detected_elements',
        sa.Column('id', sa.String(length=64), primary_key=True),
        sa.Column('session_id', sa.String(length=64), sa.ForeignKey('browser_sessions.id', ondelete='CASCADE'), nullable=False),
        sa.Column('project_id', sa.String(length=64), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('page_url', sa.String(length=512), nullable=False),
        sa.Column('category', sa.String(length=32), nullable=False),
        sa.Column('tag_name', sa.String(length=32), nullable=False),
        sa.Column('element_type', sa.String(length=64), nullable=True),
        sa.Column('role', sa.String(length=64), nullable=True),
        sa.Column('label', sa.String(length=255), nullable=True),
        sa.Column('selector', sa.String(length=512), nullable=False),
        sa.Column('xpath', sa.String(length=512), nullable=True),
        sa.Column('is_visible', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('is_enabled', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('is_required', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('bounding_box', sa.JSON(), nullable=True),
        sa.Column('attributes', sa.JSON(), nullable=True),
        sa.Column('confidence_score', sa.Float(), nullable=False, server_default='1.0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_detected_elements_session_id', 'detected_elements', ['session_id'])
    op.create_index('ix_detected_elements_project_id', 'detected_elements', ['project_id'])
    op.create_index('ix_detected_elements_category', 'detected_elements', ['category'])


def downgrade() -> None:
    op.drop_index('ix_detected_elements_category', table_name='detected_elements')
    op.drop_index('ix_detected_elements_project_id', table_name='detected_elements')
    op.drop_index('ix_detected_elements_session_id', table_name='detected_elements')
    op.drop_table('detected_elements')
