"""Typed messages and replies at the assistant boundary.

Haystack's chat messages are the transport format; these models are what the
application exposes. Keeping them separate means a provider swap does not
change the API, and an unexpected reply shape is a protocol error rather than a
half-read dictionary.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ChatMessage(BaseModel):
    """One turn sent to the model."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["system", "user", "assistant"]
    content: str = Field(min_length=1)


class ChatRequest(BaseModel):
    """A bounded conversation for a single call, with no stored history yet."""

    model_config = ConfigDict(extra="forbid")

    messages: list[ChatMessage] = Field(min_length=1, max_length=50)


class AgentReply(BaseModel):
    """What the application keeps from one model answer."""

    model_config = ConfigDict(extra="forbid")

    model: str
    content: str
