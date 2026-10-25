"""Turn agent domain errors into the API's JSON error shape.

The agents package knows a status code but not FastAPI, so one handler keeps the
mapping in the backend and applies it to failures raised by dependencies as well
as route bodies.
"""

from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from agents.exceptions import AssistantError


async def _handle_assistant_error(
    request: Request, error: AssistantError
) -> JSONResponse:
    return JSONResponse(
        status_code=error.status_code,
        content={"detail": error.detail},
    )


def register_agent_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AssistantError, _handle_assistant_error)
