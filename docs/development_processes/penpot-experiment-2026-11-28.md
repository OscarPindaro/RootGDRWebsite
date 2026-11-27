# Penpot wireframe and prototype experiment

Recorded on 2026-11-28 against the SPA frontend (`src/frontend-spa`, post-cutover:
`frontend.enabled: false`). Subject: the characters collection, desktop and
phone. This is an experiment record, not a specification and not a ticket list.

## What was tried

One screen, all four stages, in a single Penpot file:

1. wireframe of the collection in three boards: list, empty state, phone;
2. tokens: primitives, semantic aliases and a light colour mode;
3. two components built from the wireframe: `Card Character`, `Card Create`;
4. mockup of the list and of the character document, both composed from those
   components, plus a clickable flow.

The Penpot file is local, in the `Drafts` project of the local instance
(`~/System/penpot`, http://localhost:9001), and named `Root GDR`. Penpot files
are not tracked in Git; the boards are reproducible from the scripts described
here and from `docs/penpot.md`.

## What is in the file

Boards on page 1, all named after the route they stand for:

| Board | Size | Stage |
|---|---|---|
| `characters / list` | 1440×1024 | wireframe, 4 cards + creation card + drafts |
| `characters / empty` | 1440×1024 | wireframe, empty state with the creation card only |
| `characters / list (phone)` | 390×1000 | wireframe, rail in the topbar, one column |
| `characters / list (mockup)` | 1440×1024 | mockup, tokens and component instances |
| `characters / detail (mockup)` | 1440×1024 | mockup, the document surface |

Token sets, all active:

- `primitives` — 50 tokens. Atlas surfaces and ink (`#fffdf6`, `#f3efe4`,
  `#e9e3d3`; `#17150f`, `#3b382d`, `#6d6858`; line `#d6cfbc`), the five identity
  accents and the dark rail, spacing 0–64 on the 4px grid, radii 0/2/4/8/999,
  hairline border 1, Minor Third type sizes 11–40, the three families
  (Newsreader, IBM Plex Sans, IBM Plex Mono) and three weights.
- `semantic` — 20 mode-invariant aliases: inset / stack / inline / gutter
  spacing, `radius.control|card|pill`, `border.rule`, and the type sizes
  `text.eyebrow|meta|body|lede|h1|h2`.
- `modes/light` — 19 colour aliases referencing primitives: backgrounds, text,
  border, primary action, rail, and four accents.

Validation run in the file: no unresolved references, no off-grid spacing, all
sets active. No dark mode was created.

Components: `Card Character` (surface, radius, border, serif name, title, owner
line above a rule) and `Card Create` (dashed border, plus, label, hint). Both
are token-bound.

Prototype: flow `Personaggi`, starting at `characters / list (mockup)`. Every
card navigates to `characters / detail (mockup)`; the `Personaggi` entry of the
detail rail navigates back.

## What worked

- **Wireframe before components.** The three wireframes produced the component
  list without guessing: the card, the creation card, nothing else. The two
  components are exactly what those boards needed.
- **Token tiers.** Primitive → semantic → light mode held: every colour alias
  resolved, and the mockup could be restyled by changing aliases only.
- **Real content from the running app.** Reading `CharactersPage.tsx`,
  `entity-card.tsx`, `collection-create.tsx` and `document.tsx` produced a brief
  precise enough to draw from, including the owner rule, the drafts section and
  the empty-state hint.
- **The MCP bridge works for real work.** One screen, all stages, driven by
  `execute_code`. With a dedicated browser window left on the file, the tab
  freeze reported in the Penpot issues did not occur during the session.

## What failed or cost time

- **The MCP server needed the MCP token even locally.** `execute_code` returned
  `No userToken found in session context` until the token was passed as
  `?userToken=` on the MCP endpoint.
- **`get-file` and `get-project-files` returned 404** because the imported files
  belong to a second profile (`oscar.pidaro@gmail.com`) on a different `Default`
  team. The automation account was added to that team; the personal access
  token still could not read the imported files' content until then.
- **Board names collided.** Masthead and card rows were all called `section`, so
  a later pass that walked `main.children` attached prototype interactions to
  the masthead texts instead of the cards. Renamed to `masthead` / `card-row`;
  the lesson is that names are addressed by code, so they must be unique per
  role.
- **Penpot drops the component group path at creation.** Naming a board
  `Card / Character` yields a component named `Character` with an empty path,
  and renaming with slashes appends path levels instead of setting the name.
  The components are therefore flat: `Card Character`, `Card Create`.
- **Plugin API traps hit in practice:** `layoutChild` is a getter whose fields
  are assigned one by one (assigning the whole object throws "object is not
  extensible"); text defaults wrap inside a narrow box, so `growType` must be
  set; a board filled by a grid layout collapsed its cells, so rows were built
  as flex boards; a card shorter than its content clips the last line.
- **`penpot.currentFile.createFlow` does not exist.** Flows live on the page
  (`page.createFlow(name, board)`), and a `navigate-to` interaction creates one
  automatically.

## Limits of what was produced

- The mockup covers two screens of one module. Nothing proves the token set
  holds outside characters.
- No variant matrix: the cards have no `draft` state, so the drafts section
  differs only in its text.
- Missing identity details the tokens do not express yet: hard-offset elevation,
  wide letter-spacing on eyebrows, section bottom rules.
- Typography is set on the text layers, not through `typography` tokens, so a
  type change still means touching each component.
- The phone mockup was not produced; only its wireframe exists.

## Where this leaves the process

The order to keep: brief from the running app → wireframe at both widths →
component list from the wireframe → tokens and components → mockup → flow.
The evidence for that order is the component list above: two components, both
asked for by the drawing.

What to settle before the next screen:

1. whether the token layer becomes the source of truth, with `tokens.css`
   generated from the Penpot export, or stays a copy;
2. how components get their variant matrices — by hand through the plugin API,
   or by adopting a kit that already has them;
3. whether the wireframe kit stays generic, or a small project kit is earned by
   repetition;
4. how a board is referenced from a ticket, so drawing and implementation do not
   drift apart again.

## Reproducing this

The automation lives outside the repository: `~/System/penpot/mcp.py` (a small
MCP client, streamable HTTP with the `userToken`) and `~/System/penpot/.env`
(`PENPOT_ACCESS_TOKEN` for the RPC API, `PENPOT_MCP_TOKEN` for the bridge).
Penpot itself runs on demand on `localhost:9001`; see `~/System/README.md`.

The official skills used are vendored in `.agents/skills/` (`penpot-foundations`,
`penpot-build-screen`, `penpot-component-factory`), installed from
`penpot/penpot-ai-kit`.
