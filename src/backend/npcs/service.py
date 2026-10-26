import uuid

from fastapi import UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..access import master_world, readable_world
from ..concurrency import require_expected_version
from ..files.models import FileModel
from ..filesystem.base import FileSystem
from ..images import ImageNotFoundError, read_image
from ..images.service import (
    owner_reference,
    purge_owner_revisions,
    set_current_image,
    upload_revision,
)
from ..content.constants import ContentKind
from ..content.policy import ContentLockedException, require_content_update
from ..content.references import refresh_references
from ..log import get_logger
from ..users.schemas import User
from .exceptions import NpcNotFoundException, NpcTrackBoundsException
from .models import NpcModel, NpcTracksModel
from .schemas import (
    NpcCreate,
    NpcTrack,
    NpcTrackCapacities,
    NpcTrackKey,
    NpcTracks,
    NpcTracksResponse,
    NpcTracksUpdate,
    NpcUpdate,
)

logger = get_logger(__name__)


async def _get(
    db: AsyncSession, world_id: uuid.UUID, npc_id: uuid.UUID
) -> NpcModel | None:
    return (
        await db.execute(
            select(NpcModel)
            .options(
                selectinload(NpcModel.created_by),
                selectinload(NpcModel.image),
            )
            .where(NpcModel.id == npc_id, NpcModel.world_id == world_id)
        )
    ).scalar_one_or_none()


async def create_npc(
    db: AsyncSession, world_id: uuid.UUID, data: NpcCreate, user: User
) -> NpcModel:
    await master_world(db, world_id, user)
    npc = NpcModel(
        world_id=world_id,
        created_by_id=user.id,
        name=data.name,
        title=data.title,
        short_description=data.short_description,
        body=data.body,
        tint=data.tint,
        animal=data.animal,
        is_draft=data.is_draft,
    )
    db.add(npc)
    await db.flush()
    db.add(NpcTracksModel(npc_id=npc.id))
    await db.flush()
    logger.info("NPC created", world_id=world_id, npc_id=npc.id)
    reloaded = await _get(db, world_id, npc.id)
    assert reloaded is not None
    await refresh_references(
        db,
        world_id,
        ContentKind.NPC,
        reloaded.id,
        reloaded.short_description,
        reloaded.body,
    )
    return reloaded


async def list_npcs(
    db: AsyncSession, world_id: uuid.UUID, user: User
) -> list[NpcModel]:
    await readable_world(db, world_id, user)
    stmt = (
        select(NpcModel)
        .options(
            selectinload(NpcModel.created_by),
            selectinload(NpcModel.image),
        )
        .where(
            NpcModel.world_id == world_id,
            or_(NpcModel.is_draft.is_(False), NpcModel.created_by_id == user.id),
        )
        .order_by(NpcModel.name.asc())
    )
    return list((await db.scalars(stmt)).all())


async def get_npc(
    db: AsyncSession, world_id: uuid.UUID, npc_id: uuid.UUID, user: User
) -> NpcModel:
    await readable_world(db, world_id, user)
    npc = await _get(db, world_id, npc_id)
    if npc is None or (npc.is_draft and npc.created_by_id != user.id):
        raise NpcNotFoundException(npc_id)
    return npc


async def update_npc(
    db: AsyncSession,
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    data: NpcUpdate,
    user: User,
) -> NpcModel:
    await master_world(db, world_id, user)
    npc = await _get(db, world_id, npc_id)
    if npc is None or (npc.is_draft and npc.created_by_id != user.id):
        raise NpcNotFoundException(npc_id)
    require_content_update(npc, data)
    if data.name is not None:
        npc.name = data.name
    if data.title is not None:
        npc.title = data.title
    if data.short_description is not None:
        npc.short_description = data.short_description
    if data.body is not None:
        npc.body = data.body
    if data.tint is not None:
        npc.tint = data.tint
    if data.animal is not None:
        npc.animal = data.animal
    if data.locked is not None:
        npc.locked = data.locked
    if data.is_draft is not None:
        npc.is_draft = data.is_draft
    await db.flush()
    await db.refresh(npc, ["updated_at"])
    await refresh_references(
        db, world_id, ContentKind.NPC, npc.id, npc.short_description, npc.body
    )
    return npc


async def delete_npc(
    db: AsyncSession,
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    user: User,
    filesystem: FileSystem,
) -> None:
    await master_world(db, world_id, user)
    npc = await _get(db, world_id, npc_id)
    if npc is None or (npc.is_draft and npc.created_by_id != user.id):
        raise NpcNotFoundException(npc_id)
    await purge_owner_revisions(db, filesystem, owner_reference(npc))
    await db.delete(npc)
    await db.flush()


async def upload_npc_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    upload: UploadFile,
    user: User,
    filesystem: FileSystem,
) -> NpcModel:
    await master_world(db, world_id, user)
    npc = await _get(db, world_id, npc_id)
    if npc is None or (npc.is_draft and npc.created_by_id != user.id):
        raise NpcNotFoundException(npc_id)
    await upload_revision(
        db,
        filesystem,
        upload,
        npc,
        user,
        location_prefix=f"worlds/{world_id}/npcs/{npc_id}",
    )
    await db.refresh(npc, ["updated_at"])
    return npc


