# Play tracks on a sheet

Characters and NPCs carry the boxes the manual prints beside their name: the
wounds, fatigue and wear a session leaves on them.

## What it does

- **Player characters** show three rows — `Ferite`, `Fatica`, `Consumo` — with
  four boxes each from the start. The empty sheet is the character's starting
  state, not invented play.
- **NPCs** show four rows — `Fatica`, `Ferite`, `Usura`, `Morale` — and start
  empty until the master gives them a capacity, because a crowd of extras does
  not all carry the same track.
- The control is one card under the identity image, titled `Tracciati`: a row
  of square marks on the left, the track's name and its `marked/total` readout
  under them, as the book prints them. Clicking a box marks up to that box,
  clicking the last marked box takes the mark back.
- The card answers the keyboard as well as the pointer: `←`/`→` mark and unmark,
  `Shift+←/→` take a box off or put one on, `↑`/`↓` change row. The row the
  keyboard is on is drawn with a dashed frame.
- The `−` / `+` that changes a capacity sits in a fixed column at the right edge
  of the box row, so growing the track never moves the control away from the
  pointer. It appears in writing mode; marks are play state, so whoever may
  write the sheet marks them without entering writing mode.
- A track carries at most six boxes. Four is what the manual prints and what a
  character starts with.
- Rights follow the document: the NPC's tracks belong to the master, a
  character's tracks to the owner of the sheet (and to the master).

## How it is built

`legacy/frontend-spa/src/components/editorial/Tracks.tsx` renders the rows it is
given — the two sheets differ only in data and rights. The kinds pass a
`TracksConfig` (`rows`, `capacity`, `load`, `save`) to `DocumentPage`, which
places the card under the face.

Server side, `GET`/`PATCH /api/worlds/{world_id}/characters/{character_id}/tracks`
mirrors the NPC endpoints: a `character_tracks` table with one row per
character, integer counts under a check constraint, and its own optimistic
version. The characters' rows are created with the character.

## Limits

- The maximum capacity is six boxes per track. A sheet that prints more needs
  a migration.
- Writes are last-write-wins, like the prose: the client sends no
  precondition.
