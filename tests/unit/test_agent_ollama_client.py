"""The Haystack-backed assistant: message mapping, config, usage and schemas."""

from __future__ import annotations

from typing import Any

import httpx
import pytest
from haystack.dataclasses import ChatMessage as HaystackMessage
from ollama import ResponseError
from pydantic import BaseModel, SecretStr

from src.backend.agents.client import CachedChatResponse, OllamaAssistant
from src.backend.agents.exceptions import (
    AssistantProtocolError,
    AssistantUnavailableError,
)
from src.backend.agents.schemas import ChatMessage, StructuredFailure
from src.backend.config import OllamaConfig

pytestmark = pytest.mark.unit

BASE_URL = "https://ollama.com"
MODEL = "gemma4:31b"
USAGE = {
    "prompt_tokens": 100,
    "completion_tokens": 20,
    "prompt_tokens_details": {"cached_tokens": 64},
}


class Book(BaseModel):
    title: str
    year: int


class FakeGenerator:
    def __init__(
        self,
        replies: list[str] | str = "Ciao",
        meta: dict | None = None,
    ) -> None:
        self.replies = [replies] if isinstance(replies, str) else replies
        self.meta = meta or {}
        self.calls = 0
        self.seen: list[tuple[list[HaystackMessage], dict]] = []
        self.closed = False

    async def run_async(
        self, messages: list[HaystackMessage], **kwargs: Any
    ) -> dict[str, list[HaystackMessage]]:
        self.seen.append((list(messages), kwargs))
        text = self.replies[min(self.calls, len(self.replies) - 1)]
        self.calls += 1
        meta = {
            "model": MODEL,
            "finish_reason": "stop",
            "usage": dict(USAGE),
            **self.meta,
        }
        return {"replies": [HaystackMessage.from_assistant(text, meta=meta)]}

    async def close_async(self) -> None:
        self.closed = True


def _config(**overrides: Any) -> OllamaConfig:
    return OllamaConfig(
        base_url=overrides.get("base_url", BASE_URL),
        model=overrides.get("model", MODEL),
        timeout_seconds=overrides.get("timeout_seconds", 30.0),
        api_key=overrides.get("api_key"),
    )


async def test_chat_maps_roles_and_reports_usage() -> None:
    generator = FakeGenerator("Ciao, Oscar")
    assistant = OllamaAssistant(_config(), generator=generator)

    reply = await assistant.chat(
        [
            ChatMessage(role="system", content="Sei conciso."),
            ChatMessage(role="user", content="Come stai?"),
            ChatMessage(role="assistant", content="Bene."),
            ChatMessage(role="user", content="Racconta."),
        ]
    )

    assert reply.model == MODEL
    assert reply.content == "Ciao, Oscar"
    assert reply.usage is not None
    assert reply.usage.input_tokens == 100
    assert reply.usage.cached_input_tokens == 64
    assert reply.usage.output_tokens == 20
    sent = generator.seen[0][0]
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
    assert generator.url == "https://ollama.com"
    assert generator.model == MODEL
    assert generator._headers() == {"Authorization": "Bearer hosted-key"}


def test_a_local_instance_sends_no_credential() -> None:
    assistant = OllamaAssistant(_config(base_url="http://127.0.0.1:11434/"))

    assert assistant._generator.url == "http://127.0.0.1:11434"
    assert assistant._generator._headers() == {}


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
    request = httpx.Request("POST", "https://ollama.com/api/chat")

    class Unreachable(FakeGenerator):
        async def run_async(self, messages, **kwargs):
            raise httpx.ConnectError("connection refused", request=request)

    assistant = OllamaAssistant(_config(), generator=Unreachable())

    with pytest.raises(AssistantUnavailableError):
        await assistant.chat([ChatMessage(role="user", content="x")])


async def test_a_refused_request_is_a_gateway_error() -> None:
    class Refused(FakeGenerator):
        async def run_async(self, messages, **kwargs):
            raise ResponseError("model not found", 404)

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


