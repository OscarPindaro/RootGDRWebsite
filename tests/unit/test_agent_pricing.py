"""Dated cloud rates: cache math, peak windows and unknown models."""

from __future__ import annotations

from datetime import UTC, datetime
from decimal import Decimal

import pytest

from backend.agents.schemas import AgentUsage
from harness.agent.pricing import estimate_cost, is_off_peak, price_at

pytestmark = pytest.mark.unit


def test_cached_input_is_billed_at_the_cached_rate() -> None:
    usage = AgentUsage(
        input_tokens=1_000_000, cached_input_tokens=400_000, output_tokens=500_000
    )

    cost = estimate_cost("gemma4:31b", usage, datetime(2026, 10, 26, 9, tzinfo=UTC))

    # 600k uncached * 0.14 + 400k cached * 0.05 + 500k output * 0.40, per million
    assert cost == Decimal("0.304000")


def test_cached_tokens_never_exceed_the_input() -> None:
    usage = AgentUsage(input_tokens=10, cached_input_tokens=50, output_tokens=0)

    cost = estimate_cost("gemma4:31b", usage, datetime(2026, 10, 26, 9, tzinfo=UTC))

    assert cost == Decimal("0.0000005")


def test_peak_is_weekdays_between_noon_and_six_utc() -> None:
    monday_noon = datetime(2026, 10, 26, 12, tzinfo=UTC)
    monday_evening = datetime(2026, 10, 26, 18, tzinfo=UTC)
    monday_morning = datetime(2026, 10, 26, 11, tzinfo=UTC)
    sunday_afternoon = datetime(2026, 10, 25, 15, tzinfo=UTC)

    assert not is_off_peak(monday_noon)
    assert is_off_peak(monday_evening)
    assert is_off_peak(monday_morning)
    assert is_off_peak(sunday_afternoon)


def test_a_model_with_an_off_peak_row_uses_it() -> None:
    usage = AgentUsage(input_tokens=1_000_000, output_tokens=1_000_000)
    monday_peak = datetime(2026, 10, 26, 13, tzinfo=UTC)
    monday_off_peak = datetime(2026, 10, 26, 20, tzinfo=UTC)

    peak = estimate_cost("deepseek-v4.1-flash", usage, monday_peak)
    off_peak = estimate_cost("deepseek-v4.1-flash", usage, monday_off_peak)

    assert peak == Decimal("1.50")
    assert off_peak == Decimal("0.75")


def test_an_unrecorded_model_fails_loudly() -> None:
    with pytest.raises(KeyError, match="No recorded price"):
        price_at("unknown-model", datetime(2026, 10, 26, 9, tzinfo=UTC))
