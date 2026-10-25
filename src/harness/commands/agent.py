"""Assistant harness — `harness agent ...`.

Calls against the configured provider, for checking the transport without a
browser or a login. The chat command keeps the conversation in memory only; the
application stores nothing yet.
"""

from __future__ import annotations

import asyncio
import sys
from typing import Annotated

import typer
from fastapi import HTTPException
from rich.console import Console

from backend.agents.client import OllamaAssistant
from backend.agents.schemas import AgentReply, ChatMessage
from backend.config import OllamaConfig, get_app_config

console = Console(stderr=True)
agent_app = typer.Typer(no_args_is_help=True, help="Ask the configured assistant.")


def _configured() -> OllamaConfig:
    ollama = get_app_config().agents.ollama
    if ollama is None:
        console.print(
            "[bold red]No assistant configured: set agents.ollama in config.yaml "
            "or AGENTS__OLLAMA__* in .env[/bold red]"
        )
        raise typer.Exit(code=1)
    return ollama


def _history(system: str | None) -> list[ChatMessage]:
    return [ChatMessage(role="system", content=system)] if system else []


async def _ask(ollama: OllamaConfig, question: str, system: str | None) -> AgentReply:
    assistant = OllamaAssistant(ollama)
    try:
        return await assistant.chat(
            [*_history(system), ChatMessage(role="user", content=question)]
        )
    finally:
        await assistant.close()


async def _chat(ollama: OllamaConfig, system: str | None, as_json: bool) -> None:
    messages = _history(system)
    assistant = OllamaAssistant(ollama)
    interactive = sys.stdin.isatty()
    try:
        while True:
            try:
                line = await asyncio.to_thread(input, "> " if interactive else "")
            except EOFError:
                if interactive:
                    print()
                break
            text = line.strip()
            if not text:
                continue
            if text in {"exit", "quit", "/exit"}:
                break
            if text == "/reset":
                messages = _history(system)
                console.print("[dim]Conversation cleared.[/dim]")
                continue
            turns = [*messages, ChatMessage(role="user", content=text)]
            try:
                reply = await assistant.chat(turns)
            except HTTPException as error:
                console.print(f"[bold red]{error.detail}[/bold red]")
                continue
            print(reply.model_dump_json() if as_json else reply.content)
            messages = [
                *turns,
                ChatMessage(role="assistant", content=reply.content),
            ]
    finally:
        await assistant.close()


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
        ollama = _configured()
        try:
            reply = asyncio.run(_ask(ollama, question, system))
        except HTTPException as error:
            console.print(f"[bold red]{error.detail}[/bold red]")
            raise typer.Exit(code=1) from None
        print(reply.model_dump_json() if as_json else reply.content)

    @agent_app.command(name="chat")
    def chat(
        system: Annotated[
            str | None,
            typer.Option("--system", help="Optional system instruction."),
        ] = None,
        as_json: Annotated[
            bool, typer.Option("--json", help="Print each answer as JSON.")
        ] = False,
    ) -> None:
        """Talk to the assistant. 'exit' ends it; '/reset' clears the history."""
        ollama = _configured()
        asyncio.run(_chat(ollama, system, as_json))

    app.add_typer(agent_app, name="agent")