async def test_strict_structured_chat_returns_the_validated_object() -> None:
    generator = FakeGenerator('{"title": "1984", "year": 1949}')
    assistant = OllamaAssistant(_config(), generator=generator)

    result = await assistant.structured_chat(
        Book, [ChatMessage(role="user", content="Un libro.")]
    )

    assert result.value == Book(title="1984", year=1949)
    assert result.attempts == 1
    assert result.usage.input_tokens == 100
    assert generator.calls == 1


async def test_strict_structured_chat_refuses_a_fenced_answer() -> None:
    generator = FakeGenerator('```json\n{"title": "1984", "year": 1949}\n```')
    assistant = OllamaAssistant(_config(), generator=generator)

    with pytest.raises(AssistantProtocolError):
        await assistant.structured_chat(
            Book, [ChatMessage(role="user", content="Un libro.")]
        )


async def test_a_best_effort_attempt_strips_one_fence() -> None:
    generator = FakeGenerator('```json\n{"title": "1984", "year": 1949}\n```')
    assistant = OllamaAssistant(_config(), generator=generator)

    outcome = await assistant.structured_attempt(
        Book, [ChatMessage(role="user", content="Un libro.")]
    )

    assert outcome.value == Book(title="1984", year=1949)
    assert outcome.failure is None
    assert outcome.usage is not None
    assert outcome.usage.cached_input_tokens == 64


@pytest.mark.parametrize(
    ("text", "meta", "expected"),
    [
        ("not json at all", {}, StructuredFailure.PARSE),
        ('{"title": 1, "year": "x"}', {}, StructuredFailure.SCHEMA),
        ("{}", {}, StructuredFailure.SCHEMA),
        ("{}", {"finish_reason": "length"}, StructuredFailure.TRUNCATED),
        ("   ", {}, StructuredFailure.EMPTY),
    ],
)
async def test_a_best_effort_attempt_classifies_its_failure(
    text: str, meta: dict, expected: StructuredFailure
) -> None:
    assistant = OllamaAssistant(_config(), generator=FakeGenerator(text, meta=meta))

    outcome = await assistant.structured_attempt(
        Book, [ChatMessage(role="user", content="Un libro.")]
    )

    assert outcome.value is None
    assert outcome.failure is expected
    assert outcome.detail


async def test_best_effort_retries_with_feedback_and_sums_usage() -> None:
    generator = FakeGenerator(
        [
            '{"title": 1, "year": "x"}',
            '{"title": "1984", "year": 1949}',
            "unused",
        ]
    )
    assistant = OllamaAssistant(_config(), generator=generator)

    result = await assistant.structured_chat_best_effort(
        Book, [ChatMessage(role="user", content="Un libro.")], attempts=2
    )

    assert result.value == Book(title="1984", year=1949)
    assert result.attempts == 2
    assert result.usage.input_tokens == 200
    assert result.usage.cached_input_tokens == 128
    assert result.usage.output_tokens == 40
    second_messages = generator.seen[1][0]
    assert second_messages[0].role.value == "system"
    assert "JSON Schema" in second_messages[0].text
    assert second_messages[-2].role.value == "assistant"
    assert second_messages[-1].role.value == "user"
    assert "not valid" in second_messages[-1].text


async def test_best_effort_stops_after_the_attempt_budget() -> None:
    generator = FakeGenerator("not json")
    assistant = OllamaAssistant(_config(), generator=generator)

    with pytest.raises(AssistantProtocolError):
        await assistant.structured_chat_best_effort(
            Book, [ChatMessage(role="user", content="Un libro.")], attempts=2
        )

    assert generator.calls == 2


async def test_the_native_cached_count_is_kept() -> None:
    generator = FakeGenerator(
        '{"title": "1984", "year": 1949}',
        meta={
            "usage": {"prompt_tokens": 100, "completion_tokens": 20},
            "prompt_eval_cached_count": 64,
        },
    )
    assistant = OllamaAssistant(_config(), generator=generator)

    reply = await assistant.chat([ChatMessage(role="user", content="x")])

    assert reply.usage is not None
    assert reply.usage.cached_input_tokens == 64


def test_the_cached_count_survives_the_sdk_response_model() -> None:
    response = CachedChatResponse(
        model="gemma4:31b",
        message={"role": "assistant", "content": "x"},
        prompt_eval_cached_count=512,
    )

    assert response.model_dump()["prompt_eval_cached_count"] == 512
