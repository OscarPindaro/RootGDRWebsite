# Keyboard on a document

The page is walkable without a mouse: the same structure the reader sees is the
structure the arrows follow.

## What it does

- A block has two levels. **Selected**: it carries a frame and its text is
  rendered. **Writing**: its editor is open at the caret and the block carries
  the red rule. `Invio` opens, `Esc` closes and keeps the selection, `Esc` again
  leaves edit mode.
- `E` enters edit mode on `Nome` and leaves it from anywhere the caret is not in
  a text field; `P` publishes or returns to draft; `Y` copies the document's
  link; `Shift+Backspace` asks to delete; `?` opens the sheet that lists all of
  them. The document bar prints each command's key in its menu, so the bar
  teaches the keyboard.
- The page is two chains. In the text column `↑`/`↓` walk `Nome → Titolo →
  Descrizione` and stop at the ends. `←` moves to the identity column and `→`
  comes back to the block you left.
- In the identity column `↑`/`↓` move between the face and the tracks; `Invio`
  on the face opens the image panel. On the tracks card `←`/`→` mark and unmark,
  `Shift+←/→` take a box off or put one on, and `↑`/`↓` change row and leave the
  card at its ends.
- Inside the image panel `←`/`→` switch between the two columns — the upload and
  the history on the left, the emoji grid and the tints on the right — so `↓`
  from a tint stays there. `←` from the left column closes the panel; `Esc` does
  the same and returns the focus to the face.
- While writing, the arrows belong to the text; `Ctrl+↑/↓` and `Tab` leave the
  editor and move to the neighbour, with the pending write already sent.

## How it is built

The handlers live on `window` in `DocumentSurface`
(`legacy/frontend-spa/src/components/editorial/document.tsx`), so they work whether
the focus holds the page, an editor or a button. The page is described once as
two functions — `neighbourOf` for a chain, `acrossColumns` for the step between
them — and the keys call those instead of re-deriving the layout.
`legacy/frontend-spa/src/lib/shortcuts.ts` is the single table behind both the menu
labels and the sheet.

## Limits

- The chains are fixed: the block order is `Nome`, `Titolo`, `Descrizione`, the
  face, the tracks. A document with a new block needs a new chain.
- Keys are Latin letters and unmodified arrows; a keyboard layout that needs
  them for text still gets the text, because the handlers stand aside inside
  fields and editors.
