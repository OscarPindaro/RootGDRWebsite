# Writing documents on the page

The reading page is where a document is written: no separate edit form, no
"Modifica" page.

## What it does

- The page is **readonly at rest**. The pencil in the document bar is a mode
  toggle, not a focus: it turns writing on for the whole document, and off
  again. Nothing else changes when the mode turns on — no field opens by
  itself.
- In writing mode the blocks themselves are the editors. Clicking the name, the
  title, the summary or the body opens **its editor in place**, under its own
  label, and the block being written carries the red rule on its left edge
  (`editableBlockActive`). The layout does not move: the name keeps the display
  serif, the title keeps the serif italic of the subtitle role, the summary and
  the body keep the prose face and measure. The editors inherit family, weight,
  letter-spacing and line-height from the role; only the browser chrome is
  replaced (no focus ring, the red rule instead).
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

`DocumentPage` in `src/frontend-spa/src/components/editorial/document.tsx`
owns the mode and the open field; `IdentityField` renders the name and title,
`EditableProse` the summary, `BodyEditor` the markdown (CodeMirror) body. The
pages hand it their mutation API (`update`, `toggle`, `remove`), so the six
kinds share one surface.

## Limits

- A single client's saves are ordered; two browsers writing the same field at
  once keep the last arrival and lose the other without warning.
- The markdown editor has no preview split: closing it is the way to see the
  rendered result.
