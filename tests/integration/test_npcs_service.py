import uuid

import pytest
from sqlalchemy.ext.asyncio import AsyncSession

from src.backend.db.enums import UserRole, WorldRole
from src.backend.npcs.exceptions import NpcNotFoundException, NpcTrackBoundsException
from src.backend.npcs.schemas import (
    NpcCreate,
    NpcTrack,
    NpcTrackCapacities,
    NpcTracks,
    NpcTracksUpdate,
    NpcUpdate,
)
from src.backend.npcs.service import (
    create_npc,
    get_npc,
    get_npc_tracks,
    list_npcs,
    update_npc,
    update_npc_track_capacities,
    update_npc_track_mark,
    update_npc_tracks,
)
from src.backend.concurrency import VersionConflictException
from src.backend.content.policy import ContentLockedException
from src.backend.users.models import UserModel
from src.backend.users.schemas import User
from src.backend.worlds.exceptions import WorldAccessDeniedException
from src.backend.worlds.schemas import WorldCreate, WorldMemberInput
from src.backend.worlds.service import create_world

pytestmark = pytest.mark.integration


async def _user(db: AsyncSession, name: str, role: UserRole = UserRole.MEMBER) -> User:
    model = UserModel(name=name, email=f"{name}-{uuid.uuid4()}@example.com", role=role)
    db.add(model)
    await db.flush()
    return User.model_validate(model)


async def test_only_masters_write_npcs_but_players_read_them(
    db_session: AsyncSession,
) -> None:
    master = await _user(db_session, "master")
    player = await _user(db_session, "player")
    world = await create_world(
        db_session,
        WorldCreate(
            name="Boscochiaro",
            description="A divided wood.",
            members=[WorldMemberInput(user_id=player.id, role=WorldRole.PLAYER)],
        ),
        master,
    )

    with pytest.raises(WorldAccessDeniedException):
        await create_npc(db_session, world.id, NpcCreate(name="La Marchesa"), player)

    npc = await create_npc(db_session, world.id, NpcCreate(name="La Marchesa"), master)
    assert [n.name for n in await list_npcs(db_session, world.id, player)] == [
        "La Marchesa"
    ]

    with pytest.raises(WorldAccessDeniedException):
        await update_npc(db_session, world.id, npc.id, NpcUpdate(name="X"), player)

    updated = await update_npc(
        db_session, world.id, npc.id, NpcUpdate(title="Comandante"), master
    )
    assert updated.title == "Comandante"


async def test_npc_is_scoped_to_its_world(db_session: AsyncSession) -> None:
    master = await _user(db_session, "master")
    world = await create_world(
        db_session, WorldCreate(name="A", description="x"), master
    )
    other = await create_world(
        db_session, WorldCreate(name="B", description="x"), master
    )
    npc = await create_npc(db_session, world.id, NpcCreate(name="La Marchesa"), master)

    with pytest.raises(NpcNotFoundException):
        await get_npc(db_session, other.id, npc.id, master)


async def test_npc_tracks_start_empty_and_persist_marks(
    db_session: AsyncSession,
) -> None:
    master = await _user(db_session, "master")
    player = await _user(db_session, "player")
    world = await create_world(
        db_session,
        WorldCreate(
            name="Boscochiaro",
            description="x",
            members=[WorldMemberInput(user_id=player.id, role=WorldRole.PLAYER)],
        ),
        master,
    )
    npc = await create_npc(db_session, world.id, NpcCreate(name="Alpine"), master)

    tracks = await get_npc_tracks(db_session, world.id, npc.id, player)
    assert (tracks.fatigue_capacity, tracks.fatigue_marked) == (0, 0)
    assert (tracks.morale_capacity, tracks.morale_marked) == (0, 0)

    configured = await update_npc_track_capacities(
        db_session,
        world.id,
        npc.id,
        NpcTrackCapacities(fatigue=4, wounds=2, wear=3, morale=4),
        tracks.version,
        master,
    )
    configured_version = configured.version
    marked = await update_npc_track_mark(
        db_session,
        world.id,
        npc.id,
        "fatigue",
        2,
        configured_version,
        master,
    )

    assert marked.fatigue_marked == 2
    assert marked.version == configured_version + 1
    reread = await get_npc_tracks(db_session, world.id, npc.id, player)
    assert reread.fatigue_capacity == 4
    assert reread.fatigue_marked == 2


async def test_npc_tracks_reject_invalid_writes_and_stale_versions(
    db_session: AsyncSession,
) -> None:
    master = await _user(db_session, "master")
    player = await _user(db_session, "player")
    world = await create_world(
        db_session,
        WorldCreate(
            name="Boscochiaro",
            description="x",
            members=[WorldMemberInput(user_id=player.id, role=WorldRole.PLAYER)],
        ),
        master,
    )
    npc = await create_npc(db_session, world.id, NpcCreate(name="Alpine"), master)
    row = await get_npc_tracks(db_session, world.id, npc.id, master)
    original_version = row.version

    data = NpcTracksUpdate(
        expected_version=original_version,
        tracks=NpcTracks(
            fatigue=NpcTrack(capacity=4, marked=2),
            wounds=NpcTrack(capacity=2, marked=0),
            wear=NpcTrack(capacity=0, marked=0),
            morale=NpcTrack(capacity=3, marked=1),
        ),
    )
    updated = await update_npc_tracks(db_session, world.id, npc.id, data, master)
    updated_version = updated.version
    assert updated.fatigue_marked == 2

    with pytest.raises(VersionConflictException):
        await update_npc_tracks(
            db_session,
            world.id,
            npc.id,
            NpcTracksUpdate(expected_version=original_version, tracks=data.tracks),
            master,
        )

    with pytest.raises(NpcTrackBoundsException):
        await update_npc_track_mark(
            db_session, world.id, npc.id, "fatigue", 5, updated_version, master
        )

    with pytest.raises(NpcTrackBoundsException):
        await update_npc_track_capacities(
            db_session,
            world.id,
            npc.id,
            NpcTrackCapacities(fatigue=1, wounds=2, wear=0, morale=3),
            updated_version,
            master,
        )

    with pytest.raises(WorldAccessDeniedException):
        await update_npc_track_mark(
            db_session, world.id, npc.id, "wounds", 0, updated_version, player
        )

    await update_npc(db_session, world.id, npc.id, NpcUpdate(locked=True), master)
    with pytest.raises(ContentLockedException):
        await update_npc_track_mark(
            db_session, world.id, npc.id, "wounds", 0, updated_version, master
        )
