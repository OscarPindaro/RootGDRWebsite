# Learning Penpot by hand — log

Started 2026-11-28 on branch `penpot-experimentation`. The goal is to learn the
tool by hand (wireframe, mockup, components, prototype) while drawing the
`/worlds` page of the SPA, so the file can later be read by an LLM and by
`tools/penpot2react`. This is a learning log, not a specification. Penpot files
are not tracked in Git (see [../penpot.md](../penpot.md)); what is written here
are the moves and the traps, not the file.

## How we work

- Follow published material instead of improvised steps. Primary tutorial:
  <https://penpot.app/blog/tutorial-creating-wireframes-with-penpot/> (Laura
  Kalbag, Penpot, June 2024). Second reference for the tool itself:
  <https://penpot.app/courses/>, block 1 Fundamentals, which includes a
  shortcuts lesson and a lesson on organizing pages, boards and layers.
- Board first, content inside: `B`, then `R` / `T`. `Ctrl+Alt+G` ("Create board
  from selection") is for the opposite case, content that already exists.
- Flex layout on containers from the wireframe on; both the Penpot beginner
  guide and our own `penpot2react` needs point the same way.
- Real text labels, not grey bars: the text layer name becomes the prop name and
  the element name in generated code.
- Exact values (type sizes, paddings, colours) belong to the mockup phase and to
  the tokens, not to the wireframe. Penpot's tutorial says the pixel-precise
  layout should not matter at wireframe stage.

## Traps found in 2.18 while doing it by hand

- **Wrap in board keeps the shape.** `Ctrl+Alt+G` on a single rectangle creates
  a board *around* it and leaves the rectangle inside as a child. In a flex
  column that child keeps its full height and pushes the real content down.
  Either delete it and move the fill to the board, or set it to `absolute` in
  the Flex element section. Creating the board first avoids the problem.
- **Strokes have no sides.** `Stroke` in the plugin API has one `strokeWidth`;
  per-side widths exist only as token properties (`strokeWidthTop`, …). A
  single-side rule therefore needs a stroke-width token, or a 1px shape in the
  wireframe.
- **Alignment has no stretch button.** The three icons in the Layout panel are
  start / center / end for align items; with none selected the value is
  `stretch`. Direction is the row of arrows next to them, justify content the
  second row.
- **`fill` sizing on a flex child** takes the parent width, which is what a
  full-width rail block needs; it is not the same control as `stretch`.
- **`shape.x` is absolute, `boardX` is relative.** A shape appended to a board
  keeps canvas coordinates: setting `x = 320` on a child of a board placed at
  7800 puts it at canvas 320, outside the board, where the board's clipping
  hides it. Nothing warns. The design panel still shows the board-relative
  number, so the shape looks placed. Fix: offset the child by the board's own
  `x`/`y`, or read `boardX` back after writing and assert it.
- **A clipped board exports blank** (`export_shape` returns the board fill with
  no content), which is how the mistake above surfaces. Blank exports from a
  board that has children mean those children are outside its bounds, not that
  the exporter is broken.

## Where the exercise stands

File `Nuovo File 2` on the local instance (<http://localhost:9001>), pages
`Wireframe`, `Mock`, `Componenti`. On `Wireframe`: `worlds / desktop`
(1440×900) with a `rail` board 276×900, flex column, stretch, and a `Top` block
276×56 with the `Root GDR` label still to add; the phone board is empty. Nothing
yet on `Mock` or `Componenti`: no tokens, no components.

## Open questions

- Which control in the Layout panel writes `alignItems: stretch` from the UI;
  the value was set through the plugin API to unblock the rail.
- Whether a single-side border is worth a stroke-width token at wireframe stage
  or should wait for the mockup, where tokens exist anyway.
