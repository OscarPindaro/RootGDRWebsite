"""The SPA catch-all serving (``frontend.spa_dir``).

The bundle's routes must only catch what no other router owns: registered
last, excluded prefixes never return the SPA shell. With no ``spa_dir``
nothing changes.
"""

from __future__ import annotations

from pathlib import Path
from typing import AsyncGenerator

import pytest
import pytest_asyncio
from fastapi import FastAPI, HTTPException
from httpx import ASGITransport, AsyncClient

from src.backend.auth.dependencies import get_current_user
from src.backend.config import AppConfig, FrontendConfig
from src.backend.dependencies import get_db_session
from src.backend.server import create_app

pytestmark = pytest.mark.integration


# An auth dependency that answers like an expired/absent session: a 401 on
# an /api path proves the API route matched (JSON shape), never the SPA shell.
def _invalid_user_dependency() -> None:
    raise HTTPException(status_code=401, detail="Invalid or expired token")


@pytest.fixture
def spa_dist(tmp_path: Path) -> Path:
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text('<!doctype html><div id="root"></div>\n')
    (dist / "favicon.svg").write_text("<svg/>")
    (dist / "assets" / "index-abc.js").write_text("//bundle")
    return dist


@pytest_asyncio.fixture
async def spa_app(
    app_config: AppConfig, spa_dist: Path
) -> AsyncGenerator[FastAPI, None]:
    frontend = app_config.frontend
    assert frontend is not None
    # The end-state the fixture mirrors: the SPA serving takes over with the
    # JinjaX view layer switched off (spares this test the view layer's
    # database needs).
    updated = app_config.model_copy(
        update={
            "frontend": frontend.model_copy(
                update={"spa_dir": str(spa_dist), "enabled": False}
            )
        }
    )
    app = create_app(updated)

    async def _no_session() -> AsyncGenerator[object, None]:
        yield object()

    app.dependency_overrides[get_db_session] = _no_session
    yield app


def _client(app: FastAPI) -> AsyncClient:
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def test_a_client_route_serves_the_bundle(spa_app: FastAPI) -> None:
    async with _client(spa_app) as client:
        response = await client.get("/worlds/1234/characters")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")
    assert 'id="root"' in response.text


async def test_a_bundle_file_is_served_directly(spa_app: FastAPI) -> None:
    async with _client(spa_app) as client:
        favicon = await client.get("/favicon.svg")

    assert favicon.status_code == 200
    assert favicon.text == "<svg/>"


async def test_the_catch_all_is_registered_after_the_routers(
    spa_app: FastAPI, spa_dist: Path
) -> None:
    # The catch-all route must be the last registered route: every later
    # router change keeps precedence only if this ordering holds.
    paths = [getattr(route, "path", None) for route in spa_app.router.routes]
    assert paths[-1] == "/{full_path:path}"


# An auth dependency that answers like an expired/absent session: a 401 on
# an /api path proves the API route matched (JSON shape), never the SPA shell.
def _invalid_user_dependency() -> None:
    raise HTTPException(status_code=401, detail="Invalid or expired token")


@pytest.fixture
def spa_dist(tmp_path: Path) -> Path:
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text('<!doctype html><div id="root"></div>\n')
    (dist / "favicon.svg").write_text("<svg/>")
    (dist / "assets" / "index-abc.js").write_text("//bundle")
    return dist


@pytest_asyncio.fixture
async def spa_app(
    app_config: AppConfig, spa_dist: Path
) -> AsyncGenerator[FastAPI, None]:
    frontend = app_config.frontend
    assert frontend is not None
    # The end-state the fixture mirrors: the SPA serving takes over with the
    # JinjaX view layer switched off (spares this test the view layer's
    # database needs).
    updated = app_config.model_copy(
        update={
            "frontend": frontend.model_copy(
                update={"spa_dir": str(spa_dist), "enabled": False}
            )
        }
    )
    app = create_app(updated)

    async def _no_session() -> AsyncGenerator[object, None]:
        yield object()

    app.dependency_overrides[get_db_session] = _no_session
    yield app


def _client(app: FastAPI) -> AsyncClient:
    return AsyncClient(transport=ASGITransport(app=app), base_url="http://test")


async def test_a_client_route_serves_the_bundle(spa_app: FastAPI) -> None:
    async with _client(spa_app) as client:
        response = await client.get("/worlds/1234/characters")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")
    assert 'id="root"' in response.text


async def test_a_bundle_file_is_served_directly(spa_app: FastAPI) -> None:
    async with _client(spa_app) as client:
        favicon = await client.get("/favicon.svg")

    assert favicon.status_code == 200
    assert favicon.text == "<svg/>"


async def test_the_catch_all_is_registered_after_the_routers(
    spa_app: FastAPI, spa_dist: Path
) -> None:
    # The catch-all route must be the last registered route: every later
    # router change keeps precedence only if this ordering holds.
    paths = [getattr(route, "path", None) for route in spa_app.router.routes]
    assert paths[-1] == "/{full_path:path}"


async def test_api_prefixes_stay_backend_json(
    app_config: AppConfig, spa_dist: Path
) -> None:
    frontend = app_config.frontend
    assert frontend is not None
    # The end-state the fixture mirrors: the SPA serving takes over with the
    # JinjaX view layer switched off (spares this test the view layer's
    # database needs).
    updated = app_config.model_copy(
        update={
            "frontend": frontend.model_copy(
                update={"spa_dir": str(spa_dist), "enabled": False}
            )
        }
    )
    app = create_app(updated)
    app.dependency_overrides[get_current_user] = _invalid_user_dependency

    async def _no_session():
        yield object()

    app.dependency_overrides[get_db_session] = _no_session
    async with _client(app) as client:
        # An authenticated-looking API call: the catch-all mirrors
        # Starlette's redirect_slashes, and the followed call answers 401 —
        # JSON shape either way, never the SPA shell.
        response = await client.get("/api/worlds", follow_redirects=False)
        assert response.status_code == 307
        assert response.headers["location"] == "/api/worlds/"
        followed = await client.get("/api/worlds/", follow_redirects=False)
        assert followed.status_code == 401
        assert followed.json()["detail"] == "Invalid or expired token"

        # An unknown API path stays a JSON 404, never the SPA shell.
        response = await client.get("/api/ghosts")
        assert response.status_code == 404
        assert 'id="root"' not in response.text

        # /health and /auth are backend prefixes too.
        version = await client.get("/version")
        assert version.status_code == 200
        assert version.json()  # JSON, not the shell
        auth_unknown = await client.get("/auth/unknown")
        assert auth_unknown.status_code == 404
        assert 'id="root"' not in auth_unknown.text


async def test_without_spa_dir_the_jinjax_layer_still_wins(
    app_config: AppConfig,
) -> None:
    app = create_app(app_config)
    async with _client(app) as client:
        response = await client.get("/login")
    assert response.status_code == 200
    assert "login-panel" in response.text
    assert 'id="root"' not in response.text
