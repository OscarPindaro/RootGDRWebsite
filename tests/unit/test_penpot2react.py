"""The Penpot to React compiler is pure: a stored IR in, source files out."""

import importlib.util
from pathlib import Path

TOOL = Path(__file__).parents[2] / "tools" / "penpot2react"


def compile_example(tmp_path: Path) -> Path:
    spec = importlib.util.spec_from_file_location(
        "penpot2react_compile", TOOL / "compile.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    ir = module.IR.model_validate_json(
        (TOOL / "example" / "ir.json").read_text(encoding="utf-8")
    )
    (tmp_path / "components").mkdir()
    (tmp_path / "pages").mkdir()
    groups = module.component_index(ir)
    for name, variants in groups.items():
        module.compile_component(name, variants, tmp_path / "components")
    board = ir.pages[0].boards[0]
    module.compile_page(board.name, board, groups, tmp_path / "pages")
    return tmp_path


def test_variants_become_props_and_scoped_css(tmp_path: Path) -> None:
    out = compile_example(tmp_path)
    button = (out / "components" / "Button.tsx").read_text(encoding="utf-8")
    assert 'variant?: "primary" | "secondary"' in button
    css = (out / "components" / "Button.module.css").read_text(encoding="utf-8")
    assert ".root.v_primary .label" in css
    assert ".root.v_secondary .label" in css
    assert (
        "background: var(--color-primary)" in css
    )  # bound token, not the literal colour


def test_page_uses_components_and_text_overrides(tmp_path: Path) -> None:
    out = compile_example(tmp_path)
    page = (out / "pages" / "CharactersEdit.tsx").read_text(encoding="utf-8")
    assert '<Button variant="primary" />' in page
    assert '<Field label="Classe" value="Ranger" />' in page
