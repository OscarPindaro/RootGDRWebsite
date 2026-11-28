# Penpot experiment with an LLM — notes

Recorded 2026-11-28 on branch `penpot-experimentation`, after the first note in
[penpot-learning-2026-11-28.md](penpot-learning-2026-11-28.md). This one holds
what two published sources teach, the working loop we take from them, and a
roleplay exercise: the player-facing pages. It does not decide product scope.

## What the sources say

### Flex Layout (Penpot user guide)

The page is short; the useful part is that Penpot's layout is meant to be CSS,
not an approximation of it.

- Flex Layout can be added to any layer, group or board; **adding it to a
  selection wraps that selection into a board**. This is the origin of the
  "leftover rectangle" surprise: the wrapping is the feature, and the shape you
  started from stays as a child.
- Properties, all mirroring Flexbox: direction (row, row-reverse, column,
  column-reverse), wrap, align items (start, center, end), justify content
  (start, center, end, space-between, space-around, space-evenly), gap
  (row/column), padding (four sides), sizing (fix or fit, per axis).
- A child can be **static** (in the flow), **absolute** (out of the flow, placed
  freely) or z-indexed for overlap. Absolute is the escape hatch for a
  background that must not push siblings.
- Spacing can be dragged directly on the canvas; `Shift` edits opposite sides
  together, `Alt` all four at once.
- The three canonical examples: a button that grows with its text (padding, fit
  width), a list that fits its height (fix width, fit height, one card per row),
  and wrapping rows for galleries.
- Grid Layout is the two-dimensional sibling: rows and columns with `fr`, `auto`
  or pixel units, named areas, per-cell auto/manual/area placement. Same story:
  it is CSS Grid, and Inspect returns real CSS.

Consequences for this project: the rail is `fix` at 276 and the content column
grows (`fill`); a card body is `fit` height; text layers are `fit` width so a
label change does not need a manual resize. `align-items: stretch` is what makes
full-width blocks take the container width; `fill` on a child does the same for
the axis it is set on.

### A beginner's loop (Penpot blog, "UX projects for beginners")

Six steps, of which the first three are thinking, not drawing: understand the
problem, write a persona and requirements, map the journey into screens. The
drawing part is deliberately small.

- Penpot's advice for the wireframe: one board per screen, a device preset for
  consistency (not for precision), a wireframe kit dragged from the Assets
  panel, real labels, and Flex Layout on buttons and lists from the start
  because renaming a label later should not require nudging anything.
- Two screens are enough for a first flow. Budget 20–40 minutes.
- Write the review question next to the board ("Does this screen ask for the
  right information?"), so feedback lands on the structure instead of the
  colours.
- Do not shrink text to make a layout fit; change the layout.
- Prototype by selecting the trigger layer and dragging the connection to the
  destination board, then play in View mode.
- Export a PNG for a fixed version to review, because a rendered image and the
  export path can differ, and because a reviewer may not open Penpot.
- Test with two or three people: ask them to perform a task, watch what they do
  rather than what they say, then iterate. Penpot validates nothing about the
  product.

## The loop we adopt

1. **Brief, one paragraph, in the owner's words.** Who is the screen for, what
   task, what is out of scope.
2. **Boards first.** One per screen at 1440×900, plus 390×844 for the same
   screen when the phone changes the structure rather than the width.
3. **Wireframe with the kit.** Components and kit typography, greys, real
   labels, no measurements. Time-boxed: if it takes more than 30 minutes
   something is wrong with the brief.
4. **Connect and play.** One interaction per screen that matters, View mode,
   `→`/`←` between boards.
5. **Review with one person** against the written question. Rewrite the board,
   not the styling.
6. **Only then the mockup**: our tokens, our components, names that match the
   React components, auto layout everywhere. This is the page the generator
   reads; the wireframe page stays throwaway.

## Roleplay: the player-facing pages

Today the application is a master's tool: roles are anonymous, admin, master and
player, and a player gets the same pages **read-only, without the edit commands**
(`docs/features-implemented/final-pass.md`). The Giocatori section of world
settings is the master inviting players, not a player's surface. So anything
designed here is new product surface, and the exercise is to find out what a
player actually needs before proposing components.

Persona for the exercise: a player of an ongoing campaign, on a phone, between
sessions. Not the master. The task: catch up on what happened and check their own
character without reading a wall of prose.

Screens to wireframe, in this order, each answering one question:

| Board | Question the board must answer |
| --- | --- |
| `player / world home` | What does a returning player need to see first: last session, next session, their character, or the world's news? |
| `player / character sheet` | Which numbers and notes are read at the table, and which are only written between sessions? |
| `player / session recap` | How much of a session is a summary, how much is the log, and where do the other players' characters appear? |

Rules for this roleplay, so it stays honest:

- No master-only actions on the boards: no create, no edit, no settings.
- Phone first; the 1440 board only after the phone one holds.
- Anything that needs a backend decision (who may see a draft, whether a player
  sees other sheets) is written as an open question on the board, not drawn as
  if it were settled.

## Wireframe libraries worth knowing

- **Wireframes kit** (Penpot, 2023) and **Minimalistic Wireframing Kit** (Laura
  Kalbag, 141 components, 2024) — the two the official tutorial uses; either is
  a fine default. Both are throwaway material: their components are not ours.
- **Mobile Viewport Templates** (Philipp Rich) — useful when the phone structure
  matters and you want the board sizes right without thinking.
- The hub also carries **shadcn/ui Components**, which matters for the mockup
  side because the React plan settled on shadcn; but stock shadcn is not the
  editorial identity, so it is a reference for behaviour and anatomy rather than
  for looks.
- Criteria when picking a kit: neutral shapes, text styles for heading and
  paragraph, components named by role (header, list, card), maintained, and no
  attempt at brand. A kit that renders like the target product is a trap: it
  invites judging styling at wireframe stage.

## Next actions

- Finish one wireframe with the kit for `player / world home`, phone only, and
  play it in View mode.
- Keep the existing `worlds / desktop` boards on the `Wireframe` page as the
  master-side reference.
- No mockup, tokens or components until the three player boards agree with each
  other.
