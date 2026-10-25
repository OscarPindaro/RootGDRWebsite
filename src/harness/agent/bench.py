"""A small structured-output benchmark for the configured Ollama model.

It measures the best-effort wrapper, not a synthetic call: the same schema
prefix, fence stripping, validation and retry-with-feedback the product uses.
First-attempt validity is the unbiased reliability number; recovery is what the
retry buys. Cost is an estimate from the dated rate table, because the provider
reports tokens per call but only account-wide USD after the fact.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime
from decimal import Decimal
from enum import StrEnum
from typing import Any, Protocol

from pydantic import BaseModel, ConfigDict, Field

from backend.agents.exceptions import StructuredOutputError
from backend.agents.schemas import AgentUsage, ChatMessage, StructuredResult
from harness.agent.pricing import PRICE_AS_OF, PRICE_SOURCE, estimate_cost


class Book(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str
    year: int


class Encounter(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str
    level: int
    creatures: list[str]
    location: str | None = None


class Reaction(StrEnum):
    FRIENDLY = "friendly"
    NEUTRAL = "neutral"
    HOSTILE = "hostile"


class Npc(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str
    reaction: Reaction
    faction: str | None = None


@dataclass(frozen=True)
class Case:
    name: str
    schema: type[BaseModel]
    prompt: str


CASES: tuple[Case, ...] = (
    Case("book", Book, "Dammi un libro classico."),
    Case("book", Book, "Inventa un manuale per una campagna fantasy."),
    Case("book", Book, "Un romanzo italiano del Novecento."),
    Case("book", Book, "Un saggio sull'ecologia."),
    Case(
        "encounter", Encounter, "Inventa un incontro boschivo per quattro avventurieri."
    ),
    Case("encounter", Encounter, "Un incontro in una cripta."),
    Case("encounter", Encounter, "Un inseguimento notturno."),
    Case("encounter", Encounter, "Una guardia su un ponte."),
    Case("npc", Npc, "Inventa un locandiere diffidente."),
    Case("npc", Npc, "Un capitano delle guardie fedele."),
    Case("npc", Npc, "Un mercante amichevole."),
    Case("npc", Npc, "Un eremita ostile."),
)


class StructuredAssistant(Protocol):
    async def structured_chat_best_effort(
        self,
        model: type[BaseModel],
        messages: Sequence[ChatMessage],
        *,
        attempts: int,
        generation_kwargs: dict[str, Any] | None = None,
    ) -> StructuredResult[BaseModel]: ...


class AttemptRow(BaseModel):
    case: str
    prompt: str
    attempt: int = Field(ge=1)
    failure: str | None = None
    detail: str | None = None
    started_at: datetime
    duration_ms: int | None = None
    input_tokens: int = 0
    cached_input_tokens: int = 0
    output_tokens: int = 0
    cost_usd: Decimal


class RequestRow(BaseModel):
    case: str
    prompt: str
    success: bool
    attempts: int = Field(ge=1)
    usage: AgentUsage
    cost_usd: Decimal


class Summary(BaseModel):
    requests: int
    attempts: int
    first_attempt_valid: int
    first_attempt_valid_rate: float
    recovered: int
    recovery_rate: float | None
    request_success: int
    request_success_rate: float
    input_tokens: int
    cached_input_tokens: int
    output_tokens: int
    total_cost_usd: Decimal
    avg_cost_per_request_usd: Decimal
    avg_cost_per_attempt_usd: Decimal
    avg_cost_per_success_usd: Decimal | None


class BenchReport(BaseModel):
    model: str
    temperature: float
    top_p: float
    attempts_per_request: int
    runs: int
    price_as_of: date
    price_source: str
    started_at: datetime
    finished_at: datetime
    summary: Summary
    requests: list[RequestRow]
    attempts: list[AttemptRow]


async def run_bench(
    assistant: StructuredAssistant,
    model: str,
    *,
    temperature: float = 1.0,
    top_p: float = 0.95,
    attempts: int = 2,
    runs: int = 3,
    on_progress: Callable[[RequestRow], None] | None = None,
) -> BenchReport:
    started_at = datetime.now(UTC)
    request_rows: list[RequestRow] = []
    attempt_rows: list[AttemptRow] = []

    for _ in range(runs):
        for case in CASES:
            try:
                result: StructuredResult[
                    BaseModel
                ] = await assistant.structured_chat_best_effort(
                    case.schema,
                    [ChatMessage(role="user", content=case.prompt)],
                    attempts=attempts,
                    generation_kwargs={"temperature": temperature},
                )
                outcomes = result.attempts_detail
                success = True
            except StructuredOutputError as error:
                outcomes = error.attempts
                success = False

            usage = AgentUsage()
            cost = Decimal(0)
            for index, outcome in enumerate(outcomes, start=1):
                attempt_usage = outcome.usage or AgentUsage()
                at = outcome.started_at or datetime.now(UTC)
                attempt_cost = estimate_cost(model, attempt_usage, at)
                usage = usage.plus(attempt_usage)
                cost += attempt_cost
                attempt_rows.append(
                    AttemptRow(
                        case=case.name,
                        prompt=case.prompt,
                        attempt=index,
                        failure=str(outcome.failure) if outcome.failure else None,
                        detail=outcome.detail,
                        started_at=at,
                        duration_ms=outcome.duration_ms,
                        input_tokens=attempt_usage.input_tokens,
                        cached_input_tokens=attempt_usage.cached_input_tokens,
                        output_tokens=attempt_usage.output_tokens,
                        cost_usd=attempt_cost,
                    )
                )
            request_row = RequestRow(
                case=case.name,
                prompt=case.prompt,
                success=success,
                attempts=max(1, len(outcomes)),
                usage=usage,
                cost_usd=cost,
            )
            request_rows.append(request_row)
            if on_progress is not None:
                on_progress(request_row)

    return BenchReport(
        model=model,
        temperature=temperature,
        top_p=top_p,
        attempts_per_request=attempts,
        runs=runs,
        price_as_of=PRICE_AS_OF,
        price_source=PRICE_SOURCE,
        started_at=started_at,
        finished_at=datetime.now(UTC),
        summary=_summary(request_rows, attempt_rows),
        requests=request_rows,
        attempts=attempt_rows,
    )


def _summary(requests: Sequence[RequestRow], attempts: Sequence[AttemptRow]) -> Summary:
    total = len(requests)
    successes = sum(1 for request in requests if request.success)
    first_valid = sum(
        1 for attempt in attempts if attempt.attempt == 1 and attempt.failure is None
    )
    first_failures = total - first_valid
    recovered = sum(
        1 for request in requests if request.success and request.attempts > 1
    )
    total_cost = sum((request.cost_usd for request in requests), Decimal(0))
    total_attempts = len(attempts)
    return Summary(
        requests=total,
        attempts=total_attempts,
        first_attempt_valid=first_valid,
        first_attempt_valid_rate=first_valid / total if total else 0.0,
        recovered=recovered,
        recovery_rate=recovered / first_failures if first_failures else None,
        request_success=successes,
        request_success_rate=successes / total if total else 0.0,
        input_tokens=sum(attempt.input_tokens for attempt in attempts),
        cached_input_tokens=sum(attempt.cached_input_tokens for attempt in attempts),
        output_tokens=sum(attempt.output_tokens for attempt in attempts),
        total_cost_usd=total_cost,
        avg_cost_per_request_usd=total_cost / total if total else Decimal(0),
        avg_cost_per_attempt_usd=total_cost / total_attempts
        if total_attempts
        else Decimal(0),
        avg_cost_per_success_usd=total_cost / successes if successes else None,
    )
