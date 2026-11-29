"""Record world creation requests and per-account archive visits."""

import sqlalchemy as sa
from alembic import op

revision = "6f4c92c43dd2"
down_revision = "c1a4d72f8e30"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("worlds", sa.Column("creation_request_id", sa.Uuid(), nullable=True))
    op.create_unique_constraint(
        "uq_world_creation_request", "worlds", ["created_by_id", "creation_request_id"]
    )
    op.create_table(
        "world_visits",
        sa.Column(
            "user_id",
            sa.Uuid(),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "world_id",
            sa.Uuid(),
            sa.ForeignKey("worlds.id", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column("opened_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_world_visits_world_id", "world_visits", ["world_id"])


def downgrade() -> None:
    op.drop_table("world_visits")
    op.drop_constraint("uq_world_creation_request", "worlds", type_="unique")
    op.drop_column("worlds", "creation_request_id")
