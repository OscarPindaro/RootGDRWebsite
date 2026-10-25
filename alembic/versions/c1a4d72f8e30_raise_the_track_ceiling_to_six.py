"""raise the track ceiling to six

Revision ID: c1a4d72f8e30
Revises: 79fbc200db5f
Create Date: 2026-10-26 00:05:00.000000

The manual prints four boxes and a track may carry at most six. The two check
constraints are renamed by the metadata naming convention, so they are dropped
and created by their stored names with plain DDL.
"""

from alembic import op

# revision identifiers, used by Alembic.
revision = "c1a4d72f8e30"
down_revision = "79fbc200db5f"
branch_labels = None
depends_on = None

CHARACTER_CONSTRAINT = "ck_character_tracks_ck_character_tracks_counts"
NPC_CONSTRAINT = "ck_npc_tracks_ck_npc_tracks_counts"

CHARACTER_CHECK = (
    "wounds_capacity BETWEEN 0 AND {cap} AND wounds_marked BETWEEN 0 AND wounds_capacity AND "
    "fatigue_capacity BETWEEN 0 AND {cap} AND fatigue_marked BETWEEN 0 AND fatigue_capacity AND "
    "wear_capacity BETWEEN 0 AND {cap} AND wear_marked BETWEEN 0 AND wear_capacity"
)
NPC_CHECK = (
    "fatigue_capacity BETWEEN 0 AND {cap} AND fatigue_marked BETWEEN 0 AND fatigue_capacity AND "
    "wounds_capacity BETWEEN 0 AND {cap} AND wounds_marked BETWEEN 0 AND wounds_capacity AND "
    "wear_capacity BETWEEN 0 AND {cap} AND wear_marked BETWEEN 0 AND wear_capacity AND "
    "morale_capacity BETWEEN 0 AND {cap} AND morale_marked BETWEEN 0 AND morale_capacity"
)


def _replace(table: str, name: str, definition: str, capacity: int) -> None:
    op.execute(f'ALTER TABLE {table} DROP CONSTRAINT "{name}"')
    op.execute(
        f'ALTER TABLE {table} ADD CONSTRAINT "{name}" CHECK ({definition.format(cap=capacity)})'
    )


def upgrade() -> None:
    _replace("character_tracks", CHARACTER_CONSTRAINT, CHARACTER_CHECK, 6)
    _replace("npc_tracks", NPC_CONSTRAINT, NPC_CHECK, 6)


def downgrade() -> None:
    _replace("character_tracks", CHARACTER_CONSTRAINT, CHARACTER_CHECK, 4)
    _replace("npc_tracks", NPC_CONSTRAINT, NPC_CHECK, 4)
