i retraina# Creating a world: the flow around *I tuoi mondi*

Living note for the design work on the archive and the creation of a world. It
records what the product is, the decisions taken while reviewing the current UI,
the user stories we want to draw, and the questions still open. Wireframes and
mockups live in Penpot, page `Flows / worlds`; this file is the written half.

Written 2026-11-29, after reviewing the shipped `/worlds` and `/worlds/new`.

## What a world is

A world is where a story happens: one campaign, one table, one continuity. Two
different people can run sessions with the same names in different worlds, so a
name is unique **inside one archive**, not globally. The world is the unit the
player opens; everything else (characters, places, sessions, stories, pages)
belongs to exactly one world.

Membership decides what you see:

- **master** — owns the world, creates it, invites, edits everything.
- **player** — sees the worlds they were invited to, plays and writes their own
  characters.
- **viewer** — *proposed*: reads a world without writing. Not in the product
  yet; the archive and the create command must not assume only two roles.

## Decisions taken today

- **Only a master can create a world.** The command is not shown to players or
  viewers, not merely disabled.
- **World names are unique per archive.** Creating a duplicate is refused with a
  clear message. Content names inside a world stay free to repeat.
- **No volume badge.** It was a position in the list dressed as an identity:
  nothing in the product refers to "volume", and it moved when a world was added.
- **The cover is 16:9**, the standard crop, not the current 16:7.
- **The cover is chosen, not derived**: upload a file, or *generate* one. The
  generator makes Mondrian-style variants and lets you pick which colours go in.
- **The description is optional** and edited as Markdown with a live editing
  affordance, like the page description in the document surface — not a plain
  textarea behind a label. The Markdown editor component does not exist yet;
  wireframes show the slot, building it is a separate ticket.
- **Creation happens in a floating panel over the archive**, not on a full page.
  To be compared against the current page in the wireframes; the panel is the
  direction.
- **No drafts.** A half-created world is not a thing we want to explain.
- **The archive is ordered by use** (most recently opened first), so a dashed
  "create" card at the end of the grid fights the ordering.
- **Errors surface as a toast** on the side that explains and goes away, not as
  a block under the masthead.

## User stories

Each story is written to be drawn and later tested. Steps are the path through
the UI; acceptance is what "done" means.

### US-1 · The first world

*As someone with nothing in the archive, I want to create my first world without
hunting for a command.*

1. The master signs in and lands on `/worlds` with no worlds.
2. The archive shows an empty state: what a world is, in one line, and a primary
   `Crea il tuo primo mondo` action.
3. The action opens the creation panel.
4. Name, optional description, optional cover; `Crea mondo` creates and lands
   inside the new world.

**Acceptance.** The empty state has the action in it (no icon-only command); the
first screen of the product never dead-ends.

### US-2 · The second world, from a full archive

*As a master with a running campaign, I want to add a world without losing my
place.*

1. `/worlds` shows twelve covers, ordered by last use, with a search field and an
   operations row under the masthead.
2. The master activates `Nuovo mondo` from that row (or the `+` in the masthead).
3. The panel opens over the archive; the list stays visible behind it.
4. Creating closes the panel and opens the new world's overview.

**Acceptance.** Returning to the archive restores the current page, search
term, and scroll position. The new world is visible when it matches the
current search and page.

### US-3 · Landing inside a new world

*As a master who just created a world, I want to know where to start.*

1. The panel closes and the app opens the new world's overview.
2. The overview shows the empty sections with their own first actions
   (a first character, a first place, a first session).
3. A short note explains that members can be invited from the world settings.

**Acceptance.** A brand-new world is not a blank page: every empty section offers
its next step.

### US-4 · Changing my mind

*As a master, I want to abandon creation without leaving residue.*

1. The panel is open with some fields filled.
2. `Annulla`, `Esc`, or a click outside closes it.
3. Nothing is created; reopening the panel starts empty.

