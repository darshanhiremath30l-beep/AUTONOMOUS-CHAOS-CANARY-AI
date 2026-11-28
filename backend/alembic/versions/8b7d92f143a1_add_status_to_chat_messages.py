"""add_status_to_chat_messages

Revision ID: 8b7d92f143a1
Revises: f16534741b24
Create Date: 2026-11-28 16:40:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '8b7d92f143a1'
down_revision: Union[str, None] = 'f16534741b24'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add status column to chat_messages with default 'completed'
    op.add_column(
        'chat_messages',
        sa.Column('status', sa.String(length=32), nullable=False, server_default='completed')
    )


def downgrade() -> None:
    op.drop_column('chat_messages', 'status')
