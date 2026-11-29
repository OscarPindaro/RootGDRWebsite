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
