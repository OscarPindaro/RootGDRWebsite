"""Harness CLI — `harness ...`."""

from __future__ import annotations

import enum
import signal
import sys
from typing import Annotated

import typer
from rich.console import Console

from .commands.artifacts import register_command as register_artifacts_command
from .commands.backlog import register_commands as register_backlog_commands
from .commands.browsers import register_commands as register_browser_commands
from .commands.compare import register_command as register_compare_command
from .commands.content import register_commands as register_content_commands
from .commands.agent import register_commands as register_agent_commands
from .commands.dev import register_commands as register_dev_commands
from .commands.deploy import register_commands as register_deploy_commands
from .commands.doctor import register_command as register_doctor_command
from .commands.environment import env_app
from .commands.install import register_commands as register_install_commands
from .commands.logs import register_command as register_logs_command
from .commands.material import register_command as register_material_command
from .commands.penpot import register_commands as register_penpot_commands
from .commands.prototype import register_commands as register_prototype_commands
from .commands.replay import register_commands as register_replay_commands
from .commands.screenshot import register_command as register_screenshot_command
from .commands.smoke import register_command as register_smoke_command
from .commands.status import register_command as register_status_command
from .commands.test import test_app

err_console = Console(stderr=True)


class Verbosity(enum.IntEnum):
    QUIET = 0
    NORMAL = 1
    VERBOSE = 2


_verbosity: Verbosity = Verbosity.NORMAL
_dry_run: bool = False


def should_print(min_level: Verbosity) -> bool:
    return _verbosity >= min_level


EXIT_OK = 0
EXIT_ERROR = 1
EXIT_USAGE = 2
EXIT_INTERRUPTED = 130


def _handle_sigterm(signum: int, frame: object) -> None:
    err_console.print("[bold yellow]Received SIGTERM — shutting down.[/bold yellow]")
    raise SystemExit(EXIT_INTERRUPTED)


signal.signal(signal.SIGTERM, _handle_sigterm)

app = typer.Typer(no_args_is_help=True, help="Development harnesses for agents.")


@app.callback()
def main(
    verbose: Annotated[
        bool,
        typer.Option("--verbose", "-v", help="Increase output verbosity."),
    ] = False,
    quiet: Annotated[
        bool,
        typer.Option("--quiet", "-q", help="Suppress all non-error output."),
    ] = False,
    dry_run: Annotated[
        bool,
        typer.Option("--dry-run", help="Show what would happen without executing."),
    ] = False,
) -> None:
    """Development harnesses — spin up test environments, configure agents."""
    global _verbosity, _dry_run
    if verbose and quiet:
        err_console.print("[bold red]-v and -q are mutually exclusive.[/bold red]")
        raise typer.Exit(code=EXIT_USAGE)
    if verbose:
        _verbosity = Verbosity.VERBOSE
    elif quiet:
        _verbosity = Verbosity.QUIET
    _dry_run = dry_run
    if _dry_run and should_print(Verbosity.NORMAL):
        err_console.print(
            "[bold yellow]Dry-run mode — no changes will be made.[/bold yellow]"
        )


app.add_typer(env_app, name="env")
app.add_typer(test_app, name="test")
register_install_commands(app, is_dry_run=lambda: _dry_run)
register_artifacts_command(app)
register_backlog_commands(app)
register_browser_commands(app)
register_content_commands(app)
register_agent_commands(app)
register_dev_commands(app)
register_deploy_commands(app, is_dry_run=lambda: _dry_run)
register_penpot_commands(app)
register_prototype_commands(app)
register_replay_commands(app)
register_compare_command(app)
register_screenshot_command(app)
register_doctor_command(app)
register_material_command(app)
register_smoke_command(app)
register_status_command(app)
register_logs_command(app)


def cli() -> None:
    """Entrypoint for pyproject.toml [project.scripts]."""
    try:
        app()
    except KeyboardInterrupt:
        err_console.print("\n[yellow]Interrupted.[/yellow]")
        sys.exit(EXIT_INTERRUPTED)
    except BrokenPipeError:
        sys.stderr.close()
        sys.exit(EXIT_OK)
    except SystemExit as exc:
        sys.exit(exc.code)
    except Exception as exc:
        err_console.print(f"[bold red]Unexpected error: {exc}[/bold red]")
        sys.exit(EXIT_ERROR)
