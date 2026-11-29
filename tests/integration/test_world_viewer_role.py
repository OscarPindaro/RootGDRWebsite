"""The viewer's role travels on world payloads (the SPA cover cards read it)."""

from __future__ import annotations

import uuid
from collections.abc import AsyncGenerator
from datetime import UTC, datetime

import pytest
import pytest_asyncio
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession

from src.backend.auth.dependencies import get_current_user
from src.backend.config import AppConfig
from src.backend.db.db import DatabaseManager
from src.backend.db.enums import UserRole, WorldRole
from src.backend.dependencies import get_db_session
from src.backend.filesystem.dependencies import get_filesystem
from src.backend.filesystem.local import LocalFileSystem
from src.backend.server import create_app
from src.backend.users.models import UserModel
from src.backend.users.schemas import User
from src.backend.worlds.models import WorldMembershipModel, WorldModel

pytestmark = pytest.mark.integration


def _user_schema(user_id: uuid.UUID, name: str, email: str) -> User:
    now = datetime.now(UTC)
    return User(
        id=user_id,
        name=name,
        email=email,
        role=UserRole.MEMBER,
        created_at=now,
        updated_at=now,
    )


def _app(app_config: AppConfig, db_manager: DatabaseManager, user: User) -> FastAPI:
    app = create_app(app_config)

    async def _session() -> AsyncGenerator[AsyncSession, None]:
        request_session = db_manager.async_session_maker()
        try:
            async with request_session.begin():
                yield request_session
        finally:
            await request_session.close()

    app.dependency_overrides[get_db_session] = _session
    app.dependency_overrides[get_current_user] = lambda: user
    return app


@pytest_asyncio.fixture
async def world(db_manager: DatabaseManager) -> AsyncGenerator[dict, None]:
    owner_id = uuid.uuid4()
    member_id = uuid.uuid4()
    outsider_id = uuid.uuid4()
    world_id = uuid.uuid4()
    stamp = uuid.uuid4().hex[:8]

    async with db_manager.async_session_maker() as session:
        async with session.begin():
            session.add_all(
                [
                    UserModel(
                        id=owner_id,
                        name="Owner",
                        email=f"owner-{stamp}@example.com",
                        role=UserRole.MEMBER,
                    ),
                    UserModel(
                        id=member_id,
                        name="Membro",
                        email=f"member-{stamp}@example.com",
                        role=UserRole.MEMBER,
                    ),
                    UserModel(
                        id=outsider_id,
                        name="Estraneo",
                        email=f"outsider-{stamp}@example.com",
                        role=UserRole.MEMBER,
                    ),
                ]
            )
            await session.flush()
            session.add(
                WorldModel(
                    id=world_id,
                    name="Mondo Ruoli",
                    description="Un mondo per il ruolo di chi domanda.",
                    created_by_id=owner_id,
                )
            )
            await session.flush()
            session.add_all(
                [
                    WorldMembershipModel(
                        world_id=world_id, user_id=owner_id, role=WorldRole.MASTER
                    ),
                    WorldMembershipModel(
                        world_id=world_id, user_id=member_id, role=WorldRole.PLAYER
                    ),
                ]
            )

    data = {
        "world_id": str(world_id),
        "owner": _user_schema(owner_id, "Owner", f"owner-{stamp}@example.com"),
        "member": _user_schema(member_id, "Membro", f"member-{stamp}@example.com"),
        "outsider": _user_schema(
            outsider_id, "Estraneo", f"outsider-{stamp}@example.com"
        ),
    }
    yield data

    async with db_manager.async_session_maker() as session:
        async with session.begin():
            await session.execute(
                delete(WorldMembershipModel).where(
                    WorldMembershipModel.world_id == world_id
                )
            )
            await session.execute(delete(WorldModel).where(WorldModel.id == world_id))
            await session.execute(
                delete(UserModel).where(
                    UserModel.id.in_([owner_id, member_id, outsider_id])
                )
            )


async def test_the_list_and_detail_carry_the_viewer_role(
    app_config: AppConfig, db_manager: DatabaseManager, world: dict
) -> None:
    owner = world["owner"]
    member = world["member"]

    app = _app(app_config, db_manager, owner)
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        listed = await client.get("/api/worlds/?page=1&page_size=12")
        item = next(w for w in listed.json()["data"] if w["id"] == world["world_id"])
        assert item["viewerRole"] == WorldRole.MASTER.value

        detail = await client.get(f"/api/worlds/{world['world_id']}")
        assert detail.json()["viewerRole"] == WorldRole.MASTER.value

    member_app = _app(app_config, db_manager, member)
    async with AsyncClient(
        transport=ASGITransport(app=member_app), base_url="http://test"
    ) as client:
        detail = await client.get(f"/api/worlds/{world['world_id']}")
        assert detail.json()["viewerRole"] == WorldRole.PLAYER.value
        # An outsider is not exposed the existence of the world.
        outsider_app = _app(app_config, db_manager, world["outsider"])
        async with AsyncClient(
            transport=ASGITransport(app=outsider_app), base_url="http://test"
        ) as oc:
            denied = await oc.get(f"/api/worlds/{world['world_id']}")
            assert denied.status_code in (404, 403)


