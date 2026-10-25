"""Assistant harness — `harness agent ...`.

Calls against the configured provider, for checking the transport without a
browser or a login. The chat command keeps the conversation in memory only; the
application stores nothing yet.
"""

from __future__ import annotations

import asyncio
import sys
from collections.abc import Callable
from typing import Annotated

import typer
from fastapi import HTTPException
from rich.console import Console

from agents.client import OllamaAssistant
from agents.schemas import AgentReply, ChatMessage
from agents.config import OllamaConfig
from backend.config import get_app_config
from harness.agent.bench import BenchReport, RequestRow, run_bench
from harness.artifacts import ArtifactKind, create_run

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


async def _bench(
    ollama: OllamaConfig,
    *,
    temperature: float,
    top_p: float,
    attempts: int,
    runs: int,
    on_progress: Callable[[RequestRow], None] | None,
) -> BenchReport:
    assistant = OllamaAssistant(ollama)
    try:
        return await run_bench(
            assistant,
            ollama.model,
            temperature=temperature,
            top_p=top_p,
            attempts=attempts,
            runs=runs,
            on_progress=on_progress,
        )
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

    @agent_app.command(name="bench")
    def bench(
        runs: Annotated[
            int, typer.Option(min=1, max=10, help="Repetitions of the whole suite.")
        ] = 3,
        attempts: Annotated[
            int, typer.Option(min=1, max=5, help="Attempts per request.")
        ] = 2,
        model: Annotated[
            str | None, typer.Option(help="Override the configured model.")
        ] = None,
        temperature: Annotated[float, typer.Option(min=0.0, max=2.0)] = 1.0,
        top_p: Annotated[float, typer.Option("--top-p", min=0.0, max=1.0)] = 0.95,
        live: Annotated[
            bool,
            typer.Option(
                "--live", help="Actually call the provider and spend credits."
            ),
        ] = False,
    ) -> None:
        """Measure structured-output failures, retries and estimated cost."""
        if not live:
            console.print(
                "[bold red]Refusing to call the provider without --live.[/bold red]"
            )
            raise typer.Exit(code=1)
        ollama = _configured()
        if model is not None:
            ollama = ollama.model_copy(update={"model": model})

        run = create_run("agent", command="harness agent bench")
        try:
            report = asyncio.run(
                _bench(
                    ollama,
                    temperature=temperature,
                    top_p=top_p,
                    attempts=attempts,
                    runs=runs,
                    on_progress=lambda row: console.print(
                        f"  {row.case}: {'ok' if row.success else 'failed'} "
                        f"({row.attempts} attempt{'s' if row.attempts > 1 else ''}) "
                        f"${row.cost_usd:.6f}"
                    ),
                )
            )
        except Exception:
            run.mark_failed()
            raise
        report_path = run.path_for(ArtifactKind.AGENT, "report.json")
        report_path.write_text(report.model_dump_json(indent=2) + "\n")
        run.register(ArtifactKind.AGENT, report_path)
        run.mark_passed()

        summary = report.summary
        print(
            f"{report.model}: {summary.requests} requests, "
            f"{summary.attempts} attempts, {report.runs} runs, "
            f"temperature {report.temperature}, top_p {report.top_p}"
        )
        print(
            f"first attempt valid {summary.first_attempt_valid}/{summary.requests} "
            f"({summary.first_attempt_valid_rate:.1%})"
        )
        if summary.recovery_rate is not None:
            print(
                f"recovered after retry {summary.recovered} "
                f"({summary.recovery_rate:.1%})"
            )
        print(
            f"request success {summary.request_success}/{summary.requests} "
            f"({summary.request_success_rate:.1%})"
        )
        print(
            f"cost ${summary.total_cost_usd:.6f} total, "
            f"${summary.avg_cost_per_request_usd:.6f}/request, "
            f"${summary.avg_cost_per_attempt_usd:.6f}/attempt, "
            f"${summary.avg_cost_per_success_usd or 0:.6f}/success"
        )
        print(
            f"tokens in {summary.input_tokens} (cached {summary.cached_input_tokens}), "
            f"out {summary.output_tokens}"
        )
        print(f"artifact: {report_path}")

    app.add_typer(agent_app, name="agent")
