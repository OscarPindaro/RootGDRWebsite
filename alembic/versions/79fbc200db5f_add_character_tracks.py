"""add character tracks

Revision ID: 79fbc200db5f
Revises: bd96296de89d
Create Date: 2026-10-25 23:26:16.096090

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "79fbc200db5f"
down_revision = "bd96296de89d"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "character_tracks",
        sa.Column("character_id", sa.UUID(), nullable=False),
        sa.Column("wounds_capacity", sa.Integer(), server_default="4", nullable=False),
        sa.Column("wounds_marked", sa.Integer(), server_default="0", nullable=False),
        sa.Column("fatigue_capacity", sa.Integer(), server_default="4", nullable=False),
        sa.Column("fatigue_marked", sa.Integer(), server_default="0", nullable=False),
        sa.Column("wear_capacity", sa.Integer(), server_default="4", nullable=False),
        sa.Column("wear_marked", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.CheckConstraint(
            "wounds_capacity BETWEEN 0 AND 4 AND wounds_marked BETWEEN 0 AND wounds_capacity AND fatigue_capacity BETWEEN 0 AND 4 AND fatigue_marked BETWEEN 0 AND fatigue_capacity AND wear_capacity BETWEEN 0 AND 4 AND wear_marked BETWEEN 0 AND wear_capacity",
            name=op.f("ck_character_tracks_ck_character_tracks_counts"),
        ),
        sa.ForeignKeyConstraint(
            ["character_id"],
            ["characters.id"],
            name=op.f("fk_character_tracks_character_id_characters"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("character_id", name=op.f("pk_character_tracks")),
    )
    # Every character starts with the printed sheet: four boxes per track and no
    # marks. The row carries the tracks' own optimistic version.
    op.execute(
        "INSERT INTO character_tracks "
        "(character_id, wounds_capacity, fatigue_capacity, wear_capacity, version) "
        "SELECT id, 4, 4, 4, 1 FROM characters"
    )


def downgrade() -> None:
    op.drop_table("character_tracks")
