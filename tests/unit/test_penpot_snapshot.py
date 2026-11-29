"""Penpot snapshot bookkeeping.

The bridge itself is an external service, so these tests cover the parts that
run without a connected Penpot: the label, the manifest row, the SSE decoding
of a bridge reply and the endpoint resolution.
"""

import json
from pathlib import Path

import pytest

from harness.commands import penpot


def test_label_binds_the_commit_to_the_version_name():
    assert penpot.label_for("04959cb", "docs: note") == "04959cb docs: note"
    assert penpot.label_for("04959cb", "") == "04959cb"


def test_commit_identity_reads_git(monkeypatch):
    class Result:
        stdout = "abc1234\nfeat: something\n"

    monkeypatch.setattr(penpot.subprocess, "run", lambda *a, **k: Result())
    assert penpot.commit_identity("HEAD") == ("abc1234", "feat: something")


def test_commit_identity_reports_a_missing_commit(monkeypatch):
    def boom(*args, **kwargs):
        raise penpot.subprocess.CalledProcessError(1, "git")

    monkeypatch.setattr(penpot.subprocess, "run", boom)
    with pytest.raises(penpot.SnapshotError):
        penpot.commit_identity("nope")


def test_decode_reads_the_event_stream():
    body = 'event: message\ndata: {"result": {"content": [{"type": "text", "text": "ok"}]}}\n\n'
    message = penpot._decode(body)
    assert message["result"]["content"][0]["text"] == "ok"


def test_decode_rejects_an_empty_stream():
    with pytest.raises(penpot.SnapshotError):
        penpot._decode("event: ping\n\n")


def test_snapshot_row_carries_the_commit_and_the_version(monkeypatch):
    monkeypatch.setattr(
        penpot, "commit_identity", lambda commit: ("abc1234", "feat: something")
    )
    monkeypatch.setattr(
        penpot,
        "call_plugin",
        lambda url, code: {
            "label": "abc1234 feat: something",
            "file": "Root GDR Website",
            "revn": 219,
            "version": "v-1",
        },
    )
    row = penpot.take_snapshot("http://bridge", "HEAD")
    assert row["commit"] == "abc1234"
    assert row["label"] == "abc1234 feat: something"
    assert row["revn"] == 219
    assert row["version"] == "v-1"
    assert row["at"].endswith("+00:00")


def test_snapshot_needs_the_plugin_confirmation(monkeypatch):
    monkeypatch.setattr(penpot, "commit_identity", lambda commit: ("abc1234", "feat"))
    monkeypatch.setattr(penpot, "call_plugin", lambda url, code: None)
    with pytest.raises(penpot.SnapshotError):
        penpot.take_snapshot("http://bridge", "HEAD")


def test_manifest_appends_one_line_per_snapshot(tmp_path, monkeypatch):
    monkeypatch.setattr(penpot, "REPO_ROOT", tmp_path)
    row = {"commit": "abc1234", "label": "abc1234 feat"}
    penpot.append_manifest(row)
    penpot.append_manifest(row)
    lines = (tmp_path / penpot.MANIFEST).read_text(encoding="utf-8").splitlines()
    assert [json.loads(line) for line in lines] == [row, row]


def test_mcp_url_prefers_the_flag_then_the_environment(monkeypatch):
    assert penpot.mcp_url("http://flag") == "http://flag"
    monkeypatch.setenv("PENPOT_MCP_URL", "http://env")
    assert penpot.mcp_url(None) == "http://env"


def test_mcp_url_falls_back_to_pi_config(tmp_path, monkeypatch):
    config = tmp_path / "mcp.json"
    config.write_text(
        json.dumps({"mcpServers": {"penpot": {"url": "http://from-config"}}}),
        encoding="utf-8",
    )
    monkeypatch.delenv("PENPOT_MCP_URL", raising=False)
    monkeypatch.setattr(penpot, "MCP_CONFIG", config)
    assert penpot.mcp_url(None) == "http://from-config"


