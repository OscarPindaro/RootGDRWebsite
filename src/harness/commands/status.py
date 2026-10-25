"""Cheap harness status — `harness status`.

Reads the state files written by `harness dev` and `harness env`, then probes
each recorded port. It does not call the container engine, so it stays fast
enough to run between agent turns. `harness doctor` remains the deep check.
"""

from __future__ import annotations

from pathlib import Path
from typing import Annotated

import typer
from pydantic import BaseModel
from rich.console import Console

from ..dev import state as dev_state
from ..test import ports as test_ports
from ..test import state as test_state

console = Console()
_RECORDING_FLAG = Path("harness-artifacts/replay/.recording.json")


class PortStatus(BaseModel):
    name: str
    port: int
    listening: bool


class DevStatus(BaseModel):
    worktree: Path
    work_port: int
    show_port: int
    db_port: int
    ports: list[PortStatus]


class TestStatus(BaseModel):
    mode: test_state.EnvironmentMode
    status: str
    ports: list[PortStatus]


class HarnessStatus(BaseModel):
    worktree: Path
    replay_recording: bool
    dev: DevStatus | None
    test: TestStatus | None


def _probe(name: str, port: int) -> PortStatus:
    return PortStatus(name=name, port=port, listening=not test_ports.is_port_free(port))


def collect(root: Path | None = None) -> HarnessStatus:
    """Read this worktree's stacks and probe their ports."""
    worktree = root or test_state.worktree_root()
    dev = dev_state.read(worktree)
    test = test_state.read(worktree)
    return HarnessStatus(
        worktree=worktree,
        replay_recording=(worktree / _RECORDING_FLAG).is_file(),
        dev=(
            DevStatus(
                worktree=dev.worktree,
                work_port=dev.work_port,
                show_port=dev.show_port,
                db_port=dev.db_port,
                ports=[
                    _probe("work", dev.work_port),
                    _probe("show", dev.show_port),
                    _probe("database", dev.db_port),
                ],
            )
            if dev is not None
            else None
        ),
        test=(
            TestStatus(
                mode=test.mode,
                status=test.status,
                ports=[
                    _probe("database", test.ports.database),
                    *(
                        [_probe("backend", test.ports.backend)]
                        if test.ports.backend is not None
                        else []
                    ),
                ],
            )
            if test is not None
            else None
        ),
    )


def _render_port(port: PortStatus) -> str:
    return f"{port.name} :{port.port} {'up' if port.listening else 'down'}"


def register_command(app: typer.Typer) -> None:
    @app.command("status")
    def status_command(
        as_json: Annotated[bool, typer.Option("--json")] = False,
    ) -> None:
        """Show the stacks recorded for this worktree."""
        report = collect()
        if as_json:
            console.print_json(report.model_dump_json())
            return
        console.print(f"worktree {report.worktree}")
        if report.dev is None:
            console.print("dev      not started")
        else:
            ports = "  ".join(_render_port(port) for port in report.dev.ports)
            console.print(f"dev      {ports}")
        if report.test is None:
            console.print("test     not active")
        else:
            ports = "  ".join(_render_port(port) for port in report.test.ports)
            console.print(f"test     {report.test.mode.value} {ports}")
        if report.replay_recording:
            console.print("[yellow]replay   recording[/yellow]")
