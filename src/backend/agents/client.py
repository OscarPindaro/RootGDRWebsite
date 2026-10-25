"""The runtime's assistant, built on Haystack's Ollama chat generator.

The provider is Ollama on its native API, through ``OllamaChatGenerator``. That
component takes no credential, and the Ollama SDK reads ``OLLAMA_API_KEY`` from
the process environment; a small subclass injects an explicit key instead, so
different agents can later use different credentials without global state.

Structured output is provider-specific here. ``structured_chat`` relies on the
provider enforcing a JSON schema, which the local daemon does and Ollama Cloud
does not. ``structured_chat_best_effort`` is the Ollama Cloud workaround: the
schema is in a stable system prefix, fences are stripped, the result is
validated with Pydantic and a failed attempt is retried with feedback.
"""

from __future__ import annotations

import json
import re
from collections.abc import Sequence
from datetime import UTC, datetime
from time import perf_counter
from typing import Any, Protocol, TypeVar
from urllib.parse import urlparse

import httpx
from haystack.dataclasses import ChatMessage as HaystackMessage
from haystack_integrations.components.generators.ollama import OllamaChatGenerator
from ollama import AsyncClient, ChatResponse, Client, ResponseError
from pydantic import BaseModel, SecretStr, ValidationError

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


class CachedChatResponse(ChatResponse):
    """The SDK response plus the cached-prompt count it does not declare.

    Ollama returns ``prompt_eval_cached_count``; the 0.6.3 SDK model omits the
    field, so ``model_dump()`` drops it before Haystack sees the metadata.
    """

    prompt_eval_cached_count: int | None = None


class _CachedRequestMixin:
    def _swap(self, cls: type) -> type:
        return CachedChatResponse if cls is ChatResponse else cls


class CachedClient(_CachedRequestMixin, Client):
    def _request(self, cls, *args, **kwargs):
        return super()._request(self._swap(cls), *args, **kwargs)


class CachedAsyncClient(_CachedRequestMixin, AsyncClient):
    async def _request(self, cls, *args, **kwargs):
        return await super()._request(self._swap(cls), *args, **kwargs)


class CloudOllamaChatGenerator(OllamaChatGenerator):
    """The integration's generator with an explicit bearer credential.

    ``OllamaChatGenerator`` builds ``ollama.Client(host, timeout)``, and the SDK
    reads the key from the environment. Overriding the warm-up methods keeps one
    key per generator instead of one per process.
    """

    def __init__(self, *, api_key: SecretStr | None = None, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._api_key = api_key

    def _headers(self) -> dict[str, str]:
        if self._api_key is None:
            return {}
        return {"Authorization": "Bearer " + self._api_key.get_secret_value()}

    def warm_up(self) -> None:
        if self._client is None:  # noqa: SLF001 - inherited lifecycle.
            self._client = CachedClient(  # noqa: SLF001
                host=self.url, timeout=self.timeout, headers=self._headers()
            )

    async def warm_up_async(self) -> None:
        if self._async_client is None:  # noqa: SLF001 - inherited lifecycle.
            self._async_client = CachedAsyncClient(  # noqa: SLF001
                host=self.url, timeout=self.timeout, headers=self._headers()
            )


def _base_url(base_url: str) -> str:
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
    return base_url.rstrip("/")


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
    # The native response keeps prompt_eval_cached_count beside the mapped usage.
    native_cached = meta.get("prompt_eval_cached_count")
    if not cached and isinstance(native_cached, int):
        cached = native_cached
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
        self._config = config
        self._injected = generator
        self._generator = generator or self._build_generator()

    def _build_generator(
        self, response_format: type[BaseModel] | None = None
    ) -> CloudOllamaChatGenerator:
        return CloudOllamaChatGenerator(
            api_key=self._config.api_key,
            model=self._config.model,
            url=_base_url(self._config.base_url),
            timeout=self._config.timeout_seconds,
            max_retries=0,
            response_format=(
                response_format.model_json_schema() if response_format else None
            ),
        )

    async def close(self) -> None:
        await self._generator.close_async()

    async def _generate(
        self,
        messages: list[HaystackMessage],
        generation_kwargs: dict[str, Any] | None = None,
        *,
        generator: ChatGenerator | None = None,
    ) -> HaystackMessage:
        chosen = generator or self._generator
        try:
            result = await chosen.run_async(
                messages=messages,
                generation_kwargs=generation_kwargs or {},
            )
        except ResponseError as error:
            raise AssistantProtocolError(
                f"Ollama refused the request ({error.status_code})"
            ) from None
        except ConnectionError, TimeoutError, httpx.HTTPError:
            raise AssistantUnavailableError(
                "The assistant could not reach Ollama"
            ) from None
        replies = result["replies"]
        if not replies:
            raise AssistantProtocolError("Ollama returned no answer")
        return replies[0]

    async def chat(self, messages: Sequence[ChatMessage]) -> AgentReply:
        reply = await self._generate([_to_haystack(message) for message in messages])
        model = reply.meta.get("model")
        return AgentReply(
            model=model if isinstance(model, str) and model else self._config.model,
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
        generator = (
            self._injected
            if self._injected is not None
            else self._build_generator(response_format=model)
        )
        try:
            reply = await self._generate(
                [_to_haystack(message) for message in messages],
                generation_kwargs,
                generator=generator,
            )
        finally:
            if generator is not self._injected:
                await generator.close_async()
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
