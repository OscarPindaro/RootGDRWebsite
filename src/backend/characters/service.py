import uuid

from fastapi import UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..access import is_admin, readable_world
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
from ..users.models import UserModel
from ..users.schemas import User
from ..worlds.models import WorldModel
from ..worlds.service import is_master
from .exceptions import CharacterAccessDeniedException, CharacterNotFoundException
from .models import CharacterModel, CharacterTracksModel
from .schemas import (
    CharacterCreate,
    CharacterTrack,
    CharacterTracks,
    CharacterTracksResponse,
    CharacterTracksUpdate,
    CharacterUpdate,
)

logger = get_logger(__name__)


def _draft_visible(user: User):
    """Drafts are visible only to their author."""
    return or_(CharacterModel.is_draft.is_(False), CharacterModel.owner_id == user.id)


async def _get(
    db: AsyncSession, world_id: uuid.UUID, character_id: uuid.UUID
) -> CharacterModel | None:
    return (
        await db.execute(
            select(CharacterModel)
            .options(
                selectinload(CharacterModel.owner),
                selectinload(CharacterModel.image),
            )
            .where(
                CharacterModel.id == character_id,
                CharacterModel.world_id == world_id,
            )
        )
    ).scalar_one_or_none()


async def _require_manage(
    db: AsyncSession, world: WorldModel, character: CharacterModel, user: User
) -> None:
    if character.owner_id == user.id or await is_master(db, world, user):
        return
    raise CharacterAccessDeniedException()


async def create_character(
    db: AsyncSession, world_id: uuid.UUID, data: CharacterCreate, user: User
) -> CharacterModel:
    world = await readable_world(db, world_id, user)
    owner_id = data.owner_id or user.id
    if owner_id != user.id and not await is_master(db, world, user):
        raise CharacterAccessDeniedException()
    character = CharacterModel(
        world_id=world_id,
        owner_id=owner_id,
        name=data.name,
        title=data.title,
        short_description=data.short_description,
        body=data.body,
        tint=data.tint,
        animal=data.animal,
        is_draft=data.is_draft,
    )
    db.add(character)
    await db.flush()
    db.add(CharacterTracksModel(character_id=character.id))
    logger.info(
        "Character created",
        world_id=world_id,
        character_id=character.id,
        owner_id=owner_id,
    )
    reloaded = await _get(db, world_id, character.id)
    assert reloaded is not None
    await refresh_references(
        db,
        world_id,
        ContentKind.CHARACTER,
        reloaded.id,
        reloaded.short_description,
        reloaded.body,
    )
    return reloaded


async def list_characters(
    db: AsyncSession,
    world_id: uuid.UUID,
    user: User,
    *,
    include_drafts: bool = True,
) -> list[CharacterModel]:
    await readable_world(db, world_id, user)
    stmt = (
        select(CharacterModel)
        .options(
            selectinload(CharacterModel.owner),
            selectinload(CharacterModel.image),
        )
        .where(CharacterModel.world_id == world_id)
        .order_by(CharacterModel.name.asc())
    )
    if include_drafts:
        stmt = stmt.where(_draft_visible(user))
    else:
        stmt = stmt.where(CharacterModel.is_draft.is_(False))
    return list((await db.scalars(stmt)).all())


async def get_character(
    db: AsyncSession, world_id: uuid.UUID, character_id: uuid.UUID, user: User
) -> CharacterModel:
    await readable_world(db, world_id, user)
    character = await _get(db, world_id, character_id)
    if character is None or (character.is_draft and character.owner_id != user.id):
        raise CharacterNotFoundException(character_id)
    return character


async def update_character(
    db: AsyncSession,
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    data: CharacterUpdate,
    user: User,
) -> CharacterModel:
    world = await readable_world(db, world_id, user)
    character = await _get(db, world_id, character_id)
    if character is None:
        raise CharacterNotFoundException(character_id)
    await _require_manage(db, world, character, user)
    require_content_update(character, data)
    if data.name is not None:
        character.name = data.name
    if data.title is not None:
        character.title = data.title
    if data.short_description is not None:
        character.short_description = data.short_description
    if data.body is not None:
        character.body = data.body
    if data.tint is not None:
        character.tint = data.tint
    if data.animal is not None:
        character.animal = data.animal
    if data.locked is not None:
        character.locked = data.locked
    if data.is_draft is not None:
        character.is_draft = data.is_draft
    await db.flush()
    await db.refresh(character, ["updated_at"])
    await refresh_references(
        db,
        world_id,
        ContentKind.CHARACTER,
        character.id,
        character.short_description,
        character.body,
    )
    return character


