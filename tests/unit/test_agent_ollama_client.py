"""The Haystack-backed assistant: message mapping, config and error mapping."""

from __future__ import annotations

from typing import Any

import httpx
import openai
import pytest
from haystack.dataclasses import ChatMessage as HaystackMessage
from pydantic import SecretStr

from src.backend.agents.client import LOCAL_PLACEHOLDER_KEY, OllamaAssistant
from src.backend.agents.exceptions import (
    AssistantProtocolError,
    AssistantUnavailableError,
)
from src.backend.agents.schemas import ChatMessage
from src.backend.config import OllamaConfig

pytestmark = pytest.mark.unit

BASE_URL = "https://ollama.com"
MODEL = "gpt-oss:20b"


class FakeGenerator:
    def __init__(self, reply: str = "Ciao", meta: dict | None = None) -> None:
        self.reply = reply
        self.meta = meta or {}
        self.seen: list[list[HaystackMessage]] = []
        self.closed = False

    async def run_async(
        self, messages: list[HaystackMessage], **kwargs: Any
    ) -> dict[str, list[HaystackMessage]]:
        self.seen.append(list(messages))
        return {"replies": [HaystackMessage.from_assistant(self.reply, meta=self.meta)]}

    async def close_async(self) -> None:
        self.closed = True


def _config(**overrides: Any) -> OllamaConfig:
    return OllamaConfig(
        base_url=overrides.get("base_url", BASE_URL),
        model=overrides.get("model", MODEL),
        timeout_seconds=overrides.get("timeout_seconds", 30.0),
        api_key=overrides.get("api_key"),
    )


async def test_chat_maps_roles_to_haystack_and_returns_the_text() -> None:
    generator = FakeGenerator("Ciao, Oscar", meta={"model": "gpt-oss:20b"})
    assistant = OllamaAssistant(_config(), generator=generator)

    reply = await assistant.chat(
        [
            ChatMessage(role="system", content="Sei conciso."),
            ChatMessage(role="user", content="Come stai?"),
            ChatMessage(role="assistant", content="Bene."),
            ChatMessage(role="user", content="Racconta."),
        ]
    )

    assert reply.model == "gpt-oss:20b"
    assert reply.content == "Ciao, Oscar"
    sent = generator.seen[0]
    assert [(m.role.value, m.text) for m in sent] == [
        ("system", "Sei conciso."),
        ("user", "Come stai?"),
        ("assistant", "Bene."),
        ("user", "Racconta."),
    ]


async def test_the_configured_address_model_and_key_reach_the_generator() -> None:
    assistant = OllamaAssistant(
        _config(api_key=SecretStr("hosted-key"), base_url=BASE_URL + "/")
    )

    generator = assistant._generator
    assert generator.api_base_url == "https://ollama.com/v1"
    assert generator.model == MODEL
    assert generator.api_key.resolve_value() == "hosted-key"


def test_a_local_instance_uses_a_placeholder_key() -> None:
    assistant = OllamaAssistant(_config(base_url="http://127.0.0.1:11434"))

    assert assistant._generator.api_base_url == "http://127.0.0.1:11434/v1"
    assert assistant._generator.api_key.resolve_value() == LOCAL_PLACEHOLDER_KEY


async def test_close_closes_the_generator() -> None:
    generator = FakeGenerator()
    assistant = OllamaAssistant(_config(), generator=generator)

    await assistant.close()

    assert generator.closed is True


@pytest.mark.parametrize(
    "base_url",
    [
        "http://user:secret@127.0.0.1:11434",
        "ftp://127.0.0.1:11434",
        "http://127.0.0.1:11434/?x=1",
        "http://127.0.0.1:11434/#fragment",
        "",
    ],
)
def test_an_address_with_credentials_or_extras_is_refused(base_url: str) -> None:
    with pytest.raises(AssistantProtocolError):
        OllamaAssistant(_config(base_url=base_url))


async def test_an_unreachable_provider_is_a_service_error() -> None:
    request = httpx.Request("POST", "https://ollama.com/v1/chat/completions")

    class Unreachable(FakeGenerator):
        async def run_async(self, messages, **kwargs):
            raise openai.APIConnectionError(request=request)

    assistant = OllamaAssistant(_config(), generator=Unreachable())

    with pytest.raises(AssistantUnavailableError):
        await assistant.chat([ChatMessage(role="user", content="x")])


async def test_a_refused_request_is_a_gateway_error() -> None:
    request = httpx.Request("POST", "https://ollama.com/v1/chat/completions")
    response = httpx.Response(404, request=request)

    class Refused(FakeGenerator):
        async def run_async(self, messages, **kwargs):
            raise openai.APIStatusError("not found", response=response, body=None)

    assistant = OllamaAssistant(_config(), generator=Refused())

    with pytest.raises(AssistantProtocolError):
        await assistant.chat([ChatMessage(role="user", content="x")])


async def test_an_empty_reply_is_a_gateway_error() -> None:
    class Silent(FakeGenerator):
        async def run_async(self, messages, **kwargs):
            return {"replies": []}

    assistant = OllamaAssistant(_config(), generator=Silent())

    with pytest.raises(AssistantProtocolError):
        await assistant.chat([ChatMessage(role="user", content="x")])