**Acceptance.** No half-created world, no draft prompt, no orphan rows.

### US-5 · A name that is already taken

*As a master, I want to be stopped before I create a confusing duplicate.*

1. The master types a name that exists in their archive.
2. The field says the name is taken, while typing or on submit.
3. `Crea mondo` stays unavailable until the name changes.

**Acceptance.** The message names the conflict and where it lives; the check does
not require a page reload.

### US-6 · A required name, an optional description

*As a master in a hurry, I want to start with a name only.*

1. Name only, description empty, cover untouched.
2. `Crea mondo` creates the world.
3. The world's identity shows a generated plate until a cover is chosen.

**Acceptance.** Description is never required; the cover has a good default.

### US-7 · Choosing a cover

*As a master, I want a cover that says something about the world.*

1. In the creation panel, the cover slot offers `Carica` and `Genera`.
2. `Genera` proposes Mondrian-style variants; a colour selection limits the
   palette.
3. The chosen cover is saved with the world and is stable afterwards.

**Acceptance.** The cover never changes on its own (today it is derived from the
list position); re-generation is an explicit action.

### US-8 · Preparing a table

*As a master, I want to bring my players in before the first session, whether
they already have an account or not.*

1. After creating, or from the world settings, the master opens `Membri`.
2. An email that already has an account is invited and appears in the list as
   pending until accepted.
3. An email without an account receives an invitation that creates it.

**Acceptance.** Both paths are visible in the same surface, with the state of
each invitation (in attesa, accettato, scaduto).

### US-9 · A player's archive

*As a player, I see the worlds I was invited to and no creation command.*

1. The player opens `/worlds`: covers with the `Giocatore` pill, search, no
   `Nuovo mondo` action.
2. The empty state for a player explains that a world arrives with an invitation.

**Acceptance.** No command the role cannot use is rendered.

### US-10 · Finding a world in a long archive

*As a master with many worlds, I want to reach one quickly.*

1. The operations row carries a search field that filters by name and
   description as I type.
2. Ordering is by last use, with the most recent first.
3. The result of a search that matches nothing offers the same create action.

**Acceptance.** Search is always present (not only past twelve worlds); it
survives the creation panel.

### US-11 · A failed creation

*As a master on a flaky connection, I want to know what happened and retry.*

1. `Crea mondo` enters a busy state; the form stays editable otherwise.
2. On failure, a toast explains the error (server unreachable, name taken,
   permission) and the panel keeps the values.
3. Retrying does not duplicate the world.

**Acceptance.** The error is actionable, it does not replace the form, and it
does not steal focus.

## Decisions from the wireframe review

- **The creation command lives in the operations row** under the masthead (03). The
  masthead `+` alone is too easy to miss and too small a target; the dashed card
  fights the ordering by last use.
- **The cast has two candidate presentations, in two separate views** (never two
  options inside one screen): `06A · Mondo · carte` — three 4:5 portraits with the
  whole image, no crop, name underneath; recognisable, heavy. `06B · Mondo ·
  avatar e nome` — a 40px circle and the name, one row per person; compact, fits
  seven people where the cards fit three. Chosen by looking at the two boards.
- **"Scena corrente" stays** even though the abstraction does not exist yet: it is
  the place the world is in, and the landing is weaker without it.
- **A new world only shows what is missing.** The other three zones appear when
  there is something to put in them.

All eleven stories have a board. The wireframing phase is closed: what remains is
the mockup with the real components, and the open questions below.

## Questions still open

- **Viewer role.** Does it exist as a third membership, or as a second kind of
  invitation? It affects the archive, the pills and the create command.
- **Where the creation command lives.** Three candidates to draw: the `+` in the
  masthead, a dashed card in the grid, and an operations row under the masthead
  with the search field. The row is the direction the review leaned to.
- **Duplicates.** Is the uniqueness constraint on the name alone, or on
  name+archive? Two worlds with the same name in one archive stay forbidden;
  nothing else needs to be unique.
