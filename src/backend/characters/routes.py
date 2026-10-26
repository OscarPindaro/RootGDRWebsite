import mimetypes
import uuid
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Response, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.dependencies import get_current_user
from ..dependencies import get_db_session
from ..filesystem.base import FileSystem
from ..filesystem.dependencies import get_filesystem
from ..content.constants import ContentKind
from ..content.view_helpers import render_document
from ..content.references import Backlink
from ..schemas import AppBaseModel, ListResponse
from ..users.schemas import User
from .models import CharacterModel
from .schemas import (
    CharacterCreate,
    CharacterResponse,
    CharacterSummary,
    CharacterTracksResponse,
    CharacterTracksUpdate,
    CharacterUpdate,
)
from .service import (
    character_tracks_response,
    create_character,
    delete_character,
    get_character,
    get_character_tracks,
    list_characters,
    read_character_image,
    remove_character_image,
    update_character,
    update_character_tracks,
    upload_character_image,
)

router = APIRouter(prefix="/api/worlds/{world_id}/characters", tags=["characters"])


def _to_response(character: CharacterModel) -> CharacterResponse:
    return CharacterResponse.model_validate(character)


@router.post("/", response_model=CharacterResponse, status_code=status.HTTP_201_CREATED)
async def create_character_route(
    world_id: uuid.UUID,
    data: CharacterCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterResponse:
    """Create a character in an accessible world."""
    return _to_response(await create_character(db, world_id, data, user))


@router.get("/", response_model=ListResponse[CharacterSummary])
async def list_characters_route(
    world_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> ListResponse[CharacterSummary]:
    """List the characters of an accessible world."""
    characters = await list_characters(db, world_id, user)
    return ListResponse(data=[CharacterSummary.model_validate(c) for c in characters])


@router.put("/{character_id}/image", response_model=CharacterResponse)
async def upload_character_image_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    image: UploadFile = File(...),
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterResponse:
    """Replace a character image (owner or master)."""
    character = await upload_character_image(
        db, world_id, character_id, image, user, filesystem
    )
    return _to_response(character)


@router.delete("/{character_id}/image", response_model=CharacterResponse)
async def remove_character_image_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterResponse:
    """Drop the character's image, back to the emoji (owner or master)."""
    return _to_response(await remove_character_image(db, world_id, character_id, user))


@router.get("/{character_id}/image", response_class=Response)
async def get_character_image_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> Response:
    """Return a character image for a readable world."""
    image, content = await read_character_image(
        db, world_id, character_id, user, filesystem
    )
    media_type = mimetypes.guess_type(image.name)[0] or "application/octet-stream"
    return Response(
        content,
        media_type=media_type,
        headers={
            "Content-Disposition": f"inline; filename*=UTF-8''{quote(image.name, safe='')}",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/{character_id}", response_model=CharacterResponse)
async def get_character_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterResponse:
    """Return one character."""
    return _to_response(await get_character(db, world_id, character_id, user))


@router.patch("/{character_id}", response_model=CharacterResponse)
async def update_character_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    data: CharacterUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterResponse:
    """Update a character (owner or master)."""
    return _to_response(await update_character(db, world_id, character_id, data, user))


@router.get("/{character_id}/tracks", response_model=CharacterTracksResponse)
async def get_character_tracks_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterTracksResponse:
    """Return a character's play tracks."""
    return character_tracks_response(
        await get_character_tracks(db, world_id, character_id, user)
    )


@router.patch("/{character_id}/tracks", response_model=CharacterTracksResponse)
async def update_character_tracks_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    data: CharacterTracksUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterTracksResponse:
    """Replace a character's tracks (the sheet's owner or the master)."""
    return character_tracks_response(
        await update_character_tracks(db, world_id, character_id, data, user)
    )


@router.delete("/{character_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_character_route(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> None:
    """Delete a character (owner or master)."""
    await delete_character(db, world_id, character_id, user, filesystem)


class CharacterRender(AppBaseModel):
    """The rendered prose and the backlinks, one render behind the server's
    single Markdown renderer."""

    short_html: str
    body_html: str
    links: dict[str, list[Backlink]]


@router.get("/{character_id}/render", response_model=CharacterRender)
async def character_render(
    world_id: uuid.UUID,
    character_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db_session, scope="function"),
) -> CharacterRender:
    """The rendered short/body HTML and the backlinks for one character: the
    read view needs rendered prose, and the single renderer stays
    server-side."""
    character = await get_character(db, world_id, character_id, user)
    short_html, body_html, links = await render_document(
        db, world_id, ContentKind.CHARACTER, character
    )
    return CharacterRender(
        short_html=str(short_html),
        body_html=str(body_html),
        links={kind.value: list(items) for kind, items in links.items()},
    )
