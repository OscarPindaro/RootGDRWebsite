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

## From design to React code

The goal is a redesign that can be used, not only looked at. Status of the
options below as found online (checked on GitHub and the Penpot help center;
most repositories are recent and small, so treat them as proofs of concept).
Nothing here has been tried on our Penpot (2.18.6) yet.

### What exists

| Layer | Option | Notes |
|---|---|---|
| Tokens | Penpot design tokens export in W3C DTCG format | Documented by Penpot: "without conversion". Style Dictionary turns DTCG into CSS variables or a theme. |
| Tokens | `penpot/penpot-export` | Official CLI, tokens to CSS/SCSS/JSON. Last update June 2024. |
| Tokens | `DesignPipe/exfig` | Colours, type, icons from Figma or Penpot to iOS, Android, Flutter, Web. |
| Reading a design | Penpot MCP server (`penpotapp/mcp`, already among the local images) | Reads components, tokens, layers, variants. Needs the file open in a browser tab, so it is awkward in CI. |
| Reading a design | Plugin API `penpot.generateMarkup()` / `generateStyle()` | Reachable through the MCP `execute_code` tool. Produces HTML and CSS, not React. Described in an unofficial guide (`mrf0xvn/penpot-mcp-guide`); not confirmed in Penpot's docs. |
| Whole pipeline | `andrewluxem/penpot-throughline` | Syncs tokens and components to a monorepo with a manifest and Style Dictionary. Pre-alpha, nothing runnable. Open questions: reading content without MCP (for CI), and light/dark token sets. |
| File structure | `macsystems/penpot-atomic-design` | Agent skill: naming formula, tokens first, variants, verified on Penpot 2.18. |

No documented case of a full Penpot to React pipeline in production was found.

### Recommendation

Use the standard parts and write only the small missing one.

1. **Structure the Penpot file first.** Tokens for every value, auto layout
   only, components with variants (a real construct since Penpot 2.10, so a
   variant property maps directly to a React prop), names that match the React
   components. This is the condition for generating code deterministically.
2. **Tokens: automatic.** Export DTCG, generate CSS variables with Style
   Dictionary. Tokens are per file, not per page; a painted "Foundations" page
   is not bound to anything.
3. **Components: generated skeleton plus LLM.** A script reads each component
   (through the MCP) and writes the React file: name, props from variants,
   styles from tokens and auto layout. The LLM fills what the script cannot
   know: semantic elements, accessibility, states, behaviour.
4. **Manifest.** A file in the repository maps each Penpot component to its
   React file and variants. The script reports components or shapes outside
   the rules instead of guessing.
5. **Pages: composed from components.** A board is a tree of component
   instances; it becomes JSX that imports the generated components. Data
   binding and API calls are written by hand or by the LLM.
6. **Generated and hand-written code stay apart.** The generated layer
   (appearance) can be recreated at will; the hand-written layer (logic)
   imports it. Otherwise regeneration overwrites manual edits.

Do not copy one of the projects above. Build the smallest path first: one
`Button` with variants and states, through Penpot, extraction, generation and
use in a page, and check what `generateMarkup` returns on our installation
before building more.

Open points: extraction without a browser tab (for CI), and light/dark token
sets. Neither blocks a manual run.

## Conventions

- One Penpot file per area of the application; one board per page, one per
  width (desktop, phone).
- Name boards after the route (`/worlds/{id}`), so a board maps to a page.
- Penpot files are not tracked in Git. Export the final boards (PNG/SVG) into
  `docs/` only when a decision needs to be recorded.
