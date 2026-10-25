import mimetypes
import uuid
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.dependencies import get_current_user
from ..dependencies import get_db_session
from ..filesystem.base import FileSystem
from ..filesystem.dependencies import get_filesystem
from ..navigation import PageLink, WorldContext
from ..navigation import PageLink, WorldContext, WorldContext as _WC
from ..schemas import PagedResponse
from ..users.schemas import User
from ..db.enums import WorldRole
from .models import WorldModel
from .overview import WorldOverviewResponse, build_overview
from .schemas import WorldCreate, WorldResponse, WorldUpdate
from .service import (
    create_world,
    delete_world,
    get_world,
    get_world_role,
    get_worlds,
    read_world_image,
    update_world,
    upload_world_image,
)
from ..access import readable_world
from ..content.markdown import render_markdown
from ..pages.service import rail_pages

router = APIRouter(prefix="/api/worlds", tags=["worlds"])


async def _to_response(
    db: AsyncSession, world: WorldModel, user: User
) -> WorldResponse:
    """One world payload: the model plus the requesting user's role, which the
    client-rendered interface needs on every payload (the HTML views had the
    summary mapping)."""
    response = WorldResponse.model_validate(world)
    response.viewer_role = await get_world_role(db, world, user)
    return response


@router.post("/", response_model=WorldResponse, status_code=status.HTTP_201_CREATED)
async def create_world_route(
    data: WorldCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> WorldResponse:
    """Create a private world owned by the current user."""
    return await _to_response(db, await create_world(db, data, user), user)


@router.get("/", response_model=PagedResponse[WorldResponse])
async def list_worlds(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    include_members: bool = Query(False),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> PagedResponse[WorldResponse]:
    """List the worlds accessible to the current user."""
    worlds, total = await get_worlds(db, user, page, page_size, include_members)
    return PagedResponse(
        data=[await _to_response(db, world, user) for world in worlds],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.put("/{world_id}/image", response_model=WorldResponse)
async def upload_world_image_route(
    world_id: uuid.UUID,
    image: UploadFile = File(...),
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> WorldResponse:
    """Replace a world image when the current user owns it or is an administrator."""
    return await _to_response(
        db, await upload_world_image(db, world_id, image, user, filesystem), user
    )


@router.get("/{world_id}/image", response_class=Response)
async def get_world_image_route(
    world_id: uuid.UUID,
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> Response:
    """Return an image for an accessible world."""
    image, content = await read_world_image(db, world_id, user, filesystem)
    media_type = mimetypes.guess_type(image.name)[0] or "application/octet-stream"
    return Response(
        content,
        media_type=media_type,
        headers={
            "Content-Disposition": f"inline; filename*=UTF-8''{quote(image.name, safe='')}",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/{world_id}/overview", response_model=WorldOverviewResponse)
async def world_overview_route(
    world_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> WorldOverviewResponse:
    """Everything the client-rendered world shell and overview render:
    the identity cell, the section counts for the rail, the rail pages and
    the overview blocks (diary, open story, current scene). The JSON twin of
    the HTML overview view. The viewer may be a reader: master-visibility of
    diary/scene entries stays the business of a later slice if the role
    demands it.
    """
    world = await readable_world(db, world_id, user, include_members=True)
    role = await get_world_role(db, world, user)
    label = "Master" if role == WorldRole.MASTER else "Giocatore"
    overview = await build_overview(db, world)
    pages = [
        PageLink(label=page.title, href=f"/worlds/{world.id}/pages/{page.slug}")
        for page in await rail_pages(db, world.id)
    ]
    return WorldOverviewResponse(
        context=WorldContext(id=str(world.id), name=world.name, role=label),
        overview=overview,
        pages=pages,
        description_html=render_markdown(world.description)
        if world.description
        else None,
    )


@router.get("/{world_id}", response_model=WorldResponse)
async def get_world_route(
    world_id: uuid.UUID,
    include_members: bool = Query(False),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> WorldResponse:
    """Return one accessible world."""
    return await _to_response(
        db, await get_world(db, world_id, user, include_members), user
    )


@router.patch("/{world_id}", response_model=WorldResponse)
async def update_world_route(
    world_id: uuid.UUID,
    data: WorldUpdate,
    include_members: bool = Query(False),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> WorldResponse:
    """Update a world when the current user owns it or is an administrator."""
    return await _to_response(
        db, await update_world(db, world_id, data, user, include_members), user
    )


@router.delete("/{world_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_world_route(
    world_id: uuid.UUID,
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> None:
    """Delete a world when the current user owns it or is an administrator."""
    await delete_world(db, world_id, user, filesystem)
