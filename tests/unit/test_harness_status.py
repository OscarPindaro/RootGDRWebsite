"""Unit tests for `harness status`."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import pytest
import typer
from typer.testing import CliRunner

from harness.commands import status
from harness.dev import state as dev_state
from harness.test.state import (
    ConfigState,
    EnvironmentMode,
    EnvironmentState,
    PortState,
)


def _app() -> typer.Typer:
    app = typer.Typer()

    @app.callback()
    def root() -> None:
        pass

    status.register_command(app)
    return app


def _environment(tmp_path: Path, mode: EnvironmentMode) -> EnvironmentState:
    return EnvironmentState(
        worktree=tmp_path,
        mode=mode,
        status="ready",
        created_at=datetime.now(UTC),
        compose_project="test-project",
        ports=PortState(
            database=5439, backend=8000 if mode is EnvironmentMode.DOCKER else None
        ),
        config=ConfigState(
            backup=tmp_path / "backup.yaml",
            env=tmp_path / "test.env",
            integration_config=tmp_path / "integration.yaml",
            integration_env=tmp_path / "integration.env",
            e2e_config=tmp_path / "e2e.docker.yaml",
            e2e_env=tmp_path / "e2e.env",
            e2e_local_config=tmp_path / "e2e.local.yaml",
        ),
    )


def _write_states(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, mode: EnvironmentMode
) -> None:
    monkeypatch.setattr(status.test_state, "state_dir", lambda root=None: tmp_path)
    dev_state.write(
        dev_state.DevState(
            worktree=tmp_path,
            compose_project="dev-project",
            work_port=8001,
            show_port=8002,
            db_port=5435,
        ),
        tmp_path,
    )
    status.test_state.write(_environment(tmp_path, mode), tmp_path)


def test_collect_reports_dev_and_local_test_ports(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _write_states(tmp_path, monkeypatch, EnvironmentMode.LOCAL)
    monkeypatch.setattr(
        status.test_ports,
        "is_port_free",
        lambda port, host="127.0.0.1": port == 8002,
    )

    report = status.collect(tmp_path)

    assert report.worktree == tmp_path
    assert report.dev is not None
    assert report.dev.work_port == 8001
    assert [(port.name, port.listening) for port in report.dev.ports] == [
        ("work", True),
        ("show", False),
        ("database", True),
    ]
    assert report.test is not None
    assert report.test.mode is EnvironmentMode.LOCAL
    assert report.test.status == "ready"
    assert [(port.name, port.listening) for port in report.test.ports] == [
        ("database", True)
    ]


def test_collect_reports_a_docker_test_backend(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    _write_states(tmp_path, monkeypatch, EnvironmentMode.DOCKER)
    monkeypatch.setattr(status.test_ports, "is_port_free", lambda *args: False)

    report = status.collect(tmp_path)

    assert report.test is not None
    assert [(port.name, port.listening) for port in report.test.ports] == [
        ("database", True),
        ("backend", True),
    ]


def test_collect_without_stacks(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(status.test_state, "state_dir", lambda root=None: tmp_path)

    report = status.collect(tmp_path)

    assert report.dev is None
    assert report.test is None
    assert report.replay_recording is False


def test_collect_reports_an_active_replay_recording(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(status.test_state, "state_dir", lambda root=None: tmp_path)
    flag = tmp_path / "harness-artifacts" / "replay" / ".recording.json"
    flag.parent.mkdir(parents=True)
    flag.write_text("{}")

    assert status.collect(tmp_path).replay_recording is True


def test_command_emits_json(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    report = status.HarnessStatus(
        worktree=tmp_path,
        replay_recording=True,
        dev=status.DevStatus(
            worktree=tmp_path,
            work_port=8001,
            show_port=8002,
            db_port=5435,
            ports=[status.PortStatus(name="work", port=8001, listening=True)],
        ),
        test=None,
    )
    monkeypatch.setattr(status, "collect", lambda: report)
    app = _app()

    result = CliRunner().invoke(app, ["status", "--json"])

    assert result.exit_code == 0
    payload = json.loads(result.output)
    assert payload == {
        "worktree": str(tmp_path),
        "replay_recording": True,
        "dev": {
            "worktree": str(tmp_path),
            "work_port": 8001,
            "show_port": 8002,
            "db_port": 5435,
            "ports": [{"name": "work", "port": 8001, "listening": True}],
        },
        "test": None,
    }


def test_command_reports_missing_stacks(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(
        status,
        "collect",
        lambda: status.HarnessStatus(
            worktree=tmp_path, replay_recording=True, dev=None, test=None
        ),
    )
    app = _app()

    result = CliRunner().invoke(app, ["status"])

    assert result.exit_code == 0
    assert "dev      not started" in result.output
    assert "test     not active" in result.output
    assert "replay   recording" in result.output
