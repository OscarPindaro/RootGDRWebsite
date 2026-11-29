import uuid

from fastapi import UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from ..concurrency import require_expected_version
from ..db.enums import UserRole, WorldRole
from ..files.models import FileModel
from ..filesystem.base import FileSystem
from ..images import ImageNotFoundError, read_image
from ..images.service import purge_world_revisions, upload_revision
from ..log import get_logger
from ..users.schemas import User
from .exceptions import (
    SharedUserNotFoundException,
    WorldAccessDeniedException,
    WorldCreationDenied,
    WorldNameConflict,
    WorldNotFoundException,
)
from .models import WorldModel
from .repository import WorldRepository
from .schemas import WorldCreate, WorldMemberInput, WorldUpdate

logger = get_logger(__name__)


def _is_admin(user: User) -> bool:
    return user.role == UserRole.ADMIN


def _ensure_owner(world: WorldModel, user: User) -> None:
    if not _is_admin(user) and world.created_by_id != user.id:
        raise WorldAccessDeniedException(world.id)


async def can_create_world(db: AsyncSession, user: User) -> bool:
    return _is_admin(user) or await WorldRepository(db).can_create(user.id)


async def create_world(
    db: AsyncSession,
    data: WorldCreate,
    user: User,
    *,
    request_id: uuid.UUID | None = None,
) -> WorldModel:
    repository = WorldRepository(db)
    await repository.lock_creation(user.id)
    if request_id is not None:
        existing = await repository.by_creation_request(user.id, request_id)
        if existing is not None:
            return existing
    if not await can_create_world(db, user):
        raise WorldCreationDenied()
    if await repository.has_archive_name(user.id, data.name, _is_admin(user)):
        raise WorldNameConflict()
    try:
        world = await repository.create(data, user.id, request_id)
    except ValueError as exc:
        raise SharedUserNotFoundException() from exc
    logger.info("World created", world_id=world.id, created_by_id=user.id)
    return world


async def create_world_with_cover(
    db: AsyncSession,
    data: WorldCreate,
    user: User,
    request_id: uuid.UUID,
    image: UploadFile | None,
    filesystem: FileSystem,
) -> WorldModel:
    world = await create_world(db, data, user, request_id=request_id)
    if image is not None and world.image_file_id is None:
        await upload_revision(
            db, filesystem, image, world, user, location_prefix=f"worlds/{world.id}"
        )
        await db.refresh(world, ["updated_at", "version"])
    return world


async def get_world(
    db: AsyncSession,
    world_id: uuid.UUID,
    user: User,
    include_members: bool = False,
    include_image: bool = False,
) -> WorldModel:
    world = await WorldRepository(db).get(
        world_id, user.id, _is_admin(user), include_members, include_image
    )
    if world is None:
        raise WorldNotFoundException(world_id)
    return world


async def get_worlds(
    db: AsyncSession,
    user: User,
    page: int = 1,
    page_size: int = 20,
    include_members: bool = False,
    search: str = "",
    order_by_use: bool = False,
) -> tuple[list[WorldModel], int]:
    return await WorldRepository(db).get_page(
        user.id, _is_admin(user), page, page_size, include_members, search, order_by_use
    )


async def get_world_role(db: AsyncSession, world: WorldModel, user: User) -> WorldRole:
    """Return the user's effective role in a world they can access."""
    if _is_admin(user) or world.created_by_id == user.id:
        return WorldRole.MASTER
    membership = await WorldRepository(db).get_membership(world.id, user.id)
    return membership.role if membership else WorldRole.PLAYER


async def is_master(db: AsyncSession, world: WorldModel, user: User) -> bool:
    return await get_world_role(db, world, user) == WorldRole.MASTER


def role_for_world(world: WorldModel, user: User) -> WorldRole:
    """Effective role using the world's already-loaded memberships.

    Use this when a list of worlds was fetched with ``include_members`` so the
    role can be resolved without one query per world.
    """
    if _is_admin(user) or world.created_by_id == user.id:
        return WorldRole.MASTER
    for membership in world.memberships:
        if membership.user_id == user.id:
            return membership.role
    return WorldRole.PLAYER


def members_to_inputs(world: WorldModel) -> list[WorldMemberInput]:
    """Current memberships as update inputs, for add/remove round-trips."""
    return [
        WorldMemberInput(user_id=membership.user_id, role=membership.role)
        for membership in world.memberships
    ]


async def set_members(
    db: AsyncSession,
    world_id: uuid.UUID,
    entries: list[WorldMemberInput],
    user: User,
) -> WorldModel:
    """Replace the membership list (owner-only)."""
    world = await get_world(db, world_id, user, include_members=True)
    _ensure_owner(world, user)
    try:
        return await WorldRepository(db).update(
            world, WorldUpdate(members=entries, expected_version=world.version)
        )
    except ValueError as exc:
        raise SharedUserNotFoundException() from exc


async def update_world(
    db: AsyncSession,
    world_id: uuid.UUID,
    data: WorldUpdate,
    user: User,
    include_members: bool = False,
) -> WorldModel:
    world = await get_world(db, world_id, user, include_members)
    _ensure_owner(world, user)
    require_expected_version(world, data.expected_version)
    try:
        updated = await WorldRepository(db).update(world, data)
    except ValueError as exc:
        raise SharedUserNotFoundException() from exc
    logger.info("World updated", world_id=world_id, updated_by_id=user.id)
    return updated


async def upload_world_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    upload: UploadFile,
    user: User,
    filesystem: FileSystem,
) -> WorldModel:
    try:
        world = await get_world(db, world_id, user, include_image=True)
        _ensure_owner(world, user)
    except Exception:
        await upload.close()
        raise
    await upload_revision(
        db,
        filesystem,
        upload,
        world,
        user,
        location_prefix=f"worlds/{world.id}",
    )
    await db.refresh(world, ["updated_at"])
    logger.info("World image uploaded", world_id=world_id, uploaded_by_id=user.id)
    return world


async def read_world_image(
    db: AsyncSession,
    world_id: uuid.UUID,
    user: User,
    filesystem: FileSystem,
) -> tuple[FileModel, bytes]:
    world = await get_world(db, world_id, user, include_image=True)
    if world.image is None:
        raise ImageNotFoundError("This world does not have an image")
    return world.image, await read_image(filesystem, world.image)


async def delete_world(
    db: AsyncSession, world_id: uuid.UUID, user: User, filesystem: FileSystem
) -> None:
    world = await get_world(db, world_id, user)
    _ensure_owner(world, user)
    await purge_world_revisions(db, filesystem, world_id)
    await WorldRepository(db).delete(world)
    logger.info("World deleted", world_id=world_id, deleted_by_id=user.id)
