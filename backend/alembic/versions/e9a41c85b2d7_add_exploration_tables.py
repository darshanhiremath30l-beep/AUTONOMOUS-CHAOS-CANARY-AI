"""add_exploration_tables

Revision ID: e9a41c85b2d7
Revises: d7f39b12a8c4
Create Date: 2026-12-12 11:50:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'e9a41c85b2d7'
down_revision: Union[str, None] = 'd7f39b12a8c4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'exploration_runs',
        sa.Column('id', sa.String(length=64), primary_key=True),
        sa.Column('session_id', sa.String(length=64), sa.ForeignKey('browser_sessions.id', ondelete='CASCADE'), nullable=False),
        sa.Column('project_id', sa.String(length=64), sa.ForeignKey('projects.id', ondelete='CASCADE'), nullable=False),
        sa.Column('start_url', sa.String(length=512), nullable=False),
        sa.Column('status', sa.String(length=32), nullable=False, server_default='running'),
        sa.Column('max_pages', sa.Integer(), nullable=False, server_default='5'),
        sa.Column('max_depth', sa.Integer(), nullable=False, server_default='2'),
        sa.Column('max_interactions_per_page', sa.Integer(), nullable=False, server_default='6'),
        sa.Column('safe_mode', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('pages_visited', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('elements_discovered', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('interactions_executed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('interactions_skipped', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('errors_detected', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('visited_urls', sa.JSON(), nullable=True),
        sa.Column('summary', sa.JSON(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_exploration_runs_session_id', 'exploration_runs', ['session_id'])
    op.create_index('ix_exploration_runs_project_id', 'exploration_runs', ['project_id'])
    op.create_index('ix_exploration_runs_status', 'exploration_runs', ['status'])

    op.create_table(
        'exploration_steps',
        sa.Column('id', sa.String(length=64), primary_key=True),
        sa.Column('run_id', sa.String(length=64), sa.ForeignKey('exploration_runs.id', ondelete='CASCADE'), nullable=False),
        sa.Column('step_order', sa.Integer(), nullable=False),
        sa.Column('depth', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('action_type', sa.String(length=32), nullable=False),
        sa.Column('page_url', sa.String(length=512), nullable=False),
        sa.Column('target_selector', sa.String(length=512), nullable=True),
        sa.Column('target_label', sa.String(length=255), nullable=True),
        sa.Column('outcome', sa.String(length=32), nullable=False),
        sa.Column('http_status', sa.Integer(), nullable=True),
        sa.Column('resulting_url', sa.String(length=512), nullable=True),
        sa.Column('page_title', sa.String(length=255), nullable=True),
        sa.Column('duration_ms', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('details', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index('ix_exploration_steps_run_id', 'exploration_steps', ['run_id'])


def downgrade() -> None:
    op.drop_index('ix_exploration_steps_run_id', table_name='exploration_steps')
    op.drop_table('exploration_steps')
    op.drop_index('ix_exploration_runs_status', table_name='exploration_runs')
    op.drop_index('ix_exploration_runs_project_id', table_name='exploration_runs')
    op.drop_index('ix_exploration_runs_session_id', table_name='exploration_runs')
    op.drop_table('exploration_runs')
