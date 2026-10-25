"""The runtime's assistant, built on Haystack's OpenAI-compatible generator.

Ollama exposes the OpenAI chat protocol at ``<base>/v1`` on both the local
daemon and the hosted service. Using Haystack's ``OpenAIChatGenerator`` keeps
the call inside a maintained component and leaves room for tools, streaming and
pipelines; it also accepts the API key explicitly instead of mutating the
process environment.

This slice carries no tools, conversation storage or permissions: those belong
to the agent feature, and none of them may leak into this boundary as free-form
arguments.
"""

from __future__ import annotations

from collections.abc import Sequence
from typing import Any, Protocol
from urllib.parse import urlparse

import openai
from haystack.components.generators.chat.openai import OpenAIChatGenerator
from haystack.dataclasses import ChatMessage as HaystackMessage
from haystack.utils import Secret

from ..config import OllamaConfig
from ..log import get_logger
from .exceptions import AssistantProtocolError, AssistantUnavailableError
from .schemas import AgentReply, ChatMessage

logger = get_logger(__name__)

# The local daemon ignores credentials; the OpenAI client still requires one.
LOCAL_PLACEHOLDER_KEY = "ollama"


class ChatGenerator(Protocol):
    """The part of the Haystack generator this boundary uses."""

    async def run_async(
        self, messages: list[HaystackMessage], **kwargs: Any
    ) -> dict[str, list[HaystackMessage]]: ...

    async def close_async(self) -> None: ...


class Assistant(Protocol):
    """What a caller needs from a model, so a test can stand in for one."""

    async def chat(self, messages: Sequence[ChatMessage]) -> AgentReply: ...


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

    async def chat(self, messages: Sequence[ChatMessage]) -> AgentReply:
        try:
            result = await self._generator.run_async(
                messages=[_to_haystack(message) for message in messages]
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
        reply = replies[0]
        model = reply.meta.get("model")
        return AgentReply(
            model=model if isinstance(model, str) and model else self._model,
            content=reply.text,
        )
