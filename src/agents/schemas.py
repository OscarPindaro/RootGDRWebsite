"""Typed messages, replies and structured attempts at the assistant boundary.

Haystack's chat messages are the transport format; these models are what the
application exposes. Provider-specific quirks stay in the provider client, so a
future adapter does not inherit Ollama's best-effort workaround.
"""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, ConfigDict, Field

T = TypeVar("T", bound=BaseModel)


class ChatMessage(BaseModel):
    """One turn sent to the model."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["system", "user", "assistant"]
    content: str = Field(min_length=1)


class ChatRequest(BaseModel):
    """A bounded conversation for a single call, with no stored history yet."""

    model_config = ConfigDict(extra="forbid")

    messages: list[ChatMessage] = Field(min_length=1, max_length=50)


class AgentUsage(BaseModel):
    """Token accounting reported by the provider for one call."""

    model_config = ConfigDict(extra="forbid")

    input_tokens: int = Field(default=0, ge=0)
    cached_input_tokens: int = Field(default=0, ge=0)
    output_tokens: int = Field(default=0, ge=0)

    def plus(self, other: AgentUsage) -> AgentUsage:
        return AgentUsage(
            input_tokens=self.input_tokens + other.input_tokens,
            cached_input_tokens=self.cached_input_tokens + other.cached_input_tokens,
            output_tokens=self.output_tokens + other.output_tokens,
        )


class AgentReply(BaseModel):
    """What the application keeps from one model answer."""

    model_config = ConfigDict(extra="forbid")

    model: str
    content: str
    usage: AgentUsage | None = None


class StructuredFailure(StrEnum):
    """Why one attempt did not produce a validated object."""

    EMPTY = "empty"
    TRUNCATED = "truncated"
    PARSE = "parse"
    SCHEMA = "schema"


class StructuredAttempt(BaseModel, Generic[T]):
    """One model call that tried to produce a validated object."""

    model_config = ConfigDict(extra="forbid")

    value: T | None = None
    failure: StructuredFailure | None = None
    detail: str | None = None
    raw: str = ""
    usage: AgentUsage | None = None
    started_at: datetime | None = None
    duration_ms: int | None = Field(default=None, ge=0)


class StructuredResult(BaseModel, Generic[T]):
    """A validated object, with what it took to get it."""

    model_config = ConfigDict(extra="forbid")

    value: T
    attempts: int = Field(ge=1)
    usage: AgentUsage
    attempts_detail: list[StructuredAttempt[T]] = Field(default_factory=list)
