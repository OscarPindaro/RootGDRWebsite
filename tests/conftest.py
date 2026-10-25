# ruff: noqa: E402
import os
from collections.abc import AsyncGenerator, Generator

from harness.test import state as harness_state


# Importing ``src.backend.server`` builds the app at module import time, which
# reads AppConfig. Prefer the active harness environment's derived files, which
# live outside the worktree, so plain ``uv run pytest`` targets the environment
# the harness started. Without one, use the committed test configuration.
def _active_test_environment() -> tuple[str, str] | None:
    try:
        environment_state = harness_state.read()
    except Exception:  # A missing or stale state file must not block offline tests.
        return None
    if environment_state is None:
        return None
    config = environment_state.config
    return str(config.integration_env), str(config.integration_config)


_active = _active_test_environment()
if _active is not None:
    os.environ.setdefault("ENV_FILE", _active[0])
    os.environ.setdefault("YAML_CONFIG_FILE", _active[1])
os.environ.setdefault("ENV_FILE", "test.env")
os.environ.setdefault("YAML_CONFIG_FILE", "config.test.yaml")

import pytest
import pytest_asyncio
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx import ASGITransport, AsyncClient
from pydantic_settings import SettingsConfigDict
from sqlalchemy.ext.asyncio import AsyncSession

from src.backend.config import AppConfig
from src.backend.db.db import DatabaseManager
from src.backend.dependencies import get_db_session
from src.backend.server import create_app


def pytest_addoption(parser: pytest.Parser) -> None:
    parser.addoption(
        "--run-devin-cli-e2e",
        action="store_true",
        default=False,
        help="Enable local live Devin CLI tests; authenticated model calls can spend credits.",
    )


def pytest_collection_modifyitems(
    config: pytest.Config, items: list[pytest.Item]
) -> None:
    if config.getoption("--run-devin-cli-e2e") and not os.environ.get("CI"):
        return
    reason = "Live Devin CLI tests require --run-devin-cli-e2e outside CI."
    for item in items:
        if item.get_closest_marker("devin_cli_e2e"):
            item.add_marker(pytest.mark.skip(reason=reason))


class TestAppConfig(AppConfig):
    model_config = SettingsConfigDict(
        env_file=os.environ.get("ENV_FILE", "test.env"),
        yaml_file=os.environ.get("YAML_CONFIG_FILE", "config.test.yaml"),
        extra="ignore",
        env_nested_delimiter="__",
        populate_by_name=True,
    )


@pytest.fixture(scope="session")
def app_config() -> AppConfig:
    return TestAppConfig()


@pytest_asyncio.fixture
async def db_manager(app_config: AppConfig) -> AsyncGenerator[DatabaseManager, None]:
    manager = DatabaseManager(app_config.database)
    yield manager
    await manager.close()


@pytest.fixture
def app(app_config: AppConfig, db_manager: DatabaseManager) -> FastAPI:
    test_app = create_app(app_config)

    async def _override_get_db_session() -> AsyncGenerator[AsyncSession, None]:
        """Test override: always rollback so tests never persist data."""
        session = db_manager.async_session_maker()
        try:
            yield session
        finally:
            await session.rollback()
            await session.close()

    test_app.dependency_overrides[get_db_session] = _override_get_db_session
    return test_app


@pytest.fixture
def client(app: FastAPI) -> Generator[TestClient, None, None]:
    """Synchronous test client for simple endpoint tests."""
    with TestClient(app) as test_client:
        yield test_client


@pytest_asyncio.fixture
async def async_client(app: FastAPI) -> AsyncGenerator[AsyncClient, None]:
    """Async test client for testing async endpoints."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest_asyncio.fixture
async def db_session(db_manager: DatabaseManager) -> AsyncGenerator[AsyncSession, None]:
    """Standalone session for direct repository/service testing.

    Always rolls back — no data persists between tests.
    """
    session = db_manager.async_session_maker()
    try:
        yield session
    finally:
        await session.rollback()
        await session.close()
