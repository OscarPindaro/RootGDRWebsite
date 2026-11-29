"""Penpot snapshots — `harness penpot snapshot`.

Every commit leaves a labelled version in the Penpot file that holds the design
system, so the state of the design at that commit can be restored from Penpot's
version history. The version is created through the Penpot MCP bridge, which
needs the plugin connected in an open Penpot window; when the bridge is not
reachable the command warns and exits successfully, because a commit must not
depend on a browser being open.

The manifest under `docs/penpot/versions.jsonl` records the commit, its subject
and the version the bridge reported. It is a log, so it is written after the
commit and picked up by the next one.
"""

from __future__ import annotations

import json
import os
import subprocess
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, Any

import typer
from rich.console import Console

REPO_ROOT = Path(__file__).resolve().parents[3]
MANIFEST = Path("docs/penpot/versions.jsonl")
MCP_CONFIG = Path("~/.pi/agent/mcp.json").expanduser()
SAVE_VERSION = (
    "const label = __LABEL__;\n"
    "const version = await penpot.currentFile.saveVersion(label);\n"
    "return { label, file: penpot.currentFile.name, id: penpot.currentFile.id,"
    " revn: penpot.currentFile.revn,"
    " version: version && version.id ? version.id : null };\n"
)

console = Console()
err_console = Console(stderr=True)


class SnapshotError(RuntimeError):
    """The bridge answered but the snapshot could not be taken."""


def mcp_url(explicit: str | None = None) -> str:
    """Resolve the Penpot MCP endpoint from the flag, the environment or pi's config."""
    if explicit:
        return explicit
    from_env = os.environ.get("PENPOT_MCP_URL")
    if from_env:
        return from_env
    try:
        config = json.loads(MCP_CONFIG.read_text(encoding="utf-8"))
        url = config["mcpServers"]["penpot"]["url"]
    except (OSError, KeyError, json.JSONDecodeError) as exc:
        raise SnapshotError(f"no Penpot MCP endpoint configured: {exc}") from exc
    if not isinstance(url, str) or not url.startswith("http"):
        raise SnapshotError("the penpot server in mcp.json has no http url")
    return url


def _post(
    url: str, payload: dict[str, Any], session: str | None = None
) -> tuple[str | None, str]:
    request = urllib.request.Request(
        url, data=json.dumps(payload).encode(), method="POST"
    )
    request.add_header("Content-Type", "application/json")
    request.add_header("Accept", "application/json, text/event-stream")
    if session:
        request.add_header("Mcp-Session-Id", session)
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.headers.get("mcp-session-id"), response.read().decode()


def _decode(body: str) -> dict[str, Any]:
    events = [line[6:] for line in body.splitlines() if line.startswith("data: ")]
    if not events:
        raise SnapshotError("the bridge returned no event")
    return json.loads("\n".join(events))


def call_plugin(url: str, code: str) -> Any:
    """Run code in the connected Penpot plugin and return its result."""
    session, _ = _post(
        url,
        {
            "jsonrpc": "2.0",
            "id": 1,
            "method": "initialize",
            "params": {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "harness-penpot", "version": "0"},
            },
        },
    )
    _post(url, {"jsonrpc": "2.0", "method": "notifications/initialized"}, session)
    _, body = _post(
        url,
        {
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/call",
            "params": {"name": "execute_code", "arguments": {"code": code}},
        },
        session,
    )
    message = _decode(body)
    if "error" in message:
        raise SnapshotError(str(message["error"]))
    result = message.get("result") or {}
    text = "\n".join(item.get("text", "") for item in result.get("content") or [])
    if result.get("isError"):
        raise SnapshotError(text or "the plugin reported an error")
    payload = json.loads(text) if text else {}
    if isinstance(payload, dict) and payload.get("result") is not None:
        return payload["result"]
    raise SnapshotError(text or "the plugin returned no result")