async def delete_character(
    db: AsyncSession,
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User,
    filesystem: FileSystem | None = None,
) -> None:
    world = await readable_world(db, world_id, user)
    character = await _get(db, world_id, character_id)
    if character is None:
        raise CharacterNotFoundException(character_id)
    await _require_manage(db, world, character, user)
    if filesystem is not None:
        await purge_owner_revisions(db, filesystem, owner_reference(character))
    await db.delete(character)
    await db.flush()


async def upload_character_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    upload: UploadFile,
    user: User,
    filesystem: FileSystem,
) -> CharacterModel:
    world = await readable_world(db, world_id, user)
    character = await _get(db, world_id, character_id)
    if character is None:
        raise CharacterNotFoundException(character_id)
    await _require_manage(db, world, character, user)
    await upload_revision(
        db,
        filesystem,
        upload,
        character,
        user,
        location_prefix=f"worlds/{world_id}/characters/{character_id}",
    )
    await db.refresh(character, ["updated_at"])
    return character


async def remove_character_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User,
) -> CharacterModel:
    """Drop the current image and go back to the emoji and tint.

    The revisions stay: the image is removed from the sheet, not from the
    archive, so it can be restored from the history.
    """
    world = await readable_world(db, world_id, user)
    character = await _get(db, world_id, character_id)
    if character is None:
        raise CharacterNotFoundException(character_id)
    await _require_manage(db, world, character, user)
    set_current_image(character, None)
    await db.flush()
    await db.refresh(character, ["updated_at"])
    return character


async def read_character_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User,
    filesystem: FileSystem,
) -> tuple[FileModel, bytes]:
    character = await get_character(db, world_id, character_id, user)
    if character.image is None:
        raise ImageNotFoundError("This character does not have an image")
    return character.image, await read_image(filesystem, character.image)


async def count_characters(db: AsyncSession, world_id: uuid.UUID) -> int:
    return (
        await db.scalar(
            select(func.count())
            .select_from(CharacterModel)
            .where(
                CharacterModel.world_id == world_id,
                CharacterModel.is_draft.is_(False),
            )
        )
    ) or 0


def character_tracks_response(row: CharacterTracksModel) -> CharacterTracksResponse:
    return CharacterTracksResponse(
        version=row.version,
        character_id=row.character_id,
        tracks=CharacterTracks(
            wounds=CharacterTrack(
                capacity=row.wounds_capacity, marked=row.wounds_marked
            ),
            fatigue=CharacterTrack(
                capacity=row.fatigue_capacity, marked=row.fatigue_marked
            ),
            wear=CharacterTrack(capacity=row.wear_capacity, marked=row.wear_marked),
        ),
    )


async def _tracks_row(
    db: AsyncSession, character_id: uuid.UUID
) -> CharacterTracksModel:
    row = await db.get(CharacterTracksModel, character_id)
    if row is not None:
        return row
    # The migration and create_character keep a row for every character. This
    # lazy path covers rows created directly in tests or by an older import.
    row = CharacterTracksModel(character_id=character_id)
    db.add(row)
    await db.flush()
    return row


async def get_character_tracks(
    db: AsyncSession, world_id: uuid.UUID, character_id: uuid.UUID, user: User
) -> CharacterTracksModel:
    character = await get_character(db, world_id, character_id, user)
    return await _tracks_row(db, character.id)


async def update_character_tracks(
    db: AsyncSession,
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    data: CharacterTracksUpdate,
    user: User,
) -> CharacterTracksModel:
    """Write the tracks. The sheet's owner writes them, the master always can;
    this mirrors the prose permissions of the character itself."""
    world = await readable_world(db, world_id, user)
    character = await _get(db, world_id, character_id)
    if character is None or (character.is_draft and character.owner_id != user.id):
        raise CharacterNotFoundException(character_id)
    await _require_manage(db, world, character, user)
    if character.locked:
        raise ContentLockedException()
    row = await _tracks_row(db, character.id)
    require_expected_version(row, data.expected_version)
    row.wounds_capacity = data.tracks.wounds.capacity
    row.wounds_marked = data.tracks.wounds.marked
    row.fatigue_capacity = data.tracks.fatigue.capacity
    row.fatigue_marked = data.tracks.fatigue.marked
    row.wear_capacity = data.tracks.wear.capacity
    row.wear_marked = data.tracks.wear.marked
    await db.flush()
    await db.refresh(row, ["updated_at"])
    return row
