"""add_browser_sessions_table

Revision ID: c4e21a90f3b1
Revises: 8b7d92f143a1
Create Date: 2026-12-05 18:50:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'c4e21a90f3b1'
down_revision: Union[str, None] = '8b7d92f143a1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'browser_sessions',
        sa.Column('id', sa.String(length=64), primary_key=True),
        sa.Column('project_id', sa.String(length=64), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('environment_id', sa.String(length=64), sa.ForeignKey('environments.id', ondelete='SET NULL'), nullable=True),
        sa.Column('target_url', sa.String(length=512), nullable=False),
        sa.Column('final_url', sa.String(length=512), nullable=True),
        sa.Column('page_title', sa.String(length=255), nullable=True),
        sa.Column('browser_type', sa.String(length=32), nullable=False, server_default='chromium'),
        sa.Column('headless', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('status', sa.String(length=32), nullable=False, server_default='initializing'),
        sa.Column('viewport_width', sa.Integer(), nullable=False, server_default='1280'),
        sa.Column('viewport_height', sa.Integer(), nullable=False, server_default='720'),
        sa.Column('timeout_ms', sa.Integer(), nullable=False, server_default='30000'),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('stopped_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_browser_sessions_project_id', 'browser_sessions', ['project_id'])
    op.create_index('ix_browser_sessions_environment_id', 'browser_sessions', ['environment_id'])
    op.create_index('ix_browser_sessions_status', 'browser_sessions', ['status'])


def downgrade() -> None:
    op.drop_index('ix_browser_sessions_status', table_name='browser_sessions')
    op.drop_index('ix_browser_sessions_environment_id', table_name='browser_sessions')
    op.drop_index('ix_browser_sessions_project_id', table_name='browser_sessions')
    op.drop_table('browser_sessions')
