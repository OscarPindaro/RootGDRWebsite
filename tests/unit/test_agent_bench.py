"""The benchmark: first-attempt validity, recovery and cost averages."""

from __future__ import annotations

from datetime import UTC, datetime
from decimal import Decimal
from typing import Any

import pytest

from backend.agents.exceptions import StructuredOutputError
from backend.agents.schemas import (
    AgentUsage,
    ChatMessage,
    StructuredAttempt,
    StructuredFailure,
    StructuredResult,
)
from harness.agent.bench import CASES, Book, Encounter, Npc, run_bench

pytestmark = pytest.mark.unit

STARTED = datetime(2026, 10, 26, 9, tzinfo=UTC)
USAGE = AgentUsage(input_tokens=1_000, cached_input_tokens=0, output_tokens=100)


def _value(model: type) -> Any:
    return model.model_validate(
        {
            Book: {"title": "X", "year": 1},
            Encounter: {"name": "X", "level": 1, "creatures": ["goblin"]},
            Npc: {"name": "X", "reaction": "neutral"},
        }[model]
    )


class FakeAssistant:
    def __init__(self, retry_prompt: str | None = None) -> None:
        self.retry_prompt = retry_prompt
        self.calls = 0
        self.kwargs: list[dict] = []

    async def structured_chat_best_effort(
        self,
        model: type,
        messages: list[ChatMessage],
        *,
        attempts: int,
        generation_kwargs: dict | None = None,
    ) -> StructuredResult:
        self.calls += 1
        self.kwargs.append(generation_kwargs or {})
        prompt = messages[0].content
        success = StructuredAttempt(
            value=_value(model), usage=USAGE, started_at=STARTED, duration_ms=10
        )
        if prompt == self.retry_prompt:
            failed = StructuredAttempt(
                failure=StructuredFailure.SCHEMA,
                detail="bad",
                usage=USAGE,
                started_at=STARTED,
                duration_ms=10,
            )
            return StructuredResult(
                value=success.value,
                attempts=2,
                usage=USAGE.plus(USAGE),
                attempts_detail=[failed, success],
            )
        return StructuredResult(
            value=success.value,
            attempts=1,
            usage=USAGE,
            attempts_detail=[success],
        )


async def test_the_benchmark_reports_validity_recovery_and_cost() -> None:
    report = await run_bench(
        FakeAssistant("Dammi un libro classico."),
        "gemma4:31b",
        temperature=0.0,
        attempts=2,
        runs=1,
    )

    summary = report.summary
    assert len(report.requests) == len(CASES) == 12
    assert report.temperature == 0.0
    assert report.top_p == 0.95
    assert summary.attempts == 13
    assert summary.first_attempt_valid == 11
    assert summary.first_attempt_valid_rate == pytest.approx(11 / 12)
    assert summary.recovered == 1
    assert summary.recovery_rate == 1.0
    assert summary.request_success == 12
    assert summary.request_success_rate == 1.0
    # gemma4: 1000 input * 0.14 + 100 output * 0.40, per million, 13 attempts
    assert summary.total_cost_usd == Decimal("0.0023400")
    assert summary.avg_cost_per_attempt_usd == Decimal("0.0001800")
    assert summary.avg_cost_per_request_usd == Decimal("0.0001950")
    assert summary.avg_cost_per_success_usd == Decimal("0.0001950")
    failures = [row for row in report.attempts if row.failure is not None]
    assert [(row.case, row.attempt, row.failure) for row in failures] == [
        ("book", 1, "schema")
    ]


async def test_a_request_that_exhausts_its_attempts_is_still_measured() -> None:
    class Exhausted(FakeAssistant):
        async def structured_chat_best_effort(
            self,
            model: type,
            messages: list[ChatMessage],
            *,
            attempts: int,
            generation_kwargs: dict | None = None,
        ) -> StructuredResult:
            if messages[0].content != "Dammi un libro classico.":
                return await super().structured_chat_best_effort(
                    model,
                    messages,
                    attempts=attempts,
                    generation_kwargs=generation_kwargs,
                )
            raise StructuredOutputError(
                "give up",
                attempts=[
                    StructuredAttempt(
                        failure=StructuredFailure.PARSE,
                        detail="not json",
                        usage=USAGE,
                        started_at=STARTED,
                        duration_ms=10,
                    ),
                    StructuredAttempt(
                        failure=StructuredFailure.PARSE,
                        detail="not json",
                        usage=USAGE,
                        started_at=STARTED,
                        duration_ms=10,
                    ),
                ],
                usage=USAGE.plus(USAGE),
            )

    report = await run_bench(
        Exhausted(), "gemma4:31b", temperature=0.0, attempts=2, runs=1
    )

    summary = report.summary
    assert summary.request_success == 11
    assert summary.first_attempt_valid == 11
    assert summary.attempts == 13
    assert summary.recovered == 0
    assert summary.recovery_rate == 0.0
    failed = [row for row in report.requests if not row.success]
    assert len(failed) == 1
    assert failed[0].attempts == 2
