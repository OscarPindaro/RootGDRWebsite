# World content wireframes

Review draft for NPCs, places, stories, sessions and the current player-character flow.
Desktop boards use a 1440x900 viewport; longer documents extend below it,
while the rail shows its first 900px. Phone boards use a 390x844 viewport
and extend when the content scrolls. No application behavior changes here.

## Review the wireframes

[Editable Penpot page: WF / world content](http://localhost:9001/#/workspace?team-id=80861f03-4868-81a5-8009-042ca2554110&file-id=db1d5dc0-6109-80c6-8009-0463f2baba1a&page-id=3850f96a-9cfc-806b-8009-05964f0bdd61)

| Boards | What to review | Static previews |
| --- | --- | --- |
| 01-05 · PNG | Master collection, name-only creation, full record, player text, and open vs. flippable reference | [Master](assets/world-content-wireframes/03-npc-master.png), [player](assets/world-content-wireframes/04-npc-player.png), [comparison](assets/world-content-wireframes/05-npc-card-comparison.png) |
| 06-08 · Luoghi | Atlas, name-only creation, clearing with a contained building and links to active conflicts | [Clearing](assets/world-content-wireframes/08-clearing.png) |
| 09-12 · Storie | Master collection, initial mode choice, Root blocks with an adjacent NPC card, and free-form Markdown | [Creation](assets/world-content-wireframes/10-new-story.png), [Root](assets/world-content-wireframes/11-story-root.png), [free-form](assets/world-content-wireframes/12-story-free.png) |
| 13-15 · Personaggi | The served React list, creation form and detail with their current behavior | [Creation](assets/world-content-wireframes/14-new-character.png) |
| 01 · PNG · Archivio Master / phone | Stacked search and filters, with one NPC's inline reference and private description expanded | — |
| 02 · PNG · Nuovo PNG / phone | Name-only creation with stacked cancel and create actions | — |
| 03 · PNG · Scheda Master / phone | Full NPC record in one column, including tracks, private knowledge notes, and public-description controls | — |
| 04 · PNG · Vista giocatore / phone | Player archive showing only the text shared with the table | — |
| 05 · PNG · Aperta o girabile / phone | Sequential comparison of the open reference and both faces of the flippable card | — |
| 06 · Luoghi · Atlante / phone | Master atlas with stacked filters and full-width place links | — |
| 07 · Luoghi · Nuovo luogo / phone | Name-only creation with stacked cancel and create actions | — |
| 08 · Luoghi · Radura / phone | Situation, active conflicts and contained places in the main view; relationships in a bottom sheet | — |
| 09 · Storie · Archivio Master / phone | Search and stacked Root and free-form story links | — |
| 10 · Storie · Nuova storia / phone | Title field and stacked mode choices showing Root selected | — |
| 11 · Storie · Struttura Root / phone | Clearing and conflict Markdown in one column, with the referenced NPC in an open bottom sheet | — |
| 12 · Storie · Forma libera / phone | Markdown and insertion actions in a single column | — |
| 13 · Personaggi · Elenco attuale / phone | Current character list with stacked links and the Master create action | — |
| 14 · Personaggi · Creazione attuale / phone | Current simple form with name, optional short description and save | — |
| 15 · Personaggi · Dettaglio attuale / phone | Current character detail with optional portrait, short description and body | — |
| 16 · Sessione · Archivio sessioni | Master archive with title search, recent sessions first and a creation action | — |
| 17 · Sessione · Nuova sessione | Creation form with a required title and in-world date, and an optional short description | — |
| 18 · Sessione · Dettaglio ed editor Master | Markdown session account and a separate private note editor; the saved note also appears under `Cosa sa` on the NPC sheet (03) | — |
| 16 · Sessione · Archivio sessioni / phone | Search and recent sessions in a single column, with bottom navigation | — |
| 17 · Sessione · Nuova sessione / phone | Stacked creation fields and full-width create and cancel actions | — |
| 18 · Sessione · Dettaglio ed editor Master / phone | Single-column Markdown editor with the Master-only notes shown in an open bottom sheet state | — |
| 19 · PNG · Anteprima vista pubblica | Master preview of the exact player-facing text, without changing visibility | — |
| 20 · PNG · Rivelazione al tavolo | Master confirmation that shares only the public description with the whole table | — |
| 21 · PNG · Giocatore senza rivelazioni | Player archive before the first reveal, with no private records or counts | — |
| 19 · PNG · Anteprima vista pubblica / phone | Exact public text in a single column, with separate actions to continue or return without revealing | — |
| 20 · PNG · Rivelazione al tavolo / phone | Bottom sheet confirms the text shared with the whole table; other fields stay private | — |
| 21 · PNG · Giocatore senza rivelazioni / phone | Empty player archive with the PNG tab still available and no private records or counts | — |
| 22 · Storia · Appena creata | Newly created Master-only Root story, with empty clearing, conflict, and development sections | — |
| 23 · Storia · Primo conflitto e radura | Linked clearing and first conflict editor, with an existing NPC card ready to insert beside the Markdown | — |
| 22 · Storia · Appena creata / phone | Master-only Root story with stacked empty sections and full-width actions | — |
| 23 · Storia · Primo conflitto e radura / phone | Linked clearing and Markdown editor in one column, with an open bottom sheet for selecting, previewing, and inserting an NPC card | — |
| 24 · Luoghi · Atlante giocatore | Read-only atlas with search and filters for published places | — |
| 25 · Luoghi · Dettaglio giocatore | Published clearing with its situation, controller, contained places, and paths, without editing controls or private conflict links | — |
| 26 · Luoghi · Modifica Master | Editor for a single containing place, current controller, path direction, and dated visit entries | — |
| 24 · Luoghi · Atlante giocatore / phone | Published-place atlas with stacked search and filters and full-width result links | — |
| 25 · Luoghi · Dettaglio giocatore / phone | Read-only clearing with its situation and contained places in the main view and public facts and paths in a bottom sheet | — |
| 26 · Luoghi · Modifica Master / phone | Stacked containment, faction, and path controls, with a separate bottom sheet for the visit date, event, and note | — |
| 27 · Pagine · Archivio | Master archive of published reference pages in menu order, with a draft creation action and a separate empty drafts section | — |
| 28 · Pagine · Dettaglio | Published reference page with its article, address and menu metadata, links to other pages, and Master edit and publication controls | — |
| 27 · Pagine · Archivio / phone | Stacked cards in menu order retain each page's position, slug, and update date; creation and the empty drafts section remain visible | — |
| 28 · Pagine · Dettaglio / phone | Published article and address in one column, with separate bottom sheets for secondary Master actions and links to other pages | — |
| 29 · Fazioni · Catalogo | Master catalog with search, a separate `Abitanti` category, and the new faction form open | — |
| 30 · Fazioni · Gestione | Master identity editor with separate assignments for place control and NPC affiliation, and deletion blocked while references remain | — |
| 29 · Fazioni · Catalogo / phone | Searchable catalog with `Abitanti` separate from faction cards and a bottom sheet for name-only creation | — |
| 30 · Fazioni · Gestione / phone | Stacked identity, place control, and NPC affiliation forms, with an explanation of why deletion is blocked | — |
| 31 · PG · Creazione guidata | Shared Master/player creation flow at the playbook-specific nature and motivations step | — |
| 32 · PG · Assegnazione al giocatore | Master confirmation before assigning a ready character to an existing world member without changing its sheet or play state | — |
| 31 · PG · Creazione guidata / phone | Stacked nature and motivation choices at step three, with a bottom sheet for all five steps and the choices made so far | — |
| 32 · PG · Assegnazione al giocatore / phone | Master confirmation with the existing-member selector and a bottom sheet for the character's details | — |
| 33 · Mondi · Ricerca senza risultati | Archive with a search that matches no worlds and an action to clear the filter | — |
| 34 · Mondi · Paginazione | Last page of a filtered archive, with the result range and the next-page control disabled | — |
| 35 · Mondi · Caricamento | First archive request in progress after sign-in, with search available and no results shown yet | — |
| 36 · Mondi · Errore di caricamento | Recoverable archive load failure with a retry action that preserves the search and page | — |
| 37 · Inviti · Accesso del destinatario | Shared sign-in form for an invite recipient, with registration and a proposed reminder to use the invited email | — |
| 33 · Mondi · Ricerca senza risultati / phone | Archive with the active search, a no-results message, and a full-width clear action | — |
| 34 · Mondi · Paginazione / phone | Stacked world cards and the last-page controls, with the active page and result range visible | — |
| 35 · Mondi · Caricamento / phone | First archive request in progress, with search available and no results or create action shown yet | — |
| 36 · Mondi · Errore di caricamento / phone | Archive load failure with the search retained and a full-width retry action | — |
| 37 · Inviti · Accesso del destinatario / phone | Signed-out invite handoff with stacked sign-in fields, registration and Google options, and the invited-email reminder | — |

The clearest cross-section review is **03 → 08 → 11**: the NPC's full record
and conflict reference share the same tracks, and the clearing links to the
conflict in its own story. These are static boards, not a wired prototype.
The campaign fixtures and copy are illustrative, not imported from the
manual. Portraits and animal SVGs are represented by placeholders.
Hypotheses are annotated beside the boards. All numbered boards on this page
have phone layouts. Final styling is not part of this pass.

[REQ-0021](REQ-0021-gm-campaign-bookkeeping.md) owns the existing domain
specification. Page details and user stories below are proposals unless
explicitly identified as a decision. The approved changes to NPC and story
visibility still need to be reconciled with the specification before
implementation. Story blocks should also be reconciled with
[REQ-0026](REQ-0026-article-blocks-vocabulary.md).

## Where the material comes from

- Manual, printed pages 43-54: playbook, name, species, look, nature, drives,
  bonds, reputation.
- Manual, printed pages 125-129: consumo, fatica, ferite.
- Manual, printed page 212-216: what makes an NPC worth writing, its four
  tracks and its weapon.
- Manual, printed pages 237-241 and the *Scheda della Radura*: clearing
  identity, history, current situation, visit log, important NPCs.
- Current application: `characters`, `npcs`, `places` are Markdown documents
  with name, title, short description, tint, animal or shape, drafts and locks.
  Character and NPC tracks already exist. Mentions and backlinks exist.

## The grammar shared by the three

Every entity uses the same three surfaces, so the atlas reads as one product:

1. **Collection** — the cards of what exists, the drafts, the creation command,
   search and filters.
2. **Document** — identity at the top, prose in the middle, a metadata rail and
   the tracks, backlinks and related items at the sides.
3. **Creation** — a small panel that asks only what is needed to name the thing
   and place it; the rest is written on the document.

The Master creates NPCs and places. The character flow retains the permissions
of the served React app. Draft and publication behavior varies by entity; the
NPC and story rules below take precedence over shared document patterns.
Tracks in the NPC reference are marked independently of prose. Mentions and
backlinks must respect the same visibility rules as direct document access.

## Personaggi

Keep the behavior of the served React pilot:

- **`/worlds/:id/characters`** lists accessible characters. Only the Master
  sees the create command in this UI.
- **`/worlds/:id/characters/new`** requires a name and accepts an optional
  short description. Save opens the created character's detail.
- **`/worlds/:id/characters/:character`** displays the existing detail:
  name, optional image, short description and body when available.

Boards 31 and 32 explore guided creation (US-C1, US-C4, US-C5) and assignment
(US-C2b) without changing the served React pilot. The Master and player use
the same guided choices, including nature. The Master can prepare a character
without assigning a player and later hand over the same sheet and play state.
Expanded sheet mechanics remain out of scope; consulting the current React
detail does not require restoring the legacy editor.

## PNG

An NPC is the Master's cast: it exists to be played in a scene, so the document
is a quick reference before it is an article.

### Pages

- **`/worlds/:id/npcs`** — the Master archive explores a compact roster with an
  expandable manual reference and filters for faction and usual place. Creation
  is Master-only. A separate player view explores displaying public text only.
- **`/worlds/:id/npcs/:npc`** — the quick reference:
  - identity: animal mark, name, species, occupation, look, faction, place;
  - motivation, what they want, what they would accept;
  - moves: ordered entries, title and optional description;
  - damage, equipment and possessions;
  - tracks: ferite, fatica, usura, morale;
  - private notes about what the NPC knows, potentially linked to a story or session;
  - prose body for history and secrets;
  - backlinks.
- **Creation** — name is sufficient; the remaining details can be added later.

### Manual reference and card comparison

In review on 2026-11-29 the user requested a comparison of the open quick
reference and the flippable card. Both remain candidates; neither has been
selected as the final presentation. A full NPC document page is also needed.

The *Abitanti Importanti* pages of Palude Salicornia (*Rovine e Spedizioni*,
printed pages 170-172) put a stat
block on the left — track boxes, motivation, moves, equipment — and the
description in a column beside it. The same NPC never has a page of its own
there: the clearing chapter is the whole document.

The full document and the contextual quick reference have different jobs:

- **Document page** — the full explanation: identity, look, history, relations,
  backlinks, plus the same stat block. This is where an NPC is written and read
  as a whole.
- **Manual-style reference** — tracks, motivation, moves, equipment and
  description, in the collection and alongside relevant story content. Its
  presentation is to be compared with the flippable card before selection.

The block is not a copy. It reads the canonical NPC and its tracks, so marking
morale beside a conflict and marking it on the document page are the same write.

### Identity and the animal mark

Decided in review on 2026-11-29.

- **Name, then title when it helps.** Same structure as characters and places:
  the name is the heading, the title is the optional line under it. The species
  is a property, not a second title.
- **Portrait or animal mark.** The NPC shows a portrait when one exists, otherwise the
  animal mark already used by the character sheets. The animal is stored as an
  emoji today; the wireframes draw the mark at the same size a portrait would
  take, so the two are interchangeable.
- **The emoji must render the same everywhere.** Decided: the marks ship as SVG
  assets, and the stored emoji stays as the key that selects them. A colour-emoji
  webfont is not reliable across browsers: Chrome, Firefox and Safari disagree on
  CBDT, COLRv1 and sbix, and the platform font wins when the glyph is missing.
  OpenMoji and Twemoji are candidates; verify the chosen assets' license and
  attribution before shipping. The existing records stay valid.

### What a player sees

Decided in review on 2026-11-29. This adds a rule REQ-0021 did not have; record
it there or in a follow-up request before implementing.

An NPC is Master material, but it can become public during play. Everything is
private; the only information players can see is the text explicitly entered in
**descrizione_pubblica**, once the Master makes the NPC public.

- **Master face** — everything: description, motivation, what they want and
  would accept, moves, equipment, tracks, prose.
- **Public face** — only **descrizione_pubblica**. Name, title, image, animal
  mark, faction, description, motivation, moves, equipment and tracks remain
  private. The Master can include a name or appearance in the public text.

The state is **one per NPC for the whole table**: the party knows them or it does
not. There is no per-player knowledge. Making an NPC public is a deliberate act
and opens **descrizione_pubblica** to the whole table. How this state interacts
with existing drafts still needs to be decided.

Existing NPCs start private under the new rule, including NPCs previously
visible to players. Their existing descriptions are not copied automatically
into public text: the Master chooses what to reveal for each NPC.

### User stories

**US-N1 · A name worth playing.** As a Master I can create an NPC with only a
name, open its page and complete the details later.
Acceptance: the NPC appears in the collection after a reload.

**US-N2 · Moves.** As a Master I add ordered moves, each a title with an
optional description. Acceptance: a title alone is valid; reordering keeps the
order after a reload.

**US-N3 · Tracks at the table.** As a Master I mark ferite, fatica, usura and
morale during a scene. Acceptance: each track has its own capacity; morale
marks persist and are not automatically reset between sessions.

**US-N3b · Possessions and knowledge.** As a Master I record an NPC's possessions
and what the NPC knows. A knowledge note lives on the NPC and can be linked
explicitly by tagging a story, or inherit the current story or session when
written from that context. The same note is available from the NPC and its
linked context, without creating copies. These notes remain private to the Master.

**US-N4 · Faction and place.** As a Master I say which faction the NPC serves
and where they are usually found. Acceptance: both are optional; the faction is
the same entity used by places and reputation.

**US-N5 · Groups.** As a Master I use one entry for a group of identical NPCs.
Acceptance: no roster or size arithmetic is required.

**US-N6 · What players see.** As a player I see only the
**descrizione_pubblica** of NPCs the Master has made public. Acceptance:
private fields and private NPCs are not exposed through pages, API responses,
images or derived links, including when a player requests a URL directly.

**US-N6b · Meeting someone new.** As a Master I make an NPC public for the
whole table and write **descrizione_pubblica** with what the players learned.
Acceptance: the private description stays private.

**US-N7 · The same NPC in two places.** As a Master I open the NPC from the
collection and from a story conflict and find the same data and the same marks.
Acceptance: no copies; marking in one place updates the other.

**US-N8 · The manual block beside a conflict.** As a Master I read a conflict in
a story and find the NPCs involved beside it, in the manual's two-column form.
Acceptance: the block shows the same tracks as the document page; it does not
scroll sideways on a phone; it can be collapsed when the conflict text is long.

## Luoghi

A place is a geographic entry: a radura, a building inside it, a forest between
two radure. The clearing is the one with a situation worth tracking.
The user wants to distinguish kinds such as a clearing, a building or another
kind of place; the complete list and how it is selected remain open.

### Pages

- **`/worlds/:id/places`** — the atlas: one featured place, then rows and cards
  with shape mark and tint; filter by kind, faction and containment; drafts.
  Creation is Master-only.
- **`/worlds/:id/places/:place`** — the place:
  - identity: shape mark, name, kind, tint, contained-in, current controller;
  - current situation in free text, with optional structured controlling faction;
  - connected paths;
  - characters and NPCs associated with this place;
  - points of interest;
  - history: founder, legendary figures, civil-war events, interbellum events;
  - visit log: date, the *la guerra continua* event, notes;
  - prose body;
  - backlinks.
- **Creation** — only a name is required; kind and other details can be added
  later. The presentation of the creation flow is still to be decided.

The Master can write the situation of a place in free text, including its
governor, problems and tensions when relevant. The controlling faction is a
separate optional field. The user accepted the trade-off that prose cannot be
automatically filtered by governor or type of problem.

### User stories

**US-P1 · A new place.** As a Master I create a place using only its name, then
add its kind and other details later. Acceptance: the place appears in the atlas
after a reload without requiring a kind or controller.

**US-P2 · An inn inside a radura.** As a Master I put a building inside a
clearing, and keep a temple outside both. Acceptance: containment is one
parent, never two; the temple is not drawn as nested.

**US-P3 · Who controls it.** As a Master I record the faction that currently
controls the place, separately from the claims written in a story. Acceptance:
Abitanti is a category, not a faction invented for the clearing; "no
controller" is different from Abitanti.

**US-P4 · People associated with a place.** As a Master I can associate a
character or NPC with their usual place. Acceptance: this association does not
claim that they are currently there, and it links to the existing sheet.

**US-P5 · The visit log.** As a Master I record a visit with its date, the *la
guerra continua* event and a note. Acceptance: visits are ordered; the event is
one of the printed six; a visit can be corrected without rewriting the history.

**US-P6 · The war continues.** As a Master I read what changed in this clearing
across sessions. Acceptance: the log is the clearing's own history and does not
duplicate the story's conflict text.

The user wants a place page to show the Master links to active conflicts
concerning it, with their titles and the stories they belong to. Conflict
content remains in the story rather than being copied to the place. Stories and
their conflict links are private to the Master.

**US-P7 · Paths.** As a Master I record which radure this one connects to.
Acceptance: a path is symmetric or explicitly one-way, and the other clearing
shows it.

**US-P8 · The player's atlas.** As a player I read published places and see the
current controller, but I have no creation or editing command.

## Stories and embedded cards

The user describes two ways to write a story: free-form or in a Root-style
structure. Stories are composed of blocks, including a variable number of
conflict blocks. The Root-style example includes a clearing description,
conflicts with references to characters, and what may happen if the vagabonds
never arrive. Reordering blocks in the Root-style structure is not a priority:
the free-form mode is available for a different arrangement. The number of
conflict blocks remains variable.

The Master chooses free-form or Root-style when creating the story. Switching
between the modes after creation is not a requirement.
Creation requires only a title and the mode, then opens the story. The clearing
and conflicts can be added later.

The story is envisioned as editable Markdown into which the Master can insert
NPC cards at the relevant point, like in the book, including appearance and
characteristics. Cards for player characters are not needed. A compact NPC
card can also appear beside Markdown text.
The user confirmed two adjacent columns on desktop: one for the text and one
for the card, rather than text flowing around it. Board 23 / phone proposes a
bottom sheet for selection and preview, with the inserted card placed below
the Markdown. NPC cards refer to the existing NPC and track state, not copies.

Stories are private documents for the Master, including existing stories.
They must not be exposed to players through direct URLs, APIs, search,
mentions, backlinks or conflict links on place pages. This changes the
currently implemented behavior, where published stories are readable by world
members.

## Fazioni

One world catalog referenced by places, NPCs and reputation. World settings
is a candidate location, not a decision made in this wireframe pass.

- Identity: name, description, symbol and tint.
- One `Abitanti` category per world, created with the world.
- The three canonical factions are suggested at world creation, not forced.
- A faction cannot be deleted while a place, NPC or reputation row references
  it: the Master is asked to reassign first.

## People and places

An optional usual place can be recorded for a character or NPC. It does not
imply their current presence. Who appears in a story or session belongs to that
context; there is no globally maintained current position for each person.
The mechanics and visual presentation of contextual participation remain open.

## Deferred

- Maps and drawings of the Boschi.
- Faction simulation, control changes computed from prose.
- Inventory engines, move dice mechanics, character attributes.
- Timelines and automatic event extraction from sessions.
- Visibility rules beyond the NPC public-text and story decisions remain deferred.

## Settled by the existing specification

These were open in the first draft of this note and are answered elsewhere; do
not reopen them as questions.

- **Radura is a kind of place.** REQ-0021/T06 settles kind, optional single-parent
  containment and current controller, with the clearing, inn, forest and temple
  as the cases to draw.
- **NPC visibility has changed.** The public-text decision above supersedes
  REQ-0021's original rule that published NPC content is readable by world
  members. Stories are also private to the Master, as stated above.
- **NPC moves and tracks.** REQ-0021/T03-T04 settle ordered moves with a title and
  optional description, and four independent tracks including morale.
- **Character expansion.** REQ-0021/T11-T13 settle playbook selection, tracks and
  reputation, and exclude attributes, selected moves and inventory.
- **Factions are a world entity.** REQ-0021/T05 settles the catalog, one
  `Abitanti` category per world, and same-world validation. Only the page that
  hosts the catalog is a visual choice.

## Open questions

1. **Contextual participation.** REQ-0024/FB-06 and FB-08 defer explicit
   involvement versus mention-derived suggestions for stories and sessions.
2. **Where factions live.** World settings, or a small page in the rail next to
   Personaggi, PNG and Luoghi.
3. **NPC reference and publication.** Select the open or flippable reference
   after review; decide how the public state interacts with drafts.
4. **Story details.** Review the placement of the no-intervention outcome and
   the block editing controls. The phone boards propose a stacked layout; the
   wireframes do not settle the storage model.
