import uuid

from fastapi import UploadFile
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..access import master_world, readable_world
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
from ..content.policy import require_content_update
from ..content.references import refresh_references
from ..log import get_logger
from ..users.schemas import User
from .exceptions import PlaceNotFoundException
from .models import PlaceModel
from .schemas import PlaceCreate, PlaceUpdate

logger = get_logger(__name__)


async def _get(
    db: AsyncSession, world_id: uuid.UUID, place_id: uuid.UUID
) -> PlaceModel | None:
    return (
        await db.execute(
            select(PlaceModel)
            .options(
                selectinload(PlaceModel.created_by),
                selectinload(PlaceModel.image),
            )
            .where(PlaceModel.id == place_id, PlaceModel.world_id == world_id)
        )
    ).scalar_one_or_none()


async def create_place(
    db: AsyncSession, world_id: uuid.UUID, data: PlaceCreate, user: User
) -> PlaceModel:
    await master_world(db, world_id, user)
    place = PlaceModel(
        world_id=world_id,
        created_by_id=user.id,
        name=data.name,
        short_description=data.short_description,
        body=data.body,
        tint=data.tint,
        shape=data.shape,
        is_draft=data.is_draft,
    )
    db.add(place)
    await db.flush()
    logger.info("Place created", world_id=world_id, place_id=place.id)
    reloaded = await _get(db, world_id, place.id)
    assert reloaded is not None
    await refresh_references(
        db,
        world_id,
        ContentKind.PLACE,
        reloaded.id,
        reloaded.short_description,
        reloaded.body,
    )
    return reloaded


async def list_places(
    db: AsyncSession, world_id: uuid.UUID, user: User
) -> list[PlaceModel]:
    await readable_world(db, world_id, user)
    stmt = (
        select(PlaceModel)
        .options(
            selectinload(PlaceModel.created_by),
            selectinload(PlaceModel.image),
        )
        .where(
            PlaceModel.world_id == world_id,
            or_(PlaceModel.is_draft.is_(False), PlaceModel.created_by_id == user.id),
        )
        .order_by(PlaceModel.name.asc())
    )
    return list((await db.scalars(stmt)).all())


async def get_place(
    db: AsyncSession, world_id: uuid.UUID, place_id: uuid.UUID, user: User
) -> PlaceModel:
    await readable_world(db, world_id, user)
    place = await _get(db, world_id, place_id)
    if place is None or (place.is_draft and place.created_by_id != user.id):
        raise PlaceNotFoundException(place_id)
    return place


async def update_place(
    db: AsyncSession,
    world_id: uuid.UUID,
    place_id: uuid.UUID,
    data: PlaceUpdate,
    user: User,
) -> PlaceModel:
    await master_world(db, world_id, user)
    place = await _get(db, world_id, place_id)
    if place is None or (place.is_draft and place.created_by_id != user.id):
        raise PlaceNotFoundException(place_id)
    require_content_update(place, data)
    if data.name is not None:
        place.name = data.name
    if data.short_description is not None:
        place.short_description = data.short_description
    if data.body is not None:
        place.body = data.body
    if data.tint is not None:
        place.tint = data.tint
    if data.shape is not None:
        place.shape = data.shape
    if data.locked is not None:
        place.locked = data.locked
    if data.is_draft is not None:
        place.is_draft = data.is_draft
    await db.flush()
    await db.refresh(place, ["updated_at"])
    await refresh_references(
        db, world_id, ContentKind.PLACE, place.id, place.short_description, place.body
    )
    return place


async def delete_place(
    db: AsyncSession,
    world_id: uuid.UUID,
    place_id: uuid.UUID,
    user: User,
    filesystem: FileSystem,
) -> None:
    await master_world(db, world_id, user)
    place = await _get(db, world_id, place_id)
    if place is None or (place.is_draft and place.created_by_id != user.id):
        raise PlaceNotFoundException(place_id)
    await purge_owner_revisions(db, filesystem, owner_reference(place))
    await db.delete(place)
    await db.flush()


async def upload_place_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    place_id: uuid.UUID,
    upload: UploadFile,
    user: User,
    filesystem: FileSystem,
) -> PlaceModel:
    await master_world(db, world_id, user)
    place = await _get(db, world_id, place_id)
    if place is None or (place.is_draft and place.created_by_id != user.id):
        raise PlaceNotFoundException(place_id)
    await upload_revision(
        db,
        filesystem,
        upload,
        place,
        user,
        location_prefix=f"worlds/{world_id}/places/{place_id}",
    )
    await db.refresh(place, ["updated_at"])
    return place


async def remove_place_image(
    db: AsyncSession, world_id: uuid.UUID, place_id: uuid.UUID, user: User
) -> PlaceModel:
    """Drop the current image, back to the shape and tint; revisions stay."""
    await master_world(db, world_id, user)
    place = await _get(db, world_id, place_id)
    if place is None or (place.is_draft and place.created_by_id != user.id):
        raise PlaceNotFoundException(place_id)
    set_current_image(place, None)
    await db.flush()
    await db.refresh(place, ["updated_at"])
    return place


async def read_place_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    place_id: uuid.UUID,
    user: User,
    filesystem: FileSystem,
) -> tuple[FileModel, bytes]:
    place = await get_place(db, world_id, place_id, user)
    if place.image is None:
        raise ImageNotFoundError("This place does not have an image")
    return place.image, await read_image(filesystem, place.image)


async def count_places(db: AsyncSession, world_id: uuid.UUID) -> int:
    return (
        await db.scalar(
            select(func.count())
            .select_from(PlaceModel)
            .where(PlaceModel.world_id == world_id, PlaceModel.is_draft.is_(False))
        )
    ) or 0


async def set_current_place(
    db: AsyncSession, world_id: uuid.UUID, place_id: uuid.UUID | None, user: User
) -> None:
    """Mark the clearing the party is currently in (master only)."""
    world = await master_world(db, world_id, user)
    if place_id is not None:
        place = await _get(db, world_id, place_id)
        if place is None:
            raise PlaceNotFoundException(place_id)
    world.current_place_id = place_id
    await db.flush()
