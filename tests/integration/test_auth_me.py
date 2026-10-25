"""The ``GET /auth/me`` endpoint (the SPA's session identity contract)."""

from __future__ import annotations

import uuid
from collections.abc import AsyncGenerator
from datetime import UTC, datetime

import pytest
import pytest_asyncio
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from src.backend.auth.dependencies import get_current_user
from src.backend.config import AppConfig
from src.backend.db.enums import UserRole
from src.backend.dependencies import get_db_session
from src.backend.server import create_app
from src.backend.users.schemas import User

pytestmark = pytest.mark.integration


def _user(role: UserRole) -> User:
    now = datetime.now(UTC)
    return User(
        id=uuid.uuid4(),
        name=f"user-{role.value}",
        email=f"{role.value}@example.com",
        role=role,
        created_at=now,
        updated_at=now,
    )


@pytest_asyncio.fixture
async def api(
    app_config: AppConfig,
) -> AsyncGenerator[tuple[AsyncClient, FastAPI], None]:
    app = create_app(app_config)

    async def _no_session() -> AsyncGenerator[object, None]:
        # The tests here either fail auth before touching the database or
        # replace the whole user dependency; a session object is only needed
        # to satisfy the dependency graph without starting the database.
        yield object()

    app.dependency_overrides[get_db_session] = _no_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        yield client, app


async def test_anonymous_is_unauthorized(api: tuple[AsyncClient, FastAPI]) -> None:
    client, _ = api
    response = await client.get("/auth/me")

    assert response.status_code == 401


async def test_returns_the_authenticated_user(api: tuple[AsyncClient, FastAPI]) -> None:
    client, app = api
    user = _user(UserRole.ADMIN)
    app.dependency_overrides[get_current_user] = lambda: user
    response = await client.get("/auth/me")

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == user.email
    assert body["role"] == UserRole.ADMIN.value
    assert body["name"] == user.name
