"""The assistant's first surface: one admin call, no stored conversation.

This exists to prove the configured provider end to end. It deliberately has no
world context and no tools, so it cannot change content; those arrive with the
agent feature and their own permission checks.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends

from agents.client import Assistant
from agents.schemas import AgentReply, ChatRequest

from ..auth.dependencies import get_current_admin_user
from ..users.schemas import User
from .dependencies import get_assistant

router = APIRouter(prefix="/api/agents", tags=["agents"])


@router.post("/chat", response_model=AgentReply)
async def chat_route(
    payload: ChatRequest,
    _: User = Depends(get_current_admin_user),
    assistant: Assistant = Depends(get_assistant),
) -> AgentReply:
    return await assistant.chat(payload.messages)
