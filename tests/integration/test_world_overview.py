"""The world overview aggregate (identity, counts, pages) for the SPA."""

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
from src.backend.db.enums import UserRole
from src.backend.dependencies import get_db_session
from src.backend.server import create_app
from src.backend.users.models import UserModel
from src.backend.users.schemas import User
from src.backend.worlds.models import WorldMembershipModel, WorldModel

pytestmark = pytest.mark.integration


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
                    name="Boschetto",
                    description="Un bosco diviso fra quattro pretendenti.",
                    created_by_id=owner_id,
                )
            )

    data = {
        "world_id": str(world_id),
        "owner": User(
            id=owner_id,
            name="Owner",
            email=f"owner-{stamp}@example.com",
            role=UserRole.MEMBER,
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
        ),
        "outsider": User(
            id=outsider_id,
            name="Estraneo",
            email=f"outsider-{stamp}@example.com",
            role=UserRole.MEMBER,
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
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
                delete(UserModel).where(UserModel.id.in_([owner_id, outsider_id]))
            )


async def test_the_overview_aggregate_serves_the_shell_and_the_page(
    app_config: AppConfig, db_manager: DatabaseManager, world: dict
) -> None:
    app = _app(app_config, db_manager, world["owner"])
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get(f"/api/worlds/{world['world_id']}/overview")

    assert response.status_code == 200
    body = response.json()
    assert body["context"]["name"] == "Boschetto"
    assert body["context"]["role"] == "Master"
    # One counter per world section, zeroed for an empty world.
    assert body["overview"]["counts"]["personaggi"] == 0
    assert body["overview"]["counts"]["pagine"] == 0
    assert body["overview"]["diary"] == []
    assert body["overview"]["open_story"] is None
    assert body["pages"] == []

    outsider_app = _app(app_config, db_manager, world["outsider"])
    async with AsyncClient(
        transport=ASGITransport(app=outsider_app), base_url="http://test"
    ) as client:
        denied = await client.get(f"/api/worlds/{world['world_id']}/overview")
    assert denied.status_code in (404, 403)
