"""Published Ollama Cloud token rates, as a dated snapshot.

There is no pricing API: ``/api/pricing`` returns 404 and ``/api/usage`` reports
account-wide spend after the fact. The benchmark multiplies the tokens the
provider returns by these rates and labels the result an estimate.

Off-peak applies outside 12:00-18:00 UTC on weekdays and all day at weekends.
Only models with a published off-peak row get the discount.
"""

from __future__ import annotations

from datetime import UTC, date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from backend.agents.schemas import AgentUsage

PER_MILLION = Decimal(1_000_000)


class TokenPrice(BaseModel):
    """One published row, in USD per million tokens."""

    input_usd: Decimal = Field(ge=0)
    cached_input_usd: Decimal | None = Field(default=None, ge=0)
    output_usd: Decimal = Field(ge=0)

    def cost(self, usage: AgentUsage) -> Decimal:
        cached = min(usage.cached_input_tokens, usage.input_tokens)
        cached_rate = (
            self.cached_input_usd
            if self.cached_input_usd is not None
            else self.input_usd
        )
        return (
            Decimal(usage.input_tokens - cached) * self.input_usd
            + Decimal(cached) * cached_rate
            + Decimal(usage.output_tokens) * self.output_usd
        ) / PER_MILLION


class ModelPrice(BaseModel):
    peak: TokenPrice
    off_peak: TokenPrice | None = None


PRICE_AS_OF = date(2026, 10, 25)
PRICE_SOURCE = "https://ollama.com/pricing"

PRICES: dict[str, ModelPrice] = {
    "gemma4:31b": ModelPrice(
        peak=TokenPrice(
            input_usd=Decimal("0.14"),
            cached_input_usd=Decimal("0.05"),
            output_usd=Decimal("0.40"),
        )
    ),
    "gpt-oss:20b": ModelPrice(
        peak=TokenPrice(
            input_usd=Decimal("0.07"),
            cached_input_usd=Decimal("0.035"),
            output_usd=Decimal("0.30"),
        )
    ),
    "gpt-oss:120b": ModelPrice(
        peak=TokenPrice(
            input_usd=Decimal("0.15"),
            cached_input_usd=Decimal("0.014"),
            output_usd=Decimal("0.60"),
        )
    ),
    "deepseek-v4.1-flash": ModelPrice(
        peak=TokenPrice(
            input_usd=Decimal("0.30"),
            cached_input_usd=Decimal("0.006"),
            output_usd=Decimal("1.20"),
        ),
        off_peak=TokenPrice(
            input_usd=Decimal("0.15"),
            cached_input_usd=Decimal("0.003"),
            output_usd=Decimal("0.60"),
        ),
    ),
    "deepseek-v4-pro": ModelPrice(
        peak=TokenPrice(
            input_usd=Decimal("1.32"),
            cached_input_usd=Decimal("0.044"),
            output_usd=Decimal("3.96"),
        ),
        off_peak=TokenPrice(
            input_usd=Decimal("0.66"),
            cached_input_usd=Decimal("0.022"),
            output_usd=Decimal("1.98"),
        ),
    ),
}


def is_off_peak(at: datetime) -> bool:
    moment = at.astimezone(UTC)
    return moment.weekday() >= 5 or moment.hour < 12 or moment.hour >= 18


def price_at(model: str, at: datetime) -> TokenPrice:
    try:
        price = PRICES[model]
    except KeyError:
        raise KeyError(
            f"No recorded price for {model!r}; add it to harness/agent/pricing.py"
        ) from None
    if price.off_peak is not None and is_off_peak(at):
        return price.off_peak
    return price.peak


def estimate_cost(model: str, usage: AgentUsage, at: datetime) -> Decimal:
    return price_at(model, at).cost(usage)
