---
id: REQ-0026
requested_on: 2026-10-26
title: Article blocks as the shared vocabulary across game systems
---

# Article blocks as the shared vocabulary across game systems

## Problem being solved

The reading page has one shape — a name, a subtitle and one prose body — and the
whole meaning of a page is expected to fit that prose. That works for a rule
document. It does not work for the things the campaign actually needs to record.

A "Motivazione", a "Mosse", a list of equipment, a set of external references, a
place's portrait beside what is known about it: each of these is a small
structured thing. Today they are either prose the renderer cannot understand or
one-off fields on one kind, and the same concept is spelled differently for
different games — a character of one system has tracks and a motivation, a
character of another has none of it. The page then needs a different layout per
game, which is how a frontend turns into a set of templates nobody can change
safely.

The request is to give a page a **vocabulary of blocks** instead: named, typed
sections a document is composed from, so the same surface serves any campaign
and the difference between two games is which blocks a document uses, not which
code path renders it.

## Proposal

A document is a sequence of blocks. Each block has a kind, a title the author
writes, and a small, typed payload. The kinds worth having first:

- **prose** — the current body, unchanged: markdown with references.
- **list** — a titled list of short items (`Motivazioni`, `Mosse`,
  `Equipaggiamento`), rendered as a card with a bullet list.
- **tracks** — the quantized rows already built for characters and NPCs, now one
  block kind among the others instead of a fixed part of the sheet.
- **references** — a titled set of links to other documents (`Vedi anche`,
  `Citazioni esterne`), carrying its own grouping rather than a global panel.
- **identity** — the portrait, the tint and the short typed facts that belong
  beside it (age, species, allegiance, current place), as a labelled rail.
- **secrets** — a block only the master reads, rendered server-side per viewer.

The page then reads as the paper it imitates: the portrait and its rail on the
left, the blocks stacked in the right column in the author's order, citations
closing the page.

## What changes

- **Data.** A `blocks` table per document kind, or one polymorphic table with
  `kind`, `position` and a typed payload validated per kind. Position and kind
  are the only ordering facts; nothing is stored as HTML.
- **Rendering.** The server renderer walks the blocks and emits the same HTML
  the reader sees today, so the print stylesheet and the citations machinery
  keep working. Secrets are filtered here, by role.
- **Editing.** The page stops being "one body with in-place fields" and becomes
  "click a block, edit that block". The pencil mode stays as the way in, and
  autosave stays as the way out.
- **Templates.** A kind declares which blocks it offers (a character offers
  tracks and identity; a page offers prose and references). This is a constant
  in the backend, not a builder in the UI.

## What does not change

- Markdown stays the encoding of prose. CodeMirror stays the editor for that
  block for now: replacing it with a WYSIWYG block editor is a separate decision
  and not a prerequisite for this one.
- The reference, citation and backlink machinery.
- The printed-atlas identity: every block is composed from the same paper,
  rules, mono eyebrows and display faces, so a new block kind cannot arrive as
  an unstyled island.

## Open questions

- One polymorphic table with a validated payload, or one table per block kind.
  The first keeps migrations cheap and the query simple; the second keeps the
  schema honest. Recommendation: one table, payload validated by kind in the
  schema layer, revisited when a kind needs a real foreign key.
- Whether `secrets` is a block kind or a markdown fence inside a prose block.
  The fence is cheaper and covers the common case ("this paragraph is for the
  master"); a block is easier to find and to list. Recommendation: fence first,
  block only if secrets need their own metadata.
- Whether the identity rail's facts are fixed per kind or author-defined.
  Author-defined fields are the feature that turns this project into a CMS.
  Recommendation: a fixed set per kind, extended by migration when the campaign
  asks for one.
- How blocks interact with the existing `version` precondition and the
  last-write-wins policy: a block is a smaller write unit, so a per-block version
  is the natural place to bring the optimistic precondition back.

## Non-goals

- A category or template builder in the UI.
- A general-purpose block editor with arbitrary block types.
- Migrating existing bodies to blocks automatically. A document with a body and
  no blocks keeps rendering its body.

## Verification

Each block kind is done when a document composed of it renders on desktop and
phone in the same visual language as the current page, the reader sees exactly
what their role allows, and a browser edit persists through the API.
