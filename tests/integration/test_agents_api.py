"""The assistant API: admin-only, configured provider, no guessed default."""

from __future__ import annotations

import uuid
from collections.abc import AsyncGenerator
from datetime import UTC, datetime

import pytest
import pytest_asyncio
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from src.backend.agents.client import Assistant
from src.backend.agents.dependencies import get_assistant
from src.backend.agents.schemas import AgentReply, AgentUsage, ChatMessage
from src.backend.auth.dependencies import get_current_user
from src.backend.config import AppConfig
from src.backend.db.enums import UserRole
from src.backend.dependencies import get_db_session
from src.backend.server import create_app
from src.backend.users.schemas import User

pytestmark = pytest.mark.integration


class FakeAssistant:
    def __init__(self, reply: str = "Ciao") -> None:
        self.reply = reply
        self.seen: list[list[ChatMessage]] = []

    async def chat(self, messages: list[ChatMessage]) -> AgentReply:
        self.seen.append(list(messages))
        return AgentReply(
            model="fake",
            content=self.reply,
            usage=AgentUsage(input_tokens=10, cached_input_tokens=0, output_tokens=3),
        )


def _user(role: UserRole) -> User:
    now = datetime.now(UTC)
    return User(
        id=uuid.uuid4(),
        name=f"{role.value}-{uuid.uuid4().hex[:6]}",
        email=f"{role.value}-{uuid.uuid4().hex[:6]}@example.com",
        role=role,
        created_at=now,
        updated_at=now,
    )


@pytest_asyncio.fixture
async def api(
    app_config: AppConfig,
) -> AsyncGenerator[tuple[AsyncClient, FakeAssistant, FastAPI], None]:
    app = create_app(app_config)
    assistant = FakeAssistant()
    app.dependency_overrides[get_current_user] = lambda: _user(UserRole.ADMIN)
    app.dependency_overrides[get_assistant] = lambda: assistant

    async def _no_session() -> AsyncGenerator[object, None]:
        # Every test here answers before a query: the anonymous case has no
        # token, and the others override the user. A session is still needed to
        # satisfy the dependency graph without starting the database.
        yield object()

    app.dependency_overrides[get_db_session] = _no_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        yield client, assistant, app


async def test_an_admin_gets_the_model_reply(
    api: tuple[AsyncClient, FakeAssistant, FastAPI],
) -> None:
    client, assistant, _ = api
    response = await client.post(
        "/api/agents/chat", json={"messages": [{"role": "user", "content": "Ciao"}]}
    )

    assert response.status_code == 200
    assert response.json() == {
        "model": "fake",
        "content": "Ciao",
        "usage": {
            "input_tokens": 10,
            "cached_input_tokens": 0,
            "output_tokens": 3,
        },
    }
    assert assistant.seen == [[ChatMessage(role="user", content="Ciao")]]


async def test_a_member_cannot_use_the_assistant(
    api: tuple[AsyncClient, FakeAssistant, FastAPI],
) -> None:
    client, _, app = api
    app.dependency_overrides[get_current_user] = lambda: _user(UserRole.MEMBER)

    response = await client.post(
        "/api/agents/chat", json={"messages": [{"role": "user", "content": "Ciao"}]}
    )

    assert response.status_code == 403


async def test_an_anonymous_caller_is_refused(
    api: tuple[AsyncClient, FakeAssistant, FastAPI],
) -> None:
    client, _, app = api
    app.dependency_overrides.pop(get_current_user)

    response = await client.post(
        "/api/agents/chat", json={"messages": [{"role": "user", "content": "Ciao"}]}
    )

    assert response.status_code == 401


async def test_an_instance_without_a_provider_refuses_clearly(
    api: tuple[AsyncClient, FakeAssistant, FastAPI],
) -> None:
    client, _, app = api
    app.dependency_overrides.pop(get_assistant)

    response = await client.post(
        "/api/agents/chat", json={"messages": [{"role": "user", "content": "Ciao"}]}
    )

    assert response.status_code == 503
    assert response.json()["detail"] == "This instance has no assistant configured"


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"messages": []},
        {"messages": [{"role": "tool", "content": "x"}]},
        {"messages": [{"role": "user", "content": ""}]},
        {"messages": [{"role": "user", "content": "x", "extra": 1}]},
    ],
)
async def test_an_invalid_conversation_is_refused(
    api: tuple[AsyncClient, FakeAssistant, FastAPI], payload: dict
) -> None:
    client, assistant, _ = api

    response = await client.post("/api/agents/chat", json=payload)

    assert response.status_code == 422
    assert assistant.seen == []
