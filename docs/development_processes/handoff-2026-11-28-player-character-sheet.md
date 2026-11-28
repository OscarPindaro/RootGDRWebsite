# Handoff — the player's character sheet (use case)

Written 2026-11-28 on branch `penpot-experimentation`. Durable note: unlike a
temporary handoff it is committed, so the use case survives the branch. It
describes **what a player needs**, not how it was explored in Penpot; the
visual side lives in [penpot-experiment-with-llm-2026-11-28.md](penpot-experiment-with-llm-2026-11-28.md).

## What is wanted

A player of a Root campaign, a member of the owner's table, needs the
application to hold their character: create it, keep it current during a
session, advance it, and write about it. Today the application is a master's
tool — roles are anonymous, admin, master and player, and a player gets the same
pages **read-only, without the edit commands** (`docs/features-implemented/final-pass.md`).
So this is new surface, not a variation of an existing screen.

Four phases, in the order the owner described them:

1. **Creation**, following the onboarding the playbook prints on page 21.
2. **State during a session**: resources, harm, fatigue, consumption.
3. **Advancement and change**, which overlaps creation because it edits the same
   fields.
4. **Chronicles and notes**, which the application already handles as documents.

## The character, as the manual defines it

Source: `MSE_Root-Playbooks.pdf`, pages 21–23 (local copy under
`/mnt/hdd1ntfs/Games/Root RPG/Playbooks/`). Read for this note; quoted facts, not
interpretations.

Creation is ten steps, and each one writes a field:

| Step | Field | Shape of the data |
| --- | --- | --- |
| 1 | Playbook | one choice; determines steps 7–10 |
| 2 | Name, species, details | text; species from a closed list of 14 |
| 3 | +1 to one stat (+2 max at creation) | five stats: Astuzia, Carisma, Destrezza, Fortuna, Vigore, each with a modifier |
| 4 | Past | questions with options plus free text; the last two mark prestige and repute on a faction track |
| 5 | Nature | one of two options |
| 6 | Motivations | two of four |
| 7 | Moves | three from the playbook, full rule text with triggers and outcomes |
| 8 | Rogue deeds | from the playbook, some preseeded, some chosen |
| 9 | Weapon skills | usually one of the bolded ones |
| 10 | Equipment | spend a starting value (9); carried, encumbered (4 + Vigore), max (encumbered ×2) |
| 11–12 | Bonds | up to six, each naming another vagabond; they carry mechanical effects |

Advancement (page 22) is a list of seven options and none of them adds a new
kind of data: +1 stat, a new move from the playbook (max 5), a move from another
playbook (max 2), up to two weapon skills (max 7), up to two rogue deeds (max
6), one more box on any harm track (max 6 each), up to two more relations (max
6). One advancement per motivation per session.

## What the application already has

- **Tracks as real state.** `docs/features-implemented/play-tracks.md`: player
  characters carry Ferite, Fatica, Consumo with four boxes each, capacity up to
  six, keyboard support, and rights that follow the document (the sheet's owner
  and the master). Server side: a `character_tracks` table with per-row
  optimistic version and `GET`/`PATCH` endpoints. This is the proven pattern for
  typed sheet data and the reason the rest is feasible.
- **Documents for prose.** Face, title, markdown body, links, in-place editing.
- **Collections** for characters, NPCs, places, sessions, stories, pages.
- **Read-only player view** of those documents.

## What is missing

Every field in the table above except the tracks. Concretely: the five stats with
their modifiers and advancement marks, the load arithmetic (carried, encumbered,
max), the chosen moves with their reference text, motivations, nature, bonds as
references to other characters, and the playbook-dependent lists (rogue deeds,
weapon skills, species). The concept of a **playbook** does not exist in the
application at all: without it, steps 1 and 7–10 cannot be rendered, because the
catalogue they draw from is per-archetype.

## The split to decide before any screen

- **Typed fields** (tables, endpoints, rights): stats, tracks, load, chosen
  moves, motivations, nature, bonds, playbook. These need validation and caps —
  "two of four", "three of five", "max 6 boxes" — which prose cannot enforce.
- **Prose** (documents, as today): past answers, story, session notes,
  chronicle.

## Open decisions, and who can settle them

1. **Who may change a sheet.** The tracks today belong to the sheet's owner and
   to the master. Extending that rule to stats and load is consistent; anything
   else needs a product decision. Owner.
2. **Where playbook content lives.** Bundled with the application (the manual is
   licensed material, check before shipping text) or authored by the master per
   world. This changes the model more than any screen does. Owner.
3. **Bonds as relations.** A bond names another character, so it is either a
   free-text field or a relation to a character in the same world. Relations
   give the master useful data and cost a join and a permission rule. Recommended:
   relations, with free text allowed when the other player is not in the
   application.
4. **Faction prestige and repute** (step 4) are two more tracks tied to a faction,
   not to the character. Whether they reuse the tracks table or get their own is
   a schema decision.
5. **Creation as one form or a sequence.** Ten steps with dependencies; the
   playbook has to be chosen first. Not urgent — it can follow the fields.

## Next step

Write the request for the smallest slice that proves the pattern: **stats and
load on the character sheet**, stored like the tracks, visible in the read-only
player view. It needs no playbook catalogue (the five stats are fixed) and no new
permissions rules, and it answers the question the master actually asked first:
can a player see and update the numbers that matter mid-session.
