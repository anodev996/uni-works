"""Add positions table

Revision ID: 8c4e1a9d2b30
Revises: 5fa1b879c149
Create Date: 2026-12-18 23:20:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "8c4e1a9d2b30"
down_revision: Union[str, Sequence[str], None] = "5fa1b879c149"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "positions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
    )
    op.create_index(op.f("ix_positions_id"), "positions", ["id"], unique=False)

    op.execute("""
        INSERT INTO positions (name)
        SELECT DISTINCT TRIM(position_title)
        FROM users
        WHERE position_title IS NOT NULL AND TRIM(position_title) <> ''
        ON CONFLICT (name) DO NOTHING
        """)
    op.execute("""
        INSERT INTO positions (name)
        VALUES
            ('Менеджер продаж'),
            ('Старший менеджер продаж'),
            ('Мастер-приёмщик сервиса')
        ON CONFLICT (name) DO NOTHING
        """)


def downgrade() -> None:
    op.drop_index(op.f("ix_positions_id"), table_name="positions")
    op.drop_table("positions")
