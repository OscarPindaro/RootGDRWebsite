// Audit of the design file, run inside the Penpot plugin by
// `harness penpot check`. Every check exists because something went wrong once:
// a board that clipped its own matrix, a stray glyph on the page root, a
// component whose variants collided, a rail entry with no label.
const findings = [];
const add = (level, check, detail) => findings.push({ level, check, detail });

const pageOf = (shape) => {
  for (const page of penpot.currentFile.pages) {
    if (page.root && page.getShapeById(shape.id)) return page.name;
  }
  return null;
};

const walk = (shape, visit) => {
  visit(shape);
  for (const child of shape.children || []) walk(child, visit);
};

// 1. Every page must be readable; a missing root cost us a whole rebuild.
const pages = [];
for (const page of penpot.currentFile.pages) {
  const children = page.root && page.root.children;
  if (!Array.isArray(children)) {
    add("error", "page-readable", page.name + ": the page root has no children");
    continue;
  }
  pages.push({ page, children });
  const boards = children.filter((c) => c.type === "board");
  const strays = children.filter((c) => c.type !== "board");
  for (const stray of strays) add("error", "page-stray", page.name + ": " + stray.type + " " + stray.name + " on the page root");
  for (let i = 0; i < boards.length; i += 1) {
    for (let j = i + 1; j < boards.length; j += 1) {
      const a = boards[i];
      const b = boards[j];
      if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) {
        add("error", "board-overlap", page.name + ": " + a.name + " overlaps " + b.name);
      }
    }
  }
  for (const board of boards) {
    if (board.clipContent) {
      for (const child of board.children || []) {
        const outside =
          child.x < board.x - 0.5 ||
          child.y < board.y - 0.5 ||
          child.x + child.width > board.x + board.width + 0.5 ||
          child.y + child.height > board.y + board.height + 0.5;
        if (outside) {
          add("error", "board-clipping", page.name + ": " + board.name + " clips " + child.name);
        }
      }
    }
  }
}

// 2. Components: unique names, no variant errors, a main instance on a sheet.
const components = penpot.library.local.components;
const seen = new Map();
for (const component of components) {
  if (seen.has(component.name)) add("error", "component-duplicate", component.name + " exists twice");
  seen.set(component.name, true);
  if (component.isVariant()) {
    const variants = component.variants.variantComponents();
    const broken = variants.filter((v) => v.variantError);
    for (const v of broken) add("error", "component-variant", component.name + ": " + v.variantError);
    const keys = new Set(variants.map((v) => JSON.stringify(v.variantProps)));
    if (keys.size !== variants.length) add("error", "component-variant", component.name + " has duplicate variant values");
    const main = component.mainInstance();
    if (!main || !pageOf(main)) add("warning", "component-orphan", component.name + " has no main instance on a page");
  }
}

// 3. Tokens: duplicates, unresolved references, off-grid spacing, bad colours.
const catalog = penpot.library.local.tokens;
const tokenNames = new Map();
for (const set of catalog.sets) {
  for (const token of set.tokens) {
    if (tokenNames.has(token.name)) add("error", "token-duplicate", token.name + " exists in two sets");
    tokenNames.set(token.name, token);
  }
}
for (const [name, token] of tokenNames) {
  const resolved = token.resolvedValue;
  if (resolved === null || resolved === undefined) add("error", "token-unresolved", name + " does not resolve");
  if (name.startsWith("spacing.") && typeof resolved === "number" && resolved % 4 !== 0) {
    add("error", "token-off-grid", name + " resolves to " + resolved + "px");
  }
  if (token.type === "color") {
    const value = String(token.value || "");
    if (value.startsWith("#") && value.length !== 7) add("error", "token-colour", name + " is " + value);
  }
}

// 4. Text: `em` letter spacing silently disables a typography token, and an
// empty text is a shape that `createText("")` should never have made.
for (const { page, children } of pages) {
  for (const board of children) {
    walk(board, (shape) => {
      if (shape.type !== "text") return;
      if (typeof shape.letterSpacing === "string" && shape.letterSpacing.includes("em")) {
        add("error", "text-tracking", page.name + ": " + shape.name + " uses " + shape.letterSpacing);
      }
      // A single space is how an icon-only button blanks its label on purpose.
      if (shape.characters !== " " && (!shape.characters || shape.characters.trim() === "")) {
        add("warning", "text-empty", page.name + ": empty text " + shape.name);
      }
    });
  }
}

