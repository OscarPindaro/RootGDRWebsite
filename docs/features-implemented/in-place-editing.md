# Writing documents on the page

The reading page is where a document is written: no separate edit form, no
"Modifica" page.

## What it does

- The page is **readonly at rest**: the prose is rendered and does not open an
  editor, and no field announces itself. The pencil in the document bar (or `E`)
  is a mode toggle, not a focus: it turns writing on for the whole document and
  off again, and nothing opens by itself.
- Writing mode is visible as a place: the page's column sits on deeper paper
  inside an ink rule and the bar carries a `Modifica attiva` stamp, so the mode
  never has to be inferred from a filled button.
- In writing mode the blocks themselves are the editors. Clicking the name,
  the title or the body opens **its editor in place**, under its own label, and
  the block being written carries the red rule on its left edge
  (`editableBlockActive`). The text does not move: the name keeps the display
  serif and the title the serif italic of the subtitle role, at the same size,
  on the same line, with no box that replaces the text. The editors inherit the
  role's typography and only the browser chrome is replaced (no focus ring, no
  appearance, the red rule instead).
- The body is Markdown, edited in a CodeMirror surface themed as the page —
  paper background, the prose face and rhythm, no gutter, no active-line tint,
  no fold arrows — so writing looks like reading with a caret in it. The body
  takes its whole column: the reading measure of the static pages does not apply
  to a sheet whose text sits beside its portrait.
- Every change **autosaves**. The single-line fields save on `Enter` or on
  leaving the field (`Esc` leaves without writing); the markdown body saves 700
  ms after the last keystroke. There is no save button and no "show the result"
  step: the rendered text is what the reader sees when the editor closes.
- Saves are ordered by arrival and the **latest write wins**: the client does
  not send an optimistic precondition, so a second edit never fails with a
  version conflict. Returning an optimistic precondition is a recorded later
  ticket, for when two people edit the same document at once.
- Publication is a command, separate from writing: `Pubblica` / `Riporta a
  bozza` in the document bar. Editing a draft does not publish it, and
  publishing does not close the editor. Locking is not offered — the state the
  bar shows for a locked document is read-only, but no command sets it.
- An empty block is a real writing target: it keeps its height and shows the
  invitation in the document's own voice (`Aggiungi una descrizione…`,
  `Aggiungi una sintesi…`), drawn from an attribute so it never enters the
  Markdown source, the preview or the API.

## How it is built

`DocumentPage` in `legacy/frontend-spa/src/components/editorial/document.tsx`
owns the mode and the open field; `IdentityField` renders the name and the title,
`BodyEditor` the markdown body and its autosave. The pages hand it their
mutation API (`update`, `toggle`, `remove`), so the six kinds share one surface.

## Limits

- A single client's saves are ordered; two browsers writing the same field at
  once keep the last arrival and lose the other without warning.
- The markdown editor has no preview split: closing it is the way to see the
  rendered result.