def test_missing_config_is_reported(tmp_path, monkeypatch):
    monkeypatch.delenv("PENPOT_MCP_URL", raising=False)
    monkeypatch.setattr(penpot, "MCP_CONFIG", Path(tmp_path / "absent.json"))
    with pytest.raises(penpot.SnapshotError):
        penpot.mcp_url(None)


def test_rpc_token_prefers_the_environment(monkeypatch):
    monkeypatch.setenv("PENPOT_TOKEN", " from-env ")
    assert penpot.rpc_token() == "from-env"


def test_rpc_token_reads_the_private_file(tmp_path, monkeypatch):
    monkeypatch.delenv("PENPOT_TOKEN", raising=False)
    token = tmp_path / "token"
    token.write_text("from-file\n", encoding="utf-8")
    monkeypatch.setattr(
        penpot.Path,
        "expanduser",
        lambda self: token if "penpot/token" in str(self) else self,
    )
    assert penpot.rpc_token() == "from-file"


def test_rpc_token_is_absent_without_a_file(monkeypatch):
    monkeypatch.delenv("PENPOT_TOKEN", raising=False)
    missing = Path("/nonexistent/penpot/token")
    monkeypatch.setattr(
        penpot,
        "Path",
        lambda value: type("PathLike", (), {"expanduser": lambda self: missing})(),
    )
    assert penpot.rpc_token() is None


class _Reply:
    def __init__(self, body: bytes):
        self._body = body

    def read(self) -> bytes:
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *_) -> None:
        return None


def test_export_binfile_follows_the_stream_to_the_archive(tmp_path, monkeypatch):
    seen = []

    def fake_urlopen(request, timeout=0):
        seen.append(request.full_url)
        if "export-binfile" in request.full_url:
            return _Reply(b'event: end\ndata: {"~#uri":"http://bridge/assets/1"}\n')
        return _Reply(b"zip-bytes")

    monkeypatch.setattr(penpot.urllib.request, "urlopen", fake_urlopen)
    dest = tmp_path / "out.penpot"
    size = penpot.export_binfile(dest, "file-1", "token", base="http://bridge")
    assert size == len(b"zip-bytes")
    assert dest.read_bytes() == b"zip-bytes"
    assert seen == [
        "http://bridge/api/rpc/command/export-binfile",
        "http://bridge/assets/1",
    ]


def test_export_binfile_needs_a_link(tmp_path, monkeypatch):
    monkeypatch.setattr(
        penpot.urllib.request,
        "urlopen",
        lambda request, timeout=0: _Reply(b"event: end\n"),
    )
    with pytest.raises(penpot.SnapshotError):
        penpot.export_binfile(
            tmp_path / "x.penpot", "file-1", "token", base="http://bridge"
        )


def test_prune_exports_keeps_the_newest(tmp_path):
    for name in ("a.penpot", "b.penpot", "c.penpot"):
        path = tmp_path / name
        path.write_bytes(b"x")
    removed = penpot.prune_exports(tmp_path, 2)
    assert [p.name for p in removed] == ["a.penpot"]
    assert sorted(p.name for p in tmp_path.glob("*.penpot")) == ["b.penpot", "c.penpot"]


def test_summarise_splits_the_three_levels():
    findings = [
        {"level": "warning", "check": "text-empty", "detail": "a"},
        {"level": "error", "check": "board-overlap", "detail": "b"},
        {"level": "info", "check": "token-literal", "detail": "c"},
        {"level": "nonsense", "check": "x", "detail": "d"},
    ]
    split = penpot.summarise(findings)
    assert [f["detail"] for f in split["error"]] == ["b"]
    assert [f["detail"] for f in split["warning"]] == ["a", "d"]
    assert [f["detail"] for f in split["info"]] == ["c"]


def test_audit_source_reads_the_shipped_script():
    source = penpot.audit_source()
    assert "return findings;" in source
    assert "board-overlap" in source


def test_audit_source_reports_a_missing_script(tmp_path, monkeypatch):
    monkeypatch.setattr(penpot.Path, "with_name", lambda self, name: tmp_path / name)
    with pytest.raises(penpot.SnapshotError):
        penpot.audit_source()
