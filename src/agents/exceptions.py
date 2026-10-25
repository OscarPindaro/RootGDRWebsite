"""Domain errors raised by the agents package.

These carry no HTTP dependency. The backend maps ``status_code`` onto its JSON
error response, so an agent failure looks the same as any other API failure.
"""

from __future__ import annotations

from .schemas import AgentUsage, StructuredAttempt


class AssistantError(Exception):
    """Base for failures the caller can show to a reader."""

    status_code = 500

    def __init__(self, detail: str) -> None:
        super().__init__(detail)
        self.detail = detail


class AssistantNotConfiguredError(AssistantError):
    """No provider is configured, so the application must not guess one."""

    status_code = 503

    def __init__(self) -> None:
        super().__init__("This instance has no assistant configured")


class AssistantUnavailableError(AssistantError):
    """The provider could not be reached in time.

    A 503, not a 500: nothing in this application is broken.
    """

    status_code = 503


class AssistantProtocolError(AssistantError):
    """The provider answered something this application cannot use."""

    status_code = 502


class StructuredOutputError(AssistantProtocolError):
    """The model exhausted its attempts without producing the requested object.

    The attempts are kept so a measurement can report what each call cost and
    why it failed, instead of only the final message.
    """

    def __init__(
        self,
        detail: str,
        *,
        attempts: list[StructuredAttempt],
        usage: AgentUsage,
    ) -> None:
        super().__init__(detail)
        self.attempts = attempts
        self.usage = usage
