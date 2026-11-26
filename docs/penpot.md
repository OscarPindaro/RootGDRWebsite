# Designing the UI in Penpot

How this project uses Penpot to design pages before they are built. The
visual language and its rules live in [design_guide.md](design_guide.md) and
[frontend_guide.md](frontend_guide.md); this file covers the Penpot workflow.

## Three stages

Each stage adds fidelity and answers a different question.

| Stage | Question it answers | Penpot |
|---|---|---|
| Wireframe | What is on the page, where, in what order? | grey boxes and labels on a board, no colour or final type |
| Mockup | What does it look like? | wireframe plus the project's tokens (colour, type, spacing) |
| Prototype | How does the user move between screens? | mockup boards linked by interactions, in the Prototype tab |

The mockup stage may be skipped for a page when the existing prototype in
`prototypes/devin-prototype/` and the design tokens already fix the look. Go
from wireframe to a built page, and review the result against the prototype.

## Wireframing a page

A wireframe fixes structure only: which blocks exist, their priority, their
relative size, and the actions available. Questions to settle per page:

- What is the main thing the user came to see or do? It gets the most space.
- Which actions modify data, and which only navigate? Place them apart.
- Which content is embedded from elsewhere in the application (images, linked
  entities, documents)?
- How does the page change on a phone? Draw both widths.

### Example: character / NPC edit page

To be drawn. Decisions the wireframe has to make:

- position and size of the character image, and where it is replaced or cropped
- where the save, cancel and delete buttons go, and which one is primary
- where embedded content appears (linked pages, relations, media)
- what stays visible while scrolling long forms

## Prototyping in Penpot

In the Prototype tab, each board can be linked to others:

- **Trigger:** on click, mouse enter/leave, or after a delay.
- **Action:** navigate to a board, open or close an overlay (menus, dialogs),
  go back, or open a URL.
- **Animation:** instant, dissolve, slide or push.
- **Flow:** a starting board; the prototype can be shared as a link or
  played in view mode.

Use it to test sequences such as list → character → edit → save, not to
reproduce behaviour. Logic, validation and real data belong to the application.

## Conventions

- One Penpot file per area of the application; one board per page, one per
  width (desktop, phone).
- Name boards after the route (`/worlds/{id}`), so a board maps to a page.
- Penpot files are not tracked in Git. Export the final boards (PNG/SVG) into
  `docs/` only when a decision needs to be recorded.
