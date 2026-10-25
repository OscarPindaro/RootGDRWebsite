"""Assistant harness — `harness agent ...`.

A single call against the configured provider, for checking the transport
without a browser or a login. It reads the same ``agents.ollama`` configuration
as the application and stores nothing.
"""

from __future__ import annotations

import asyncio
from typing import Annotated

import typer
from fastapi import HTTPException
from rich.console import Console

from backend.agents.client import OllamaAssistant
from backend.agents.schemas import AgentReply, ChatMessage
from backend.config import get_app_config

console = Console(stderr=True)
agent_app = typer.Typer(no_args_is_help=True, help="Ask the configured assistant.")


async def _ask(question: str, system: str | None) -> AgentReply:
    config = get_app_config()
    ollama = config.agents.ollama
    if ollama is None:
        raise typer.BadParameter(
            "No assistant configured: set agents.ollama in config.yaml or "
            "AGENTS__OLLAMA__* in .env"
        )
    messages = []
    if system:
        messages.append(ChatMessage(role="system", content=system))
    messages.append(ChatMessage(role="user", content=question))
    assistant = OllamaAssistant(ollama)
    try:
        reply = await assistant.chat(messages)
    finally:
        await assistant.close()
    return reply


def register_commands(app: typer.Typer) -> None:
    @agent_app.command(name="ask")
    def ask(
        question: Annotated[str, typer.Argument(help="The question to send.")],
        system: Annotated[
            str | None,
            typer.Option("--system", help="Optional system instruction."),
        ] = None,
        as_json: Annotated[
            bool, typer.Option("--json", help="Print model and content as JSON.")
        ] = False,
    ) -> None:
        """Send one question and print the answer."""
        try:
            reply = asyncio.run(_ask(question, system))
        except HTTPException as error:
            console.print(f"[bold red]{error.detail}[/bold red]")
            raise typer.Exit(code=1) from None
        if as_json:
            print(reply.model_dump_json())
        else:
            print(reply.content)

    app.add_typer(agent_app, name="agent")