async def test_archive_search_filters_before_pagination(
    app_config: AppConfig, db_manager: DatabaseManager, world: dict
) -> None:
    url = "/api/worlds/?q=RUOLO&page_size=1"
    async with AsyncClient(
        transport=ASGITransport(app=_app(app_config, db_manager, world["member"])),
        base_url="http://test",
    ) as client:
        matched = (await client.get(url)).json()
        assert matched["total"] == 1
        assert [item["id"] for item in matched["data"]] == [world["world_id"]]
        assert (await client.get(url + "&page=2")).json()["data"] == []
        assert (await client.get("/api/worlds/", params={"q": "%"})).json()[
            "total"
        ] == 0

    async with AsyncClient(
        transport=ASGITransport(app=_app(app_config, db_manager, world["outsider"])),
        base_url="http://test",
    ) as client:
        assert (await client.get(url)).json()["total"] == 0


async def test_world_creation_retry_keeps_one_world_and_cover(
    app_config: AppConfig, db_manager: DatabaseManager, world: dict, tmp_path
) -> None:
    owner_app = _app(app_config, db_manager, world["owner"])
    owner_app.dependency_overrides[get_filesystem] = lambda: LocalFileSystem(tmp_path)
    name = f"New world {uuid.uuid4()}"
    request_id = str(uuid.uuid4())
    png = b"\x89PNG\r\n\x1a\n" + b"0" * 8
    async with AsyncClient(
        transport=ASGITransport(app=owner_app), base_url="http://test"
    ) as client:
        path = "/api/worlds/with-cover"
        payload = {"name": name, "request_id": request_id}
        failed = await client.post(
            path,
            data=payload,
            files={"image": ("cover.png", b"not an image", "image/png")},
        )
        assert failed.status_code == 400
        assert (await client.get("/api/worlds/", params={"q": name})).json()[
            "total"
        ] == 0
        created = await client.post(
            path, data=payload, files={"image": ("cover.png", png, "image/png")}
        )
        assert created.status_code == 201, created.text
        saved = created.json()
        try:
            assert saved["description"] == ""
            retry = await client.post(
                path, data=payload, files={"image": ("cover.png", png, "image/png")}
            )
            assert retry.json()["id"] == saved["id"]
            duplicate = await client.post("/api/worlds/", json={"name": name.upper()})
            assert duplicate.status_code == 409
            assert (await client.get(saved["imageUrl"])).content == png
            old = await client.get(f"/api/worlds/{world['world_id']}/overview")
            assert old.status_code == 200
            result = (await client.get("/api/worlds/?recent=true")).json()
            assert [item["id"] for item in result["data"]] == [
                world["world_id"],
                saved["id"],
            ]
            assert result["data"][0]["lastOpenedAt"]
        finally:
            await client.delete(f"/api/worlds/{saved['id']}")


async def test_player_can_open_world_but_not_create_or_invite(
    app_config: AppConfig, db_manager: DatabaseManager, world: dict
) -> None:
    async with AsyncClient(
        transport=ASGITransport(app=_app(app_config, db_manager, world["member"])),
        base_url="http://test",
    ) as client:
        assert (await client.get("/api/worlds/capabilities")).json() == {
            "canCreate": False
        }
        assert (
            await client.post("/api/worlds/", json={"name": "Forbidden"})
        ).status_code == 403
        assert (
            await client.get(f"/api/worlds/{world['world_id']}/invites")
        ).status_code == 403


async def test_owner_can_record_and_see_a_pending_invite(
    app_config: AppConfig, db_manager: DatabaseManager, world: dict
) -> None:
    path = f"/api/worlds/{world['world_id']}/invites"
    async with AsyncClient(
        transport=ASGITransport(app=_app(app_config, db_manager, world["owner"])),
        base_url="http://test",
    ) as client:
        response = await client.post(path, json={"email": world["outsider"].email})
        assert response.status_code == 201
        [invite] = (await client.get(path)).json()["data"]
        assert invite["email"] == world["outsider"].email
        assert invite["acceptedAt"] is None
        duplicate = await client.post(path, json={"email": world["member"].email})
        assert duplicate.status_code == 409
