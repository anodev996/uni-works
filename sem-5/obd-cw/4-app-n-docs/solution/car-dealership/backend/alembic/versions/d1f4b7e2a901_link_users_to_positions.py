"""Link users to positions

Revision ID: d1f4b7e2a901
Revises: 8c4e1a9d2b30
Create Date: 2026-12-19 02:30:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "d1f4b7e2a901"
down_revision: Union[str, Sequence[str], None] = "8c4e1a9d2b30"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        INSERT INTO positions (name)
        SELECT DISTINCT TRIM(position_title)
        FROM users
        WHERE position_title IS NOT NULL AND TRIM(position_title) <> ''
        ON CONFLICT (name) DO NOTHING
        """)

    op.add_column("users", sa.Column("position_id", sa.Integer(), nullable=True))
    op.create_index(
        op.f("ix_users_position_id"), "users", ["position_id"], unique=False
    )
    op.create_foreign_key(
        "fk_users_position_id_positions",
        "users",
        "positions",
        ["position_id"],
        ["id"],
        ondelete="SET NULL",
    )

    op.execute("""
        UPDATE users u
        SET position_id = p.id
        FROM positions p
        WHERE u.position_title IS NOT NULL
          AND LOWER(TRIM(u.position_title)) = LOWER(p.name)
        """)

    op.drop_column("users", "position_title")


def downgrade() -> None:
    op.add_column(
        "users", sa.Column("position_title", sa.String(length=100), nullable=True)
    )
    op.execute("""
        UPDATE users u
        SET position_title = p.name
        FROM positions p
        WHERE u.position_id = p.id
        """)
    op.drop_constraint("fk_users_position_id_positions", "users", type_="foreignkey")
    op.drop_index(op.f("ix_users_position_id"), table_name="users")
    op.drop_column("users", "position_id")