def commit_identity(commit: str) -> tuple[str, str]:
    """Return the short sha and the subject of a commit."""
    try:
        raw = subprocess.run(
            ["git", "log", "-1", "--format=%h%n%s", commit],
            check=True,
            capture_output=True,
            text=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError) as exc:
        raise SnapshotError(f"cannot read commit {commit}: {exc}") from exc
    sha, _, subject = raw.rstrip("\n").partition("\n")
    return sha, subject or "(no subject)"


def label_for(sha: str, subject: str) -> str:
    return f"{sha} {subject}".strip()


def append_manifest(row: dict[str, Any]) -> None:
    """Append the row and stage it.

    The row belongs to the commit that was just made, so it cannot travel with
    it; staging keeps the working tree clean and the next commit picks it up.
    """
    path = REPO_ROOT / MANIFEST
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(row, ensure_ascii=False) + "\n")
    try:
        subprocess.run(
            ["git", "add", str(MANIFEST)],
            cwd=REPO_ROOT,
            check=False,
            capture_output=True,
        )
    except OSError:
        pass


def take_snapshot(url: str, commit: str) -> dict[str, Any]:
    sha, subject = commit_identity(commit)
    label = label_for(sha, subject)
    result = call_plugin(url, SAVE_VERSION.replace("__LABEL__", json.dumps(label)))
    if not isinstance(result, dict):
        raise SnapshotError("the plugin did not confirm the version")
    return {
        "at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "commit": sha,
        "subject": subject,
        "label": label,
        "file": result.get("file"),
        "file_id": result.get("id"),
        "revn": result.get("revn"),
        "version": result.get("version"),
    }


def rpc_url() -> str:
    return os.environ.get("PENPOT_URL", "http://localhost:9001").rstrip("/")


def rpc_token() -> str | None:
    """The RPC access token of the profile that owns the file, if present."""
    from_env = os.environ.get("PENPOT_TOKEN")
    if from_env:
        return from_env.strip()
    path = Path("~/.config/penpot/token").expanduser()
    try:
        token = path.read_text(encoding="utf-8").strip()
    except OSError:
        return None
    return token or None


