// Plugin-API script: serializes the open Penpot file into a JSON intermediate representation.
// Run inside the workspace (Penpot MCP `execute_code`, or tools/penpot2react/extract.py).
const lib = penpot.library.local;

function shapeIR(s) {
  const n = { id: s.id, type: s.type, name: s.name, width: Math.round(s.width), height: Math.round(s.height) };
  if (s.fills && s.fills !== "mixed" && s.fills.length) n.fills = s.fills.map(f => f.fillColor).filter(Boolean);
  if (s.strokes && s.strokes.length) n.strokes = s.strokes.map(k => ({ color: k.strokeColor, width: k.strokeWidth }));
  if (s.borderRadius) n.radius = s.borderRadius;
  if (s.opacity !== undefined && s.opacity !== 1) n.opacity = s.opacity;
  if (s.tokens) n.tokens = s.tokens;
  if (s.isVariantContainer && s.isVariantContainer()) n.variantContainer = true;
  if (s.flex) {
    n.flex = { dir: s.flex.dir, wrap: s.flex.wrap, alignItems: s.flex.alignItems, justifyContent: s.flex.justifyContent,
      rowGap: s.flex.rowGap, columnGap: s.flex.columnGap,
      pt: s.flex.topPadding, pr: s.flex.rightPadding, pb: s.flex.bottomPadding, pl: s.flex.leftPadding };
  }
  if (s.horizontalSizing) n.hSizing = s.horizontalSizing;
  if (s.verticalSizing) n.vSizing = s.verticalSizing;
  if (s.type === "text") {
    n.text = s.characters; n.fontSize = s.fontSize; n.fontWeight = s.fontWeight; n.fontFamily = s.fontFamily;
  }
  if (s.isComponentCopyInstance && s.isComponentCopyInstance() && s.isComponentHead()) {
    const c = s.component();
    n.instanceOf = c ? { id: c.id, name: c.name, variantProps: c.variantProps || null } : null;
  }
  // Children of instances are kept: the compiler diffs them against the component to find overrides.
  if (s.children) n.children = s.children.map(shapeIR);
  return n;
}

const out = { tokens: [], components: [], pages: [] };
for (const set of lib.tokens.sets) {
  for (const t of set.tokens) out.tokens.push({ set: set.name, name: t.name, type: t.type, value: t.value });
}
const seen = new Set();
const allComponents = [];
for (const c of lib.components) {
  const group = c.isVariant && c.isVariant() ? c.variants.variantComponents() : [c];
  for (const v of group) if (!seen.has(v.id)) { seen.add(v.id); allComponents.push(v); }
}
for (const c of allComponents) {
  const main = c.mainInstance();
  out.components.push({
    id: c.id, name: c.name, path: c.path, isVariant: c.isVariant ? c.isVariant() : false,
    variantProps: c.variantProps || null, variantError: c.variantError || null,
    tree: main ? shapeIR(main) : null,
  });
}
for (const page of penpot.currentFile.pages) {
  await penpot.openPage(page);
  const boards = page.root.children.filter(s => !(s.isComponentMainInstance && s.isComponentMainInstance()) && !(s.isVariantContainer && s.isVariantContainer()));
  out.pages.push({ id: page.id, name: page.name, boards: boards.map(shapeIR) });
}
return out;