async def remove_npc_image(
    db: AsyncSession, world_id: uuid.UUID, npc_id: uuid.UUID, user: User
) -> NpcModel:
    """Drop the current image, back to the emoji and tint; revisions stay."""
    await master_world(db, world_id, user)
    npc = await _get(db, world_id, npc_id)
    if npc is None or (npc.is_draft and npc.created_by_id != user.id):
        raise NpcNotFoundException(npc_id)
    set_current_image(npc, None)
    await db.flush()
    await db.refresh(npc, ["updated_at"])
    return npc


async def read_npc_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    user: User,
    filesystem: FileSystem,
) -> tuple[FileModel, bytes]:
    npc = await get_npc(db, world_id, npc_id, user)
    if npc.image is None:
        raise ImageNotFoundError("This NPC does not have an image")
    return npc.image, await read_image(filesystem, npc.image)


async def count_npcs(db: AsyncSession, world_id: uuid.UUID) -> int:
    return (
        await db.scalar(
            select(func.count())
            .select_from(NpcModel)
            .where(NpcModel.world_id == world_id, NpcModel.is_draft.is_(False))
        )
    ) or 0


def npc_tracks_response(row: NpcTracksModel) -> NpcTracksResponse:
    return NpcTracksResponse(
        version=row.version,
        npc_id=row.npc_id,
        tracks=NpcTracks(
            fatigue=NpcTrack(capacity=row.fatigue_capacity, marked=row.fatigue_marked),
            wounds=NpcTrack(capacity=row.wounds_capacity, marked=row.wounds_marked),
            wear=NpcTrack(capacity=row.wear_capacity, marked=row.wear_marked),
            morale=NpcTrack(capacity=row.morale_capacity, marked=row.morale_marked),
        ),
    )


async def _tracks_row(db: AsyncSession, npc_id: uuid.UUID) -> NpcTracksModel:
    row = await db.get(NpcTracksModel, npc_id)
    if row is not None:
        return row
    # The migration and create_npc keep a row for every NPC. This lazy path
    # covers rows created directly in tests or by an older import.
    row = NpcTracksModel(npc_id=npc_id)
    db.add(row)
    await db.flush()
    return row


async def get_npc_tracks(
    db: AsyncSession, world_id: uuid.UUID, npc_id: uuid.UUID, user: User
) -> NpcTracksModel:
    npc = await get_npc(db, world_id, npc_id, user)
    return await get_tracks_for_npc(db, npc)


async def get_tracks_for_npc(db: AsyncSession, npc: NpcModel) -> NpcTracksModel:
    """Load tracks for an NPC already checked for readability."""
    return await _tracks_row(db, npc.id)


async def _writable_tracks(
    db: AsyncSession, world_id: uuid.UUID, npc_id: uuid.UUID, user: User
) -> NpcTracksModel:
    await master_world(db, world_id, user)
    npc = await _get(db, world_id, npc_id)
    if npc is None or (npc.is_draft and npc.created_by_id != user.id):
        raise NpcNotFoundException(npc_id)
    if npc.locked:
        raise ContentLockedException()
    return await _tracks_row(db, npc.id)


async def update_npc_tracks(
    db: AsyncSession,
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    data: NpcTracksUpdate,
    user: User,
) -> NpcTracksModel:
    row = await _writable_tracks(db, world_id, npc_id, user)
    require_expected_version(row, data.expected_version)
    row.fatigue_capacity = data.tracks.fatigue.capacity
    row.fatigue_marked = data.tracks.fatigue.marked
    row.wounds_capacity = data.tracks.wounds.capacity
    row.wounds_marked = data.tracks.wounds.marked
    row.wear_capacity = data.tracks.wear.capacity
    row.wear_marked = data.tracks.wear.marked
    row.morale_capacity = data.tracks.morale.capacity
    row.morale_marked = data.tracks.morale.marked
    await db.flush()
    await db.refresh(row, ["updated_at"])
    return row


async def update_npc_track_mark(
    db: AsyncSession,
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    key: NpcTrackKey,
    marked: int,
    expected_version: int | None,
    user: User,
) -> NpcTracksModel:
    row = await _writable_tracks(db, world_id, npc_id, user)
    require_expected_version(row, expected_version)
    if key == "fatigue":
        capacity = row.fatigue_capacity
    elif key == "wounds":
        capacity = row.wounds_capacity
    elif key == "wear":
        capacity = row.wear_capacity
    else:
        capacity = row.morale_capacity
    if marked < 0 or marked > capacity:
        raise NpcTrackBoundsException("marked cannot exceed the track capacity")
    if key == "fatigue":
        row.fatigue_marked = marked
    elif key == "wounds":
        row.wounds_marked = marked
    elif key == "wear":
        row.wear_marked = marked
    else:
        row.morale_marked = marked
    await db.flush()
    await db.refresh(row, ["updated_at"])
    return row


async def update_npc_track_capacities(
    db: AsyncSession,
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    capacities: NpcTrackCapacities,
    expected_version: int | None,
    user: User,
) -> NpcTracksModel:
    row = await _writable_tracks(db, world_id, npc_id, user)
    require_expected_version(row, expected_version)
    if (
        capacities.fatigue < row.fatigue_marked
        or capacities.wounds < row.wounds_marked
        or capacities.wear < row.wear_marked
        or capacities.morale < row.morale_marked
    ):
        raise NpcTrackBoundsException("capacity cannot be below the marked count")
    row.fatigue_capacity = capacities.fatigue
    row.wounds_capacity = capacities.wounds
    row.wear_capacity = capacities.wear
    row.morale_capacity = capacities.morale
    await db.flush()
    await db.refresh(row, ["updated_at"])
    return row
