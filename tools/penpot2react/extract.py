#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.63.0"]
# ///
"""Extract a Penpot file (by name) into a JSON IR with extract.js.

Usage: PENPOT_BASE=http://127.0.0.1:9001 uv run --script extract.py "File name" > ir.json
Reuses the login and workspace helpers of the visual-artifacts plugin (PENPOT_SKILL_SCRIPTS).
"""

import json
import os
import pathlib
import sys

sys.path.insert(0, os.environ["PENPOT_SKILL_SCRIPTS"])
from penpot_driver import find_file, launch, login, open_workspace, run_js  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

js = (pathlib.Path(__file__).parent / "extract.js").read_text(encoding="utf-8")
with sync_playwright() as p:
    b = launch(p)
    ctx = b.new_context(viewport={"width": 1600, "height": 1000})
    login(ctx)
    proj, f = find_file(ctx, sys.argv[1])
    if f is None:
        raise SystemExit(f"Penpot file {sys.argv[1]!r} not found")
    page = ctx.new_page()
    open_workspace(page, proj["teamId"], f["id"])
    print(json.dumps(run_js(page, js), indent=1, ensure_ascii=False))
    b.close()
