"""Compile the JSON IR produced by extract.js into React components, pages and CSS.

Usage: uv run python tools/penpot2react/compile.py ir.json OUT_DIR

Output (OUT_DIR):
  tokens.css                       CSS variables from the Penpot design tokens
  components/<Name>.tsx + .module.css   one component per Penpot component; variants become props
  pages/<Name>.tsx + .module.css        one page per top-level board outside components

Rules (see docs/penpot.md): auto layout only, components for anything reusable, text layers named
after the prop they should become (label, value, title). Anything the compiler cannot express is
printed as a warning and never guessed.
"""

import argparse
import json
import re
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field


class Flex(BaseModel):
    dir: str = "row"
    alignItems: str | None = None
    justifyContent: str | None = None
    rowGap: float = 0
    columnGap: float = 0
    pt: float = 0
    pr: float = 0
    pb: float = 0
    pl: float = 0


class Stroke(BaseModel):
    color: str
    width: float


class InstanceRef(BaseModel):
    id: str
    name: str
    variantProps: dict[str, str] | None = None


class Node(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    type: str
    name: str
    width: int = 0
    height: int = 0
    fills: list[str] = Field(default_factory=list)
    strokes: list[Stroke] = Field(default_factory=list)
    radius: float | None = None
    tokens: dict[str, str] | None = None
    flex: Flex | None = None
    hSizing: str | None = None
    vSizing: str | None = None
    text: str | None = None
    fontSize: str | None = None
    fontWeight: str | None = None
    instanceOf: InstanceRef | None = None
    variantContainer: bool = False
    children: list["Node"] = Field(default_factory=list)


class Token(BaseModel):
    set: str
    name: str
    type: str
    value: str


class Component(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    variantProps: dict[str, str] | None = None
    tree: Node


class Page(BaseModel):
    name: str
    boards: list[Node]


class IR(BaseModel):
    tokens: list[Token]
    components: list[Component]
    pages: list[Page]


# Layer or component name -> HTML element. Everything else is a div (board) or span (text).
SEMANTIC = {
    "Button": "button",
    "Input": "input",
    "Form": "form",
    "title": "h1",
    "heading": "h2",
}
ALIGN = {
    "start": "flex-start",
    "end": "flex-end",
    "center": "center",
    "stretch": "stretch",
}
JUSTIFY = {
    "start": "flex-start",
    "end": "flex-end",
    "center": "center",
    "space-between": "space-between",
    "space-around": "space-around",
    "space-evenly": "space-evenly",
}
warnings: list[str] = []


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def camel(name: str) -> str:
    parts = [p for p in re.split(r"[^A-Za-z0-9]+", name) if p]
    return (
        parts[0][0].lower()
        + parts[0][1:]
        + "".join(p[:1].upper() + p[1:] for p in parts[1:])
        if parts
        else "node"
    )


def pascal(name: str) -> str:
    return "".join(p[:1].upper() + p[1:] for p in re.split(r"[^A-Za-z0-9]+", name) if p)


def declarations(node: Node, parent_flex: Flex | None, root: bool) -> list[str]:
    """CSS declarations for one node. Tokens bound in Penpot become var(--token)."""
    bound = node.tokens or {}
    for key in bound:
        if key != "fill" and not key.startswith("borderRadius"):
            warnings.append(f"{node.name}: token binding '{key}' is not translated")
    out: list[str] = []
    if node.type == "text":
        if node.fills:
            out.append(
                f"color: {f'var(--{slug(bound["fill"])})' if 'fill' in bound else node.fills[0]}"
            )
        if node.fontSize:
            out.append(f"font-size: {node.fontSize}px")
        if node.fontWeight:
            out.append(f"font-weight: {node.fontWeight}")
        return out
    out.append("box-sizing: border-box")
    if node.fills:
        out.append(
            f"background: {f'var(--{slug(bound["fill"])})' if 'fill' in bound else node.fills[0]}"
        )
    for s in node.strokes:
        out.append(f"border: {s.width:g}px solid {s.color}")
    if "borderRadiusTopLeft" in bound:
        out.append(f"border-radius: var(--{slug(bound['borderRadiusTopLeft'])})")
    elif node.radius:
        out.append(f"border-radius: {node.radius:g}px")
    if node.flex:
        f = node.flex
        out += [
            "display: flex",
            f"flex-direction: {f.dir}",
            f"gap: {f.rowGap:g}px {f.columnGap:g}px",
            f"padding: {f.pt:g}px {f.pr:g}px {f.pb:g}px {f.pl:g}px",
        ]
        if f.alignItems:
            out.append(f"align-items: {ALIGN.get(f.alignItems, f.alignItems)}")
        if f.justifyContent:
            out.append(
                f"justify-content: {JUSTIFY.get(f.justifyContent, f.justifyContent)}"
            )
    elif node.children:
        warnings.append(
            f"{node.name}: board with children but no auto layout (positions are lost)"
        )
    for size, dim in ((node.hSizing, "width"), (node.vSizing, "height")):
        value = node.width if dim == "width" else node.height
        if size == "fill" and parent_flex:
            horizontal = parent_flex.dir.startswith("row") == (dim == "width")
            out.append("flex: 1" if horizontal else "align-self: stretch")
        elif size == "auto":
            continue
        elif size in ("fix", None):
            out.append(f"{dim}: {value}px")
    return out


class Walker:
    """Assigns a stable class name to each node of one tree and emits its CSS and JSX."""

    def __init__(self) -> None:
        self.used: dict[str, int] = {}

    def cls(self, node: Node, root: bool) -> str:
        if root:
            return "root"
        base = camel(node.name)
        n = self.used.get(base, 0)
        self.used[base] = n + 1
        return base if n == 0 else f"{base}{n + 1}"


def text_nodes(node: Node) -> list[Node]:
    if node.type == "text":
        return [node]
    return [t for c in node.children for t in text_nodes(c)]


def combo(props: dict[str, str] | None) -> str:
    return "_".join(re.sub(r"\W", "", v) for v in (props or {}).values())


def compile_component(name: str, variants: list[Component], outdir: Path) -> str:
    variants = sorted(variants, key=lambda c: combo(c.variantProps))
    first = variants[0]
    props = list((first.variantProps or {}).keys())
    values = {p: [] for p in props}
    for v in variants:
        for p in props:
            if v.variantProps[p] not in values[p]:
                values[p].append(v.variantProps[p])
    # text props: one per text layer, named after the layer
    texts = text_nodes(first.tree)
    names: list[str] = []
    for t in texts:
        base = camel(t.name)
        names.append(base if base not in names else f"{base}{len(names) + 1}")
    defaults = {
        n: {combo(v.variantProps): text_nodes(v.tree)[i].text for v in variants}
        for i, n in enumerate(names)
    }

    css: list[str] = []
    jsx_holder: list[str] = []
    for v in variants:
        walker = Walker()
        key = combo(v.variantProps)
        prefix = f".root.v_{key}" if props else ".root"
        counter = iter(range(len(texts)))

        def walk(node: Node, parent: Flex | None, root: bool, depth: int) -> str:
            cname = walker.cls(node, root)
            sel = prefix if root else f"{prefix} .{cname}"
            decls = declarations(node, parent, root)
            if root and SEMANTIC.get(name) == "button":
                decls = [
                    "border: 0",
                    "font-family: inherit",
                    "cursor: pointer",
                    *decls,
                ]  # undo the browser default
            css.append(f"{sel} {{\n  " + ";\n  ".join(decls) + ";\n}\n")
            return jsx(node, cname, root, depth, parent)

        def jsx(
            node: Node, cname: str, root: bool, depth: int, parent: Flex | None
        ) -> str:
            pad = "  " * (depth + 2)
            tag = SEMANTIC.get(
                name if root else node.name, "span" if node.type == "text" else "div"
            )
            cls_expr = (
                "{`${styles.root} ${styles[`v_"
                + "_".join("${" + p + "}" for p in props)
                + "`]}`}"
                if root and props
                else f"{{styles.{cname}}}"
            )
            extra = " {...rest}" if root else ""
            if node.type == "text":
                prop = names[next(counter)]
                return f"{pad}<{tag} className={cls_expr}>{{{prop}}}</{tag}>"
            if tag == "input":
                prop = names[next(counter)] if text_nodes(node) else None
                return f"{pad}<input className={cls_expr} defaultValue={{{prop}}} />"
            if node.type == "rectangle":
                return f"{pad}<div className={cls_expr} />"
            inner = "\n".join(
                x
                for x in (walk_child(c, node.flex, depth + 1) for c in node.children)
                if x
            )
            return f"{pad}<{tag} className={cls_expr}{extra}>\n{inner}\n{pad}</{tag}>"

        def walk_child(node: Node, parent: Flex | None, depth: int) -> str:
            return walk(node, parent, False, depth)

        res = walk(v.tree, None, True, 0)
        if v is first:
            jsx_holder.append(res)

    ts_props = "".join(
        f"  {p}?: {' | '.join(json.dumps(x) for x in values[p])};\n" for p in props
    )
    ts_props += "".join(f"  {n}?: string;\n" for n in names)
    root_tag = SEMANTIC.get(name, "div")
    destructure = ", ".join(
        [f"{p} = {json.dumps(values[p][0])}" for p in props]
        + [n for n in names]
        + ["...rest"]
    )
    body = []
    for n in names:
        d = defaults[n]
        if len(set(d.values())) == 1:
            body.append(
                f"  const {n}Text = {n} ?? {json.dumps(next(iter(d.values())), ensure_ascii=False)};"
            )
        else:
            body.append(
                f"  const {n}Text = {n} ?? ({json.dumps(d, ensure_ascii=False)} as Record<string, string>)[[{', '.join(props)}].join('_')];"
            )
    code = jsx_holder[0]
    for n in names:
        code = code.replace(f"{{{n}}}", f"{{{n}Text}}")
    tsx = (
        f'import type {{ ComponentPropsWithoutRef }} from "react";\nimport styles from "./{name}.module.css";\n\n'
        f'// Generated by tools/penpot2react from the Penpot component "{name}". Do not edit.\n'
        f'export type {name}Props = Omit<ComponentPropsWithoutRef<"{root_tag}">, "className"> & {{\n{ts_props}}};\n\n'
        f"export function {name}({{ {destructure} }}: {name}Props) {{\n"
        + "\n".join(body)
        + "\n  return (\n"
        + code
        + "\n  );\n}\n"
    )
    (outdir / f"{name}.tsx").write_text(tsx, encoding="utf-8")
    (outdir / f"{name}.module.css").write_text("\n".join(css), encoding="utf-8")
    return json.dumps({"props": props, "texts": names})


def component_index(ir: IR) -> dict[str, list[Component]]:
    groups: dict[str, list[Component]] = {}
    for c in ir.components:
        groups.setdefault(c.name, []).append(c)
    return groups


def compile_page(
    page_name: str, board: Node, groups: dict[str, list[Component]], outdir: Path
) -> None:
    name = pascal(page_name)
    walker = Walker()
    css: list[str] = []
    imports: set[str] = set()

    def instance(node: Node, depth: int) -> str:
        ref = node.instanceOf
        comp = ref.name
        imports.add(comp)
        variants = groups[comp]
        main = next(
            (c for c in variants if (c.variantProps or None) == ref.variantProps),
            variants[0],
        )
        first = sorted(variants, key=lambda c: combo(c.variantProps))[0]
        attrs = [f'{k}="{v}"' for k, v in (ref.variantProps or {}).items()]
        # text overrides: diff instance texts against the component's, in document order
        base, mine = text_nodes(main.tree), text_nodes(node)
        layer_names: list[str] = []
        for t in text_nodes(first.tree):
            b = camel(t.name)
            layer_names.append(
                b if b not in layer_names else f"{b}{len(layer_names) + 1}"
            )
        if len(base) != len(mine):
            warnings.append(
                f"{comp} instance: text layers differ from the component, overrides skipped"
            )
        else:
            attrs += [
                f"{layer_names[i]}={json.dumps(m.text, ensure_ascii=False)}"
                for i, (b, m) in enumerate(zip(base, mine))
                if b.text != m.text
            ]
        return "  " * (depth + 2) + f"<{comp} {' '.join(attrs)} />".replace(
            "  />", " />"
        )

    def walk(node: Node, parent: Flex | None, root: bool, depth: int) -> str:
        if node.instanceOf:
            return instance(node, depth)
        cname = walker.cls(node, root)
        css.append(
            f".{cname} {{\n  "
            + ";\n  ".join(declarations(node, parent, root))
            + ";\n}\n"
        )
        pad = "  " * (depth + 2)
        tag = SEMANTIC.get(node.name, "span" if node.type == "text" else "div")
        if node.type == "text":
            return f"{pad}<{tag} className={{styles.{cname}}}>{node.text}</{tag}>"
        if node.type == "rectangle" and node.name.lower().endswith("image"):
            warnings.append(
                f"{page_name}/{node.name}: rectangle rendered as <img> without a source"
            )
            return f'{pad}<img className={{styles.{cname}}} src="" alt="" />'
        if node.type == "rectangle":
            return f"{pad}<div className={{styles.{cname}}} />"
        inner = "\n".join(walk(c, node.flex, False, depth + 1) for c in node.children)
        return f"{pad}<{tag} className={{styles.{cname}}}>\n{inner}\n{pad}</{tag}>"

    body = walk(board, None, True, 0)
    head = "".join(
        f'import {{ {c} }} from "../components/{c}";\n' for c in sorted(imports)
    )
    tsx = (
        f'{head}import styles from "./{name}.module.css";\n\n'
        f'// Generated by tools/penpot2react from the Penpot board "{page_name}". Do not edit.\n'
        f"export function {name}() {{\n  return (\n{body}\n  );\n}}\n"
    )
    (outdir / f"{name}.tsx").write_text(tsx, encoding="utf-8")
    (outdir / f"{name}.module.css").write_text("\n".join(css), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("ir", type=Path)
    ap.add_argument("out", type=Path)
    args = ap.parse_args()
    ir = IR.model_validate(json.loads(args.ir.read_text(encoding="utf-8")))
    (args.out / "components").mkdir(parents=True, exist_ok=True)
    (args.out / "pages").mkdir(parents=True, exist_ok=True)
    lines = [":root {"]
    for t in ir.tokens:
        px = (
            "px" if t.type in ("borderRadius", "spacing", "sizing", "dimension") else ""
        )
        lines.append(f"  --{slug(t.name)}: {t.value}{px};")
    (args.out / "tokens.css").write_text("\n".join(lines + ["}", ""]), encoding="utf-8")
    groups = component_index(ir)
    for name, variants in groups.items():
        compile_component(name, variants, args.out / "components")
    for page in ir.pages:
        for board in page.boards:
            compile_page(board.name, board, groups, args.out / "pages")
    for w in sorted(set(warnings)):
        print("WARNING", w)
    print(
        f"components: {', '.join(groups)}; pages: {', '.join(pascal(b.name) for p in ir.pages for b in p.boards)}"
    )


if __name__ == "__main__":
    main()
