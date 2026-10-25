import uuid

from fastapi import APIRouter, Depends, File, Response, UploadFile
from fastapi.responses import HTMLResponse, RedirectResponse
from jinjax.catalog import Catalog
from sqlalchemy.ext.asyncio import AsyncSession

from ..access import master_world
from ..auth.dependencies import get_current_user
from ..concurrency import VersionConflictException
from ..content.constants import ContentKind
from ..content.policy import ContentLockedException, require_draft
from ..content.view_helpers import (
    render_document,
    animal_options,
    split_published_drafts,
    tint_options,
    world_page,
)
from ..correlation import set_world_id
from ..dependencies import get_catalog_dep, get_db_session
from ..filesystem.base import FileSystem
from ..filesystem.dependencies import get_filesystem
from ..navigation import CardItem, Crumb, Option
from ..users.schemas import User
from ..worlds.service import is_master
from ..worlds.views import _htmx_redirect
from .constants import NPC_TRACK_CAPACITY
from .exceptions import NpcTrackBoundsException
from .schemas import (
    NpcCreate,
    NpcTrackCapacities,
    NpcTrackCapacitiesRequest,
    NpcTrackMarkRequest,
    NpcUpdate,
)
from .service import (
    create_npc,
    delete_npc,
    get_npc,
    get_tracks_for_npc,
    list_npcs,
    npc_tracks_response,
    update_npc,
    update_npc_track_capacities,
    update_npc_track_mark,
    upload_npc_image,
)

router = APIRouter(tags=["npc-views"])


def _crumbs(world, *extra: Crumb) -> list[Crumb]:
    return [
        Crumb(label="Mondi", href="/worlds"),
        Crumb(label=world.name, href=f"/worlds/{world.id}"),
        Crumb(label="NPC", href=f"/worlds/{world.id}/npcs"),
        *extra,
    ]


def _capacity_options() -> list[Option]:
    return [
        Option(value=str(value), label="Non usato" if value == 0 else str(value))
        for value in range(NPC_TRACK_CAPACITY + 1)
    ]


def _tracks_urls(world_id: uuid.UUID, npc_id: uuid.UUID) -> tuple[str, str]:
    base = f"/worlds/{world_id}/npcs/{npc_id}/tracks"
    return f"{base}/mark", f"{base}/capacity"


def _render_tracks(
    catalog: Catalog,
    world_id: uuid.UUID,
    npc,
    row,
    *,
    error: str | None = None,
) -> HTMLResponse:
    mark_url, capacity_url = _tracks_urls(world_id, npc.id)
    return HTMLResponse(
        catalog.render(
            "editorial.Tracks",
            subject=npc.name,
            tracks=npc_tracks_response(row).tracks,
            version=row.version,
            dom_id="npc-tracks",
            mark_url=mark_url,
            capacity_url=capacity_url,
            capacity_options=_capacity_options(),
            can_manage=True,
            locked=npc.locked,
            error=error,
        )
    )


def _card(npc, world_id: uuid.UUID) -> CardItem:
    return CardItem(
        name=npc.name,
        href=f"/worlds/{world_id}/npcs/{npc.id}",
        tint=npc.tint,
        title=npc.title,
        animal=npc.animal,
        image_url=npc.image_url,
        owner_label="NPC del Master",
    )


@router.get("/worlds/{world_id}/npcs", response_class=HTMLResponse)
async def npcs_page(
    world_id: uuid.UUID,
    catalog: Catalog = Depends(get_catalog_dep),
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
) -> HTMLResponse:
    """List the NPCs of a world."""
    set_world_id(str(world_id))
    world, context, nav, rail_pages = await world_page(db, world_id, user, "npc")
    npcs = await list_npcs(db, world_id, user)
    published, drafts = split_published_drafts(npcs)
    return catalog.render(
        "pages.npcs.NpcList",
        world=world,
        world_context=context,
        nav=nav,
        pages=rail_pages,
        cards=[_card(n, world_id) for n in published],
        drafts=[_card(n, world_id) for n in drafts],
        can_manage=await is_master(db, world, user),
        crumbs=_crumbs(world),
        current_user=user,
    )


@router.get("/worlds/{world_id}/npcs/new")
async def npc_new_page(world_id: uuid.UUID) -> RedirectResponse:
    return RedirectResponse(f"/worlds/{world_id}/npcs", status_code=303)


@router.post("/worlds/{world_id}/npcs/new")
async def npc_new_submit(
    world_id: uuid.UUID,
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
) -> Response:
    npc = await create_npc(
        db, world_id, NpcCreate(name="Nuovo NPC", is_draft=True), user
    )
    return _htmx_redirect(f"/worlds/{world_id}/npcs/{npc.id}?edit=1")