// 4b. Token coverage: a literal that equals a token but is not bound to it,
// or a literal no token covers. This is the idea worth keeping from Token Lint:
// the catalog can be perfect while every screen paints raw hex.
const byValue = { color: new Map(), radius: new Map(), spacing: new Map(), fontSize: new Map() };
const remember = (kind, value, name) => {
  if (value === null || value === undefined) return;
  const key = kind === "color" ? String(value).toLowerCase() : Math.round(Number(value) * 100) / 100;
  if (!byValue[kind].has(key)) byValue[kind].set(key, []);
  if (byValue[kind].get(key).length < 4) byValue[kind].get(key).push(name);
};
for (const [name, token] of tokenNames) {
  const resolved = token.resolvedValue;
  if (resolved === null || resolved === undefined) continue;
  if (token.type === "color") remember("color", resolved, name);
  if (token.type === "borderRadius") remember("radius", resolved, name);
  if (token.type === "spacing") remember("spacing", resolved, name);
  if (token.type === "fontSizes") remember("fontSize", resolved, name);
}

const coverage = { colour: { literal: 0, match: 0, orphan: 0 }, radius: { literal: 0, match: 0, orphan: 0 }, spacing: { literal: 0, match: 0, orphan: 0 }, fontSize: { literal: 0, match: 0, orphan: 0 } };
const examples = [];
const noteLiteral = (category, kind, value, where, tokenHint) => {
  coverage[category].literal += 1;
  const key = kind === "color" ? String(value).toLowerCase() : Math.round(Number(value) * 100) / 100;
  const hits = byValue[kind].get(key);
  if (hits) {
    coverage[category].match += 1;
    if (examples.length < 25) examples.push({ where, value, tokens: hits, tokenHint });
  } else {
    coverage[category].orphan += 1;
  }
};

// Values inside a component instance come from the component: counting them
// measures the library, not the screens, and the instance does not expose the
// bindings. Stop at the instance.
const visitLiteral = (shape, visit) => {
  if (shape.isComponentInstance && shape.isComponentInstance()) return;
  visit(shape);
  for (const child of shape.children || []) visitLiteral(child, visit);
};

for (const { page, children } of pages) {
  for (const board of children) {
    visitLiteral(board, (shape) => {
      for (const fill of shape.fills || []) {
        if (fill.fillColor && !fill.fillColorRefId && !fill.fillColorGradient && !fill.fillImage) {
          noteLiteral("colour", "color", fill.fillColor, page.name + " / " + shape.name, "fill");
        }
      }
      for (const stroke of shape.strokes || []) {
        if (stroke.strokeColor && !stroke.strokeColorRefId && !stroke.strokeColorGradient) {
          noteLiteral("colour", "color", stroke.strokeColor, page.name + " / " + shape.name, "stroke");
        }
      }
      if (shape.borderRadius) noteLiteral("radius", "radius", shape.borderRadius, page.name + " / " + shape.name, "borderRadius");
      const flex = shape.flex || null;
      if (flex) {
        for (const key of ["rowGap", "columnGap", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft"]) {
          if (flex[key]) noteLiteral("spacing", "spacing", flex[key], page.name + " / " + shape.name, key);
        }
      }
      const bound = shape.tokens || {};
      if (shape.type === "text" && shape.fontSize && !bound.fontSize && !bound.typography) {
        noteLiteral("fontSize", "fontSize", Number(shape.fontSize), page.name + " / " + shape.name, "fontSize");
      }
    });
  }
}

const totals = Object.entries(coverage).map(([category, c]) => category + " " + c.match + "/" + c.literal + (c.orphan ? " (" + c.orphan + " senza token)" : "")).join(", ");
add("warning", "token-coverage", totals);
const boundless = examples.filter((e) => e.tokenHint !== "stroke");
for (const e of boundless.slice(0, 12)) {
  add("info", "token-literal", e.where + " · " + e.value + " = " + e.tokens.join(" | "));
}

// 5. Screens: fixed width, a rail, a content column, labelled navigation.
const screens = penpot.currentFile.pages.find((p) => p.name === "Screens");
if (screens && screens.root && screens.root.children) {
  for (const frame of screens.root.children.filter(
    (c) => c.type === "board" && !c.name.startsWith("group /") && !c.name.startsWith("nota /"),
  )) {
    if (Math.round(frame.width) !== 1440) add("error", "screen-width", frame.name + " is " + Math.round(frame.width) + "px");
    const bare = frame.name === "Login / desktop" || frame.name === "Error 404 / desktop";
    const rail = frame.children.find((c) => c.name === "rail" || c.name === "Rail");
    if (!rail && !bare) add("error", "screen-rail", frame.name + " has no rail");
    else if (rail && Math.round(rail.height) !== Math.round(frame.height)) {
      add("warning", "screen-rail", frame.name + ": the rail is " + Math.round(rail.height) + " on a " + Math.round(frame.height) + " frame");
    }
    if (!bare && !frame.children.find((c) => c.name === "content")) {
      add("error", "screen-content", frame.name + " has no content column");
    }
    if (rail) {
      walk(rail, (shape) => {
        if (shape.name !== "label" || shape.type !== "text") return;
        if (!shape.characters || shape.characters.trim() === "") {
          add("error", "screen-nav", frame.name + ": a rail entry has no label");
        }
      });
    }
  }
}

return findings;
