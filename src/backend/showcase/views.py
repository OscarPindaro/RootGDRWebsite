from fastapi import APIRouter, Depends
from fastapi.responses import HTMLResponse
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth.dependencies import get_optional_user
from ..content.view_helpers import animal_options, shape_options, tint_options
from ..dependencies import get_catalog_dep, get_db_session
from ..drawings.schemas import PolygonNode, SceneDocument
from ..navigation import ButtonGroupOption, CardItem, Option
from ..npcs.constants import NPC_TRACK_CAPACITY
from ..npcs.schemas import NpcTrack, NpcTracks
from ..users.schemas import User
from ..users.service import get_all_users
from .planning import router as planning_router

router = APIRouter(tags=["showcase"])
router.include_router(planning_router)


def _drawing_specimen() -> SceneDocument:
    """The read-only drawing the showcase renders: one geometric character."""
    return SceneDocument(
        nodes=[
            PolygonNode(
                id="body",
                name="Corpo",
                points=[
                    (180, 200),
                    (300, 150),
                    (430, 210),
                    (470, 330),
                    (400, 430),
                    (250, 430),
                    (170, 330),
                ],
                fill="#1f7a7a",
            ),
            PolygonNode(
                id="crest",
                name="Cresta",
                points=[(196, 96), (236, 60), (246, 118)],
                fill="#d1402a",
            ),
            PolygonNode(
                id="head",
                name="Testa",
                points=[(200, 92), (360, 120), (286, 206), (196, 168)],
                fill="#3f7fb0",
            ),
            PolygonNode(
                id="beak",
                name="Becco",
                points=[(210, 96), (296, 120), (250, 190)],
                fill="#d97a26",
            ),
        ]
    )


@router.get("/components", response_class=HTMLResponse)
async def showcase(
    catalog=Depends(get_catalog_dep),
    db: AsyncSession = Depends(get_db_session, scope="function"),
    user: User | None = Depends(get_optional_user),
):
    """Component showcase — living style guide."""
    users = [User.model_validate(u) for u in await get_all_users(db)]
    showcase_card = CardItem(
        name="Rugginosa",
        href="#",
        tint="p1",
        title="La Senza Tana",
        animal="gatto",
        owner_label="Giocato da Giulia",
    )
    return catalog.render(
        "pages.showcase.Showcase",
        users=users,
        current_user=user,
        showcase_card=showcase_card,
        drawing_scene=_drawing_specimen(),
        animals=animal_options(),
        tints=tint_options(),
        shapes=shape_options(),
        button_group_views=[
            ButtonGroupOption(value="list", label="Elenco", icon="list"),
            ButtonGroupOption(value="grid", label="Griglia", icon="grid-2x2"),
            ButtonGroupOption(value="map", label="Mappa", icon="map", disabled=True),
        ],
        button_group_filters=[
            ButtonGroupOption(value="people", label="Personaggi"),
            ButtonGroupOption(value="places", label="Luoghi"),
            ButtonGroupOption(value="stories", label="Storie"),
        ],
        button_group_icons=[
            ButtonGroupOption(value="list", label="", icon="list", aria_label="Elenco"),
            ButtonGroupOption(
                value="grid", label="", icon="grid-2x2", aria_label="Griglia"
            ),
            ButtonGroupOption(value="map", label="", icon="map", aria_label="Mappa"),
        ],
        showcase_tabs=[
            ButtonGroupOption(value="write", label="Scrivi"),
            ButtonGroupOption(value="preview", label="Anteprima"),
        ],
        showcase_people=[
            ButtonGroupOption(value=user.email, label=user.email) for user in users
        ],
        showcase_tracks=NpcTracks(
            fatigue=NpcTrack(capacity=4, marked=2),
            wounds=NpcTrack(capacity=2, marked=0),
            wear=NpcTrack(capacity=3, marked=1),
            morale=NpcTrack(capacity=4, marked=0),
        ),
        showcase_capacity_options=[
            Option(value=str(value), label="Non usato" if value == 0 else str(value))
            for value in range(NPC_TRACK_CAPACITY + 1)
        ],
        roles=[
            ButtonGroupOption(value="player", label="Giocatore"),
            ButtonGroupOption(value="master", label="Master"),
        ],
    )
