"""The configured assistant, refused when no provider is set.

Configuration comes from the application settings rather than from the request:
a caller cannot choose the endpoint or the model, and a deployment without
``agents.ollama`` answers with a clear refusal instead of a guessed default.
"""

from __future__ import annotations

from collections.abc import AsyncGenerator

from fastapi import Depends

from agents.client import Assistant, OllamaAssistant
from agents.exceptions import AssistantNotConfiguredError

from ..config import AppConfig, get_app_config


async def get_assistant(
    config: AppConfig = Depends(get_app_config),
) -> AsyncGenerator[Assistant, None]:
    ollama = config.agents.ollama
    if ollama is None:
        raise AssistantNotConfiguredError()
    assistant = OllamaAssistant(ollama)
    try:
        yield assistant
    finally:
        await assistant.close()
