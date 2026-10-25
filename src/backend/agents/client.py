"""The runtime's assistant, built on Haystack's OpenAI-compatible generator.

Ollama exposes the OpenAI chat protocol at ``<base>/v1`` on both the local
daemon and the hosted service. Using Haystack's ``OpenAIChatGenerator`` keeps
the call inside a maintained component and leaves room for tools, streaming and
pipelines; it also accepts the API key explicitly instead of mutating the
process environment.

Structured output is provider-specific here. ``structured_chat`` relies on the
provider enforcing a JSON schema, which the local daemon does and Ollama Cloud
does not. ``structured_chat_best_effort`` is the Ollama Cloud workaround: the
schema is in a stable system prefix, fences are stripped, the result is
validated with Pydantic and a failed attempt is retried with feedback.
"""

from __future__ import annotations

import json
import re
from datetime import UTC, datetime
from time import perf_counter
from collections.abc import Sequence
from typing import Any, Protocol, TypeVar
from urllib.parse import urlparse

import openai
from haystack.components.generators.chat.openai import OpenAIChatGenerator
from haystack.dataclasses import ChatMessage as HaystackMessage
from haystack.utils import Secret
from pydantic import BaseModel, ValidationError

from ..config import OllamaConfig
from ..log import get_logger
from .exceptions import (
    AssistantProtocolError,
    AssistantUnavailableError,
    StructuredOutputError,
)
from .schemas import (
    AgentReply,
    AgentUsage,
    ChatMessage,
    StructuredAttempt,
    StructuredFailure,
    StructuredResult,
)

logger = get_logger(__name__)

# The local daemon ignores credentials; the OpenAI client still requires one.
LOCAL_PLACEHOLDER_KEY = "ollama"

FENCE = re.compile(r"^\s*```(?:json)?\s*(.*?)\s*```\s*$", re.DOTALL)

T = TypeVar("T", bound=BaseModel)


class ChatGenerator(Protocol):
    """The part of the Haystack generator this boundary uses."""

    async def run_async(
        self, messages: list[HaystackMessage], **kwargs: Any
    ) -> dict[str, list[HaystackMessage]]: ...

    async def close_async(self) -> None: ...


class Assistant(Protocol):
    """What a caller needs from a model, so a test can stand in for one."""

    async def chat(self, messages: Sequence[ChatMessage]) -> AgentReply: ...


class _TokenDetails(BaseModel):
    cached_tokens: int = 0


class _UsagePayload(BaseModel):
    prompt_tokens: int = 0
    completion_tokens: int = 0
    prompt_tokens_details: _TokenDetails | None = None


def _api_base_url(base_url: str) -> str:
    parsed = urlparse(base_url)
    if (
        parsed.scheme not in {"http", "https"}
        or not parsed.netloc
        or parsed.username
        or parsed.password
        or parsed.query
        or parsed.fragment
    ):
        raise AssistantProtocolError(
            "The Ollama address must be a plain http(s) URL without credentials"
        )
    cleaned = base_url.rstrip("/")
    return cleaned if cleaned.endswith("/v1") else cleaned + "/v1"


def _to_haystack(message: ChatMessage) -> HaystackMessage:
    if message.role == "system":
        return HaystackMessage.from_system(message.content)
    if message.role == "assistant":
        return HaystackMessage.from_assistant(message.content)
    return HaystackMessage.from_user(message.content)


def _usage_from_meta(meta: dict[str, Any]) -> AgentUsage | None:
    raw = meta.get("usage")
    if not isinstance(raw, dict):
        return None
    try:
        usage = _UsagePayload.model_validate(raw)
    except ValidationError:
        return None
    cached = (
        usage.prompt_tokens_details.cached_tokens if usage.prompt_tokens_details else 0
    )
    return AgentUsage(
        input_tokens=usage.prompt_tokens,
        cached_input_tokens=min(cached, usage.prompt_tokens),
        output_tokens=usage.completion_tokens,
    )


def _strip_fence(text: str) -> str:
    """Remove one markdown fence the model added around an otherwise JSON body."""
    match = FENCE.match(text)
    return match.group(1).strip() if match else text.strip()


def _schema_messages(
    model: type[BaseModel], messages: Sequence[ChatMessage]
) -> list[ChatMessage]:
    """Put the schema in one byte-stable system prefix, so retries hit the cache."""
    schema = json.dumps(
        model.model_json_schema(), sort_keys=True, separators=(",", ":")
    )
    instruction = (
        "Return only one JSON object that validates against this JSON Schema. "
        "Do not use markdown fences or add commentary.\n" + schema
    )
    system_parts = [message.content for message in messages if message.role == "system"]
    system_parts.append(instruction)
    return [ChatMessage(role="system", content="\n\n".join(system_parts))] + [
        message for message in messages if message.role != "system"
    ]


