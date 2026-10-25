from fastapi import HTTPException, status

from .schemas import AgentUsage, StructuredAttempt


class AssistantNotConfiguredError(HTTPException):
    """No provider is configured, so the application must not guess one."""

    def __init__(self) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="This instance has no assistant configured",
        )


class AssistantUnavailableError(HTTPException):
    """The provider could not be reached in time.

    A 503, not a 500: nothing in this application is broken.
    """

    def __init__(self, detail: str) -> None:
        super().__init__(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=detail,
        )


class AssistantProtocolError(HTTPException):
    """The provider answered something this application cannot use."""

    def __init__(self, detail: str) -> None:
        super().__init__(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=detail,
        )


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