def export_binfile(
    dest: Path, file_id: str, token: str, base: str | None = None
) -> int:
    """Write the file's .penpot archive and return its size in bytes."""
    url = (base or rpc_url()) + "/api/rpc/command/export-binfile"
    payload = json.dumps(
        {"file-id": file_id, "include-libraries": False, "embed-assets": True}
    ).encode()
    request = urllib.request.Request(url, data=payload, method="POST")
    request.add_header("Content-Type", "application/json")
    request.add_header("Accept", "text/event-stream")
    request.add_header("Authorization", f"Token {token}")
    with urllib.request.urlopen(request, timeout=300) as response:
        body = response.read().decode()
    uri = ""
    for line in body.splitlines():
        if line.startswith("data: ") and '"~#uri"' in line:
            uri = json.loads(line[6:])["~#uri"]
    if not uri:
        raise SnapshotError("the export returned no download link")
    download = urllib.request.Request(uri)
    download.add_header("Authorization", f"Token {token}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(download, timeout=300) as response:
        data = response.read()
    dest.write_bytes(data)
    return len(data)


def prune_exports(directory: Path, keep: int) -> list[Path]:
    files = sorted(directory.glob("*.penpot"), key=lambda p: p.stat().st_mtime)
    removed = files[: max(0, len(files) - keep)]
    for path in removed:
        path.unlink()
    return removed


def audit_source() -> str:
    """The audit script that runs inside the plugin."""
    path = Path(__file__).with_name("penpot_audit.js")
    try:
        return path.read_text(encoding="utf-8")
    except OSError as exc:
        raise SnapshotError(f"the audit script is missing: {path}") from exc


def summarise(findings: list[dict[str, Any]]) -> dict[str, list[dict[str, Any]]]:
    """Split the findings by level, errors first."""
    result: dict[str, list[dict[str, Any]]] = {"error": [], "warning": [], "info": []}
    for finding in findings:
        level = finding.get("level") if finding.get("level") in result else "warning"
        result[level].append(finding)
    return result


def register_commands(app: typer.Typer) -> None:
    penpot = typer.Typer(no_args_is_help=True, help="Penpot design-system helpers.")
    app.add_typer(penpot, name="penpot")

    @penpot.command("check")
    def check(
        mcp: Annotated[
            str | None, typer.Option("--mcp", help="Bridge endpoint.")
        ] = None,
        strict: Annotated[
            bool,
            typer.Option("--strict", help="Treat warnings as failures."),
        ] = False,
    ) -> None:
        """Audit the open file: overlaps, clipping, components, tokens, screens."""
        try:
            findings = call_plugin(mcp_url(mcp), audit_source())
        except (SnapshotError, urllib.error.URLError, TimeoutError) as exc:
            err_console.print(f"[red]Penpot audit failed: {exc}[/red]")
            raise typer.Exit(code=1) from exc
        if not isinstance(findings, list):
            err_console.print("[red]Penpot audit returned no findings list.[/red]")
            raise typer.Exit(code=1)
        split = summarise(findings)
        for finding in split["error"]:
            console.print(
                f"[red]error[/red]   {finding.get('check')}  {finding.get('detail')}"
            )
        for finding in split["warning"]:
            console.print(
                f"[yellow]warn[/yellow]    {finding.get('check')}  {finding.get('detail')}"
            )
        console.print(f"{len(split['error'])} errors, {len(split['warning'])} warnings")
        failed = bool(split["error"]) or (strict and bool(split["warning"]))
        raise typer.Exit(code=1 if failed else 0)

    @penpot.command("snapshot")
    def snapshot(
        commit: Annotated[
            str, typer.Option("--commit", help="Commit to label.")
        ] = "HEAD",
        mcp: Annotated[
            str | None, typer.Option("--mcp", help="Bridge endpoint.")
        ] = None,
        soft: Annotated[
            bool,
            typer.Option(
                "--soft",
                help="Warn instead of failing, for a post-commit hook.",
            ),
        ] = False,
        manifest: Annotated[
            bool,
            typer.Option(
                "--manifest/--no-manifest", help="Append to docs/penpot/versions.jsonl."
            ),
        ] = True,
        binfile: Annotated[
            bool,
            typer.Option(
                "--binfile/--no-binfile",
                help="Also download the .penpot archive when a token is available.",
            ),
        ] = True,
        keep: Annotated[
            int,
            typer.Option("--keep", help="Archives to keep in the export directory."),
        ] = 10,
    ) -> None:
        """Create a Penpot version labelled with a commit."""
        try:
            row = take_snapshot(mcp_url(mcp), commit)
        except (SnapshotError, urllib.error.URLError, TimeoutError) as exc:
            message = f"Penpot snapshot skipped: {exc}"
            if soft:
                err_console.print(f"[yellow]{message}[/yellow]")
                raise typer.Exit(code=0) from exc
            err_console.print(f"[red]{message}[/red]")
            raise typer.Exit(code=1) from exc
        token = rpc_token() if binfile else None
        if token and row.get("file_id"):
            archive = Path("penpot-artifacts") / f"{row['commit']}.penpot"
            try:
                size = export_binfile(REPO_ROOT / archive, str(row["file_id"]), token)
            except (
                SnapshotError,
                urllib.error.URLError,
                TimeoutError,
                KeyError,
            ) as exc:
                err_console.print(f"[yellow]Penpot archive skipped: {exc}[/yellow]")
            else:
                row["archive"] = str(archive)
                row["archive_bytes"] = size
                prune_exports(REPO_ROOT / "penpot-artifacts", keep)
        if manifest:
            append_manifest(row)
        console.print(
            f"Penpot version [bold]{row['label']}[/bold] "
            f"(revn {row['revn']}, id {row['version']})"
        )
        if row.get("archive"):
            console.print(f"Penpot archive [bold]{row['archive']}[/bold]")
