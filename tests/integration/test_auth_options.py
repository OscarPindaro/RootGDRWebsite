"""The public login options endpoint (the SPA login page contract)."""

from __future__ import annotations

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from src.backend.config import AppConfig
from src.backend.server import create_app

pytestmark = pytest.mark.integration


async def test_options_mirrors_the_login_view_flags(
    app_config: AppConfig,
) -> None:
    app = create_app(app_config)
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        response = await client.get("/auth/options")

    assert response.status_code == 200
    body = response.json()
    assert body["appName"] == app_config.app_name
    # The derived test configuration ships no Google SSO, so the flag must be
    # False rather than a guessed default.
    assert body["google"] is False
    assert body["devLogin"] == (app_config.env == "dev")
    assert body["devLoginEmail"] == (
        app_config.auth.bootstrap_admin_email if app_config.auth else None
    )