- **Archive ordering.** "By last use" needs a field the API does not expose yet
  (the covers show `Aggiornato`, not `Aperto il`).
- **Markdown editor.** The component does not exist; the wireframes draw the
  slot, a ticket builds it.

## Wireframes (page `Flows / worlds`)

Drawn 2026-11-29 and re-drawn once the layout rules were applied properly. Stylized
wireframe language, one kit for the seven boards:

- three greys — paper `#FBFAF7`, bar `#DAD5C9`, line `#8C877C` — with full ink only
  for the primary action; mono uppercase labels for the structural parts
  (`STATO VUOTO`, `NOME`, `COPERTINA`); bars where the copy is not decided yet;
  dashed boxes for empty containers; one yellow note under each board.
- every container is a flex Board with its layout before its children; spacing
  bound to the `spacing.*` tokens; no absolute `x`/`y` except the panel veil and
  the panel itself, which are genuine overlays over the archive.
- the rail is drawn as its own structure (back link, swatch, name, seven nav rows,
  section label, commands, rule, user row), not as the real component;
- **ink means action, grey means text**: a heading is a grey bar, not a black one. A
  black bar that says nothing reads as a button, which is what happened to the
  panel's title in the first draw;
- the wireframe kit has three components on `WF / components`: **`WF Card`** (axis
  `Role`), **`WF Row`** (a 24px square and a text bar) and **`WF Dialog`**, the
  panel anatomy kept for every dialog: 720 wide, 32 padding, grey title bar with
  the copy inside, content slot, 1px divider, actions on the right with a ghost
  and a filled command. The archive creation panel is the reference; the rest of
  the mocks use the same anatomy. It has three variants — `Body=Create | Conflict |
  Error` — because a component copy cannot grow new children in Penpot, so the
  content is part of the variant; `04`, `05` and `10` are instances of it;
- the card is a wireframe component of its own: **`WF Card`** on the page
  `WF / components`, axis `Role` (Master, Player), so a card reads as one unit and
  cannot drift between boards. The name is prefixed `WF` on purpose: it lives in the
  same library as the real components and must never be confused with them.

| Board | What it asks |
|-------|--------------|
| `01 · Archivio vuoto` | Does the empty state carry the command? |
| `02 · Archivio pieno` | Operations row (search + command) over the grid, covers 16:9, order by last access |
| `03 · Ingresso dalla barra di operazioni` | **Chosen.** Search and command in a row under the masthead; the masthead `+` and the dashed card were drawn and discarded |
| `04 · Pannello di creazione` | Panel over the archive: name, Markdown, cover with upload/generate |
| `05 · Nome già usato` | Conflict message under the field, command disabled |
| `06A · Mondo · carte` | The four zones with the cast as full 4:5 cards |
| `06B · Mondo · avatar e nome` | The same zones with the cast as avatar and name, one row each |
| `06C · Primo accesso` | A brand-new world: the other zones do not exist, only *what is missing*, each block explaining what the piece is for |
| `08 · Membri e inviti` | One invitation surface for both cases: an account that exists enters at once, an email without one receives the invite; each row shows `accettato`, `in attesa` or `scaduto` |
| `09 · Giocatore senza inviti` | The player's empty archive: no create command, and the state explains that a world arrives with an invitation |
| `10 · Errore di creazione` | A side toast that explains and goes away, with the panel keeping its values so the retry is one click |
| `07 · Archivio del giocatore` | No creation command, worlds arrive by invitation |

Each board on the page carries a title band above it — number, name and a rule —
and a 1px edge around the frame, so the seven panels read as separate documents
instead of one long sheet. Inside the creation panel a rule separates the fields
from the commands, and the dialog hugs its content: a panel that leaves a third of
itself empty is not a panel, it is a box.

The next step is choosing the direction (the operations row is the leaning) and
drawing the mockup with the real components for the archive and the panel.