class OllamaAssistant:
    def __init__(
        self,
        config: OllamaConfig,
        *,
        generator: ChatGenerator | None = None,
    ) -> None:
        self._model = config.model
        self._generator = generator or OpenAIChatGenerator(
            api_key=Secret.from_token(
                config.api_key.get_secret_value()
                if config.api_key is not None
                else LOCAL_PLACEHOLDER_KEY
            ),
            model=config.model,
            api_base_url=_api_base_url(config.base_url),
            timeout=config.timeout_seconds,
            max_retries=0,
        )

    async def close(self) -> None:
        await self._generator.close_async()

    async def _generate(
        self,
        messages: list[HaystackMessage],
        generation_kwargs: dict[str, Any] | None = None,
    ) -> HaystackMessage:
        try:
            result = await self._generator.run_async(
                messages=messages,
                generation_kwargs=generation_kwargs or {},
            )
        except openai.APIConnectionError:
            raise AssistantUnavailableError(
                "The assistant could not reach Ollama"
            ) from None
        except openai.APIStatusError as error:
            raise AssistantProtocolError(
                f"Ollama refused the request ({error.status_code})"
            ) from None
        replies = result["replies"]
        if not replies:
            raise AssistantProtocolError("Ollama returned no answer")
        return replies[0]

    async def chat(self, messages: Sequence[ChatMessage]) -> AgentReply:
        reply = await self._generate([_to_haystack(message) for message in messages])
        model = reply.meta.get("model")
        return AgentReply(
            model=model if isinstance(model, str) and model else self._model,
            content=reply.text,
            usage=_usage_from_meta(reply.meta),
        )

    async def structured_chat(
        self,
        model: type[T],
        messages: Sequence[ChatMessage],
        *,
        generation_kwargs: dict[str, Any] | None = None,
    ) -> StructuredResult[T]:
        """Ask the provider to enforce a schema and refuse anything else."""
        started_at = datetime.now(UTC)
        started = perf_counter()
        try:
            reply = await self._generate(
                [_to_haystack(message) for message in messages],
                {"response_format": model, **(generation_kwargs or {})},
            )
        except ValidationError as error:
            raise AssistantProtocolError(
                f"Ollama did not return {model.__name__}: {error.errors()[0]['msg']}"
            ) from None
        try:
            value = model.model_validate_json(reply.text)
        except ValidationError as error:
            raise AssistantProtocolError(
                f"Ollama did not return {model.__name__}: {error.errors()[0]['msg']}"
            ) from None
        usage = _usage_from_meta(reply.meta) or AgentUsage()
        return StructuredResult(
            value=value,
            attempts=1,
            usage=usage,
            attempts_detail=[
                StructuredAttempt(
                    value=value,
                    usage=usage,
                    started_at=started_at,
                    duration_ms=int((perf_counter() - started) * 1000),
                )
            ],
        )

    async def structured_attempt(
        self,
        model: type[T],
        messages: Sequence[ChatMessage],
        *,
        generation_kwargs: dict[str, Any] | None = None,
    ) -> StructuredAttempt[T]:
        """One best-effort attempt, for the retry loop and the benchmark."""
        started_at = datetime.now(UTC)
        started = perf_counter()
        reply = await self._generate(
            [_to_haystack(message) for message in messages], generation_kwargs
        )
        usage = _usage_from_meta(reply.meta)
        raw = reply.text

        def finish(**kwargs: Any) -> StructuredAttempt[T]:
            return StructuredAttempt(
                raw=raw,
                usage=usage,
                started_at=started_at,
                duration_ms=int((perf_counter() - started) * 1000),
                **kwargs,
            )

        if reply.meta.get("finish_reason") == "length":
            return finish(
                failure=StructuredFailure.TRUNCATED,
                detail="the provider stopped at the token limit",
            )
        if not raw.strip():
            return finish(
                failure=StructuredFailure.EMPTY,
                detail="the provider returned no text",
            )
        body = _strip_fence(raw)
        try:
            value = model.model_validate_json(body)
        except ValidationError as error:
            first = error.errors()[0]
            failure = (
                StructuredFailure.PARSE
                if first["type"] == "json_invalid"
                else StructuredFailure.SCHEMA
            )
            return finish(failure=failure, detail=str(first["msg"]))
        return finish(value=value)

    async def structured_chat_best_effort(
        self,
        model: type[T],
        messages: Sequence[ChatMessage],
        *,
        attempts: int = 2,
        generation_kwargs: dict[str, Any] | None = None,
    ) -> StructuredResult[T]:
        """Ask for a schema-shaped answer, validate it and retry with feedback."""
        conversation = _schema_messages(model, messages)
        usage = AgentUsage()
        details: list[StructuredAttempt[T]] = []
        detail = "no attempt was made"
        for attempt in range(1, max(1, attempts) + 1):
            outcome = await self.structured_attempt(
                model, conversation, generation_kwargs=generation_kwargs
            )
            details.append(outcome)
            usage = usage.plus(outcome.usage or AgentUsage())
            if outcome.value is not None:
                return StructuredResult(
                    value=outcome.value,
                    attempts=attempt,
                    usage=usage,
                    attempts_detail=details,
                )
            detail = outcome.detail or str(outcome.failure)
            conversation = [
                *conversation,
                ChatMessage(role="assistant", content=outcome.raw or "(empty answer)"),
                ChatMessage(
                    role="user",
                    content=(
                        "That answer was not valid: "
                        f"{detail}. Return only one JSON object that matches the "
                        "schema, without markdown fences or commentary."
                    ),
                ),
            ]
        raise StructuredOutputError(
            f"Ollama did not return a valid {model.__name__} after "
            f"{max(1, attempts)} attempt(s): {detail}",
            attempts=details,
            usage=usage,
        )