@router.get("/worlds/{world_id}/npcs/{npc_id}", response_class=HTMLResponse)
async def npc_detail_page(
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    edit: bool = False,
    catalog: Catalog = Depends(get_catalog_dep),
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
) -> HTMLResponse:
    set_world_id(str(world_id))
    world, context, nav, rail_pages = await world_page(db, world_id, user, "npc")
    npc = await get_npc(db, world_id, npc_id, user)
    short_html, body_html, links = await render_document(
        db, world_id, ContentKind.NPC, npc
    )
    tracks_row = await get_tracks_for_npc(db, npc)
    return catalog.render(
        "pages.npcs.NpcDetail",
        world=world,
        world_context=context,
        nav=nav,
        pages=rail_pages,
        npc=npc,
        animals=animal_options(),
        tints=tint_options(),
        capacity_options=_capacity_options(),
        tracks=npc_tracks_response(tracks_row).tracks,
        tracks_version=tracks_row.version,
        short_html=short_html,
        body_html=body_html,
        links=links,
        can_manage=await is_master(db, world, user),
        auto_edit=edit,
        crumbs=_crumbs(world, Crumb(label=npc.name)),
        current_user=user,
    )


@router.get("/worlds/{world_id}/npcs/{npc_id}/edit")
async def npc_edit_page(world_id: uuid.UUID, npc_id: uuid.UUID) -> RedirectResponse:
    return RedirectResponse(f"/worlds/{world_id}/npcs/{npc_id}?edit=1", status_code=303)


@router.post(
    "/worlds/{world_id}/npcs/{npc_id}/tracks/mark", response_class=HTMLResponse
)
async def npc_track_mark(
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    data: NpcTrackMarkRequest,
    catalog: Catalog = Depends(get_catalog_dep),
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
) -> HTMLResponse:
    """Mark one track; failures return the fragment with the current values."""
    npc = await get_npc(db, world_id, npc_id, user)
    try:
        row = await update_npc_track_mark(
            db, world_id, npc_id, data.track, data.marked, data.expected_version, user
        )
        error = None
    except VersionConflictException:
        row = await get_tracks_for_npc(db, npc)
        error = "La scheda è cambiata. Controlla i valori e riprova."
    except NpcTrackBoundsException:
        row = await get_tracks_for_npc(db, npc)
        error = "Valori non validi: controlla le caselle segnate e le capacità."
    except ContentLockedException:
        row = await get_tracks_for_npc(db, npc)
        error = "Sblocca il documento per segnare i tracciati."
    return _render_tracks(catalog, world_id, npc, row, error=error)


@router.post(
    "/worlds/{world_id}/npcs/{npc_id}/tracks/capacity", response_class=HTMLResponse
)
async def npc_track_capacity(
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    data: NpcTrackCapacitiesRequest,
    catalog: Catalog = Depends(get_catalog_dep),
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
) -> HTMLResponse:
    """Configure the capacities; failures return the fragment with the reason."""
    npc = await get_npc(db, world_id, npc_id, user)
    capacities = NpcTrackCapacities(
        fatigue=data.fatigue, wounds=data.wounds, wear=data.wear, morale=data.morale
    )
    try:
        row = await update_npc_track_capacities(
            db, world_id, npc_id, capacities, data.expected_version, user
        )
        error = None
    except VersionConflictException:
        row = await get_tracks_for_npc(db, npc)
        error = "La scheda è cambiata. Controlla i valori e riprova."
    except NpcTrackBoundsException:
        row = await get_tracks_for_npc(db, npc)
        error = "La capacità non può scendere sotto le caselle segnate."
    except ContentLockedException:
        row = await get_tracks_for_npc(db, npc)
        error = "Sblocca il documento per cambiare le capacità."
    return _render_tracks(catalog, world_id, npc, row, error=error)


@router.post("/worlds/{world_id}/npcs/{npc_id}/cancel-draft")
async def npc_cancel_draft(
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
) -> Response:
    npc = await get_npc(db, world_id, npc_id, user)
    require_draft(npc)
    await delete_npc(db, world_id, npc_id, user, filesystem)
    return _htmx_redirect(f"/worlds/{world_id}/npcs")


@router.delete("/worlds/{world_id}/npcs/{npc_id}")
async def npc_delete(
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
) -> Response:
    await delete_npc(db, world_id, npc_id, user, filesystem)
    return _htmx_redirect(f"/worlds/{world_id}/npcs")


@router.post("/worlds/{world_id}/npcs/{npc_id}/image")
async def npc_image_submit(
    world_id: uuid.UUID,
    npc_id: uuid.UUID,
    image: UploadFile = File(...),
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User = Depends(get_current_user),
    filesystem: FileSystem = Depends(get_filesystem),
) -> Response:
    await upload_npc_image(db, world_id, npc_id, image, user, filesystem)
    return _htmx_redirect(f"/worlds/{world_id}/npcs/{npc_id}")
