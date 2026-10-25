# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The GM is the only current user. The first version is built and verified for the
Master of a world. Players are world members and readers; they are not the
current design target.

## Product Purpose

A private campaign archive for tabletop role-playing campaigns, initially Root.
It exists so the GM can prepare a session, consult the archive during play, and
record what happened afterwards in the same place. Success means the campaign is
readable as an archive and writing stays close to reading.

## Positioning

One world-scoped document model for characters, NPCs, places, sessions, stories
and pages. Content is stored as Markdown, rendered on the server, readable
without JavaScript, and written in place by the people allowed to edit it.
Structured bookkeeping lives beside the prose rather than replacing it. This is
not a virtual tabletop, a general wiki, or a full character-sheet application.

## Operating Context

The GM prepares and runs Root RPG campaigns using the local rulebooks and
notebooks. Interface copy is Italian; source code, URL paths, documentation and
commit messages are English. The application currently runs on a private single
server and is reached locally. Remote or public access is not a current
requirement.

## Capabilities and Constraints

Worlds and membership; Master-managed characters, NPCs, places, sessions,
stories and pages; player reading and player-owned characters; drafts, locks,
optimistic versions, image history and `@[Name]` references. The current scope
excludes per-item visibility, player editing beyond their own characters, a
canvas in the bookkeeping cycle, and public or multi-tenant hosting. Recovery of
deleted content and change-set undo are specified but not implemented yet.

## Brand Commitments

Working name: Root GDR. The name is provisional; a final product name is
undecided. No other binding brand commitment is recorded here.

## Evidence on Hand

The reference world in `seed/boschetto-di-smeraldo.yaml`, the prototype studies
under `prototypes/`, the local Root rulebook PDFs and the private session
transcript. The rulebook PDFs and transcript are local-only evidence and are
never committed or redistributed. No production campaign history, player
testimonials or external usage data is committed.

## Product Principles

- The archive is readable first; writing happens in the same page, on demand.
- One document model, with type-specific fields rather than a separate
  application per content type.
- The GM's preparation and the played history stay distinguishable.
- A mistake must remain recoverable; approval prompts are not a substitute for
  history.
- The GM's prose is the primary record; structure supports it.

## Accessibility & Inclusion

The frontend is held to WCAG 2.2 AA, with keyboard navigation, focus visibility,
phone layouts at 390px and enlarged text as part of the checks.
