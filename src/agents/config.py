"""Configuration owned by the agents package.

The backend embeds these models in ``AppConfig``; the agents package does not
import the backend. The key is a plain secret, so it can be supplied through
``AGENTS__OLLAMA__API_KEY`` or a YAML value.
"""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field, SecretStr


class OllamaConfig(BaseModel):
    """One Ollama endpoint an agent may use.

    ``api_key`` is only needed for the hosted service; a local daemon ignores
    it. ``model`` is the API name, which for cloud models differs from the
    ``:cloud`` spelling used by the command line.
    """

    base_url: str = Field(
        default="http://127.0.0.1:11434",
        description="Ollama API base URL, reached from the application host.",
    )
    model: str = Field(min_length=1, description="Model ID sent to the provider.")
    timeout_seconds: float = Field(
        default=120.0,
        gt=0,
        le=600,
        description="Whole-answer timeout; loading a model can take a minute.",
    )
    api_key: SecretStr | None = Field(
        default=None, description="Hosted Ollama key, from AGENTS__OLLAMA__API_KEY."
    )


class AgentsConfig(BaseModel):
    """Model providers available to the in-app assistant.

    Absent provider configuration means the assistant is disabled: the API
    refuses the call instead of guessing an endpoint.
    """

    ollama: Optional[OllamaConfig] = None
