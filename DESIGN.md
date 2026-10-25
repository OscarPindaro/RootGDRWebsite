---
name: Root GDR
description: A private, reading-first campaign archive for tabletop role-playing campaigns.
colors:
  paper: "#f3efe4"
  paper-deep: "#e9e3d3"
  surface: "#fffdf6"
  surface-sunk: "#ebe5d6"
  ink: "#17150f"
  ink-soft: "#3b382d"
  muted: "#6d6858"
  line: "#d6cfbc"
  line-ink: "#17150f"
  vermilion: "#d1402a"
  vermilion-deep: "#b93622"
  cobalt: "#2c46a8"
  cobalt-deep: "#243a8c"
  ochre: "#e0a327"
  ochre-deep: "#cf9418"
  forest: "#3c7a52"
  forest-deep: "#336946"
  plum: "#7b3f8f"
  plum-deep: "#66347a"
  rail: "#14130e"
  rail-2: "#211f16"
  rail-ink: "#efe9da"
  rail-muted: "#8d8776"
  rail-line: "#35321f"
  success: "#3c7a52"
  warning: "#b07a12"
  danger: "#b3311d"
  identity-vermilion: "#d1402a"
  identity-orange: "#d97a26"
  identity-ochre: "#e0a327"
  identity-olive: "#8a9a2b"
  identity-forest: "#3c7a52"
  identity-turquoise: "#1f7a7a"
  identity-sky: "#3f7fb0"
  identity-cobalt: "#2c46a8"
  identity-indigo: "#4a3f8f"
  identity-plum: "#7b3f8f"
  identity-rose: "#c2506f"
  identity-clay: "#8a5a3c"
typography:
  display:
    fontFamily: "Newsreader, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(2.1rem, 4.4vw, 3.4rem)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  display-sm:
    fontFamily: "Newsreader, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(1.5rem, 2.6vw, 2.05rem)"
    fontWeight: 500
    lineHeight: 1.08
  display-xl:
    fontFamily: "Newsreader, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(2.6rem, 6vw, 4.6rem)"
    fontWeight: 500
    lineHeight: 0.98
  lede:
    fontFamily: "Newsreader, Iowan Old Style, Georgia, serif"
    fontSize: "clamp(1.1rem, 1.6vw, 1.32rem)"
    fontWeight: 400
    lineHeight: 1.5
  prose:
    fontFamily: "Newsreader, Iowan Old Style, Georgia, serif"
    fontSize: "1.16rem"
    fontWeight: 400
    lineHeight: 1.68
  body:
    fontFamily: "IBM Plex Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  eyebrow:
    fontFamily: "IBM Plex Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.7rem"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "0.16em"
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.78rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0.02em"
rounded:
  sm: "2px"
  md: "3px"
  lg: "4px"
  full: "999px"
spacing:
  sp-1: "0.25rem"
  sp-2: "0.5rem"
  sp-3: "0.75rem"
  sp-4: "1rem"
  sp-5: "1.25rem"
  sp-6: "1.5rem"
  sp-8: "2rem"
  sp-10: "2.5rem"
  sp-12: "3rem"
  sp-16: "4rem"
  sp-20: "5rem"
components:
  button-primary:
    backgroundColor: "{colors.vermilion}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "24px"
    height: "56px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "24px"
    height: "56px"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "0"
    padding: "4px 0"
  field-outlined:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "56px"
  pill-neutral:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    rounded: "{rounded.full}"
    padding: "0.15rem 0.5rem"
  entity-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "0"
    padding: "0.9rem 0.95rem 1rem"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0"
  tracks:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "0"
    padding: "0"
---

# Design System: Root GDR

## Overview

**Creative North Star: "The Printed Atlas"** (settled with the owner on
2026-10-25; "The Editorial Archive" is the earlier name of the same idea —
archive precision + printed-folio warmth — and remains the reading of the
metaphor below)

The interface is a campaign archive that reads like a printed folio and works
like a field document. Warm paper is the base surface; dark ink rules carry the
structure. A serif carries the campaign prose, a monospace carries metadata and
labels, and a compact sans carries the controls. Identity is expressed with flat
tint blocks and geometric marks, not gradients or decorative chrome.

This is an Operate surface with Read ambitions: the GM must complete a task
quickly, but the page should still feel like something worth keeping. Hierarchy
comes from type, rules and flat fills before it comes from elevation. The system
is dense, but the reading measure and the 44px touch target keep it usable.

**Key Characteristics:**

- Warm paper and letterpress ink as the base materials.
- One-pixel ink rules and barely rounded corners.
- Newsreader for reading, IBM Plex Mono for metadata, IBM Plex Sans for controls.
- Twelve flat identity tints, one per clearing or entity, with no gradients.
- Hard offset shadows only for surfaces that genuinely lift.
- Composition that responds to the width the content actually receives.

## Colors

The palette is a warm, low-chroma paper field with five saturated editorial
accents and twelve flat identity tints. Colour identifies content and state; it
does not decorate empty space.

### Primary

- **Seal Vermilion** (`vermilion`): the primary action, the focus rule, prose
  links and the short accent rule under a page title. It is the command colour.

### Secondary

- **Atlas Cobalt** (`cobalt`): focus rings, informational status and the dev
  role. It marks attention rather than action.
- **Harvest Ochre** (`ochre`): the rail mark band, selection and warm emphasis.

### Tertiary

- **Canopy Forest** (`forest`): success and the member role.
- **Ink Plum** (`plum`): a fifth editorial accent for identity blocks.
- **Deep variants** (`vermilion-deep`, `cobalt-deep`, `ochre-deep`,
  `forest-deep`, `plum-deep`): the hover state of a full accent fill.

### Neutral

- **Warm Archive Paper** (`paper`): the page field.
- **Paper Deep** (`paper-deep`): a recessed band or an active block.
- **Off-white Surface** (`surface`): a card, dialog or input field that sits on
  the paper.
- **Surface Sunk** (`surface-sunk`): filled fields and code backgrounds.
- **Letterpress Ink** (`ink`): primary text and structural rules.
- **Soft Ink** (`ink-soft`): long-form prose and secondary text.
- **Muted Ink** (`muted`): metadata, hints and secondary labels.
- **Hairline** (`line`): a quiet rule where a full ink rule would be too loud.
- **Rail Black** (`rail`, `rail-2`, `rail-ink`, `rail-muted`, `rail-line`): the
  dark navigation column and its own ink hierarchy.

### Identity Tints

The twelve `identity-*` colours are flat clearing identities. They appear as
solid fills behind geometric marks, as a single accent rule, or as a left rule
on a document; they are not used as gradients and they do not replace the
semantic status colours.

**The Paper-and-Ink Rule.** Structure is drawn with paper fills and one-pixel
ink rules. A surface earns a shadow only when it lifts above the page.

**The One Command Accent Rule.** Vermilion is the command colour. The other
accents identify content, role or clearing; they do not compete for the primary
action.

## Typography

**Display Font:** Newsreader (with Iowan Old Style, Georgia, serif)
**Body Font:** IBM Plex Sans (with system-ui, sans-serif)
**Label / Mono Font:** IBM Plex Mono (with ui-monospace, monospace)

**Character:** An editorial serif for the campaign voice, an engineered sans for
controls, and a monospace for the machine-like facts: dates, counts, labels and
keys. The pairing keeps the archive readable while the controls stay precise.

### Hierarchy

- **Display** (500, `clamp(2.1rem, 4.4vw, 3.4rem)`, 1.02): page titles and the
  world name. Use the `display-sm` and `display-xl` variants when the page needs
  a quieter or a louder title.
- **Lede** (400, `clamp(1.1rem, 1.6vw, 1.32rem)`, 1.5): the standfirst under a
  title, limited to 56ch.
- **Prose** (400, `1.16rem`, 1.68): the reading body, limited to 68ch.
- **Body** (400/500, `1rem`, 1.6): controls, navigation and supporting UI.
- **Eyebrow** (500, `0.7rem`, `0.16em`, uppercase): section labels and metadata
  headings.
- **Mono** (400, `0.78rem`, `0.02em`): dates, counts, keys and readouts.

**The Three-Voice Rule.** Serif for reading, sans for controls, mono for
metadata. Do not use the serif for buttons or the mono for long prose.

**The Reading Measure Rule.** Prose stops at 68ch. A wider window gives the
document more margin, not a longer line.

## Layout

Pages render through the global container: a maximum of 1220px, or 1440px for a
wide collection, with a fluid gutter and a reading measure inside it. The shell
adds a 276px dark rail on desktop; below 900px the rail becomes a drawer and a
paper topbar takes over.

A document page is one main column plus an optional 16rem backlinks column. The
document head holds a portrait between 11.25rem and 15rem beside the identity
column; the prose follows underneath. Both tracks can shrink, and composition
changes by the width the document actually receives: at 53.75rem the backlinks
stack under the document, and at 34.5rem the portrait moves above the identity.
Collections use auto-fit grids with minimums for cards, covers, stories and
quick references.

**The Container-Width Rule.** A layout changes when its content loses room, not
when the viewport crosses a number. Prefer container queries for document
composition and viewport queries for the shell.

**The One Measure Rule.** One reading column at a time. Do not solve a narrow
document by shrinking body type or by forcing the prose beside the backlinks.

## Elevation & Depth

The system is flat at rest. Paper sits on paper, separated by ink rules; a
surface lifts only when it behaves like a floating object. Shadows are hard
offset blocks with no blur, matching the printed-atlas language. Focus is a
separate signal: a cobalt ring, not a glow.

### Shadow Vocabulary

- **Small lift** (`box-shadow: 3px 3px 0 rgba(23, 21, 15, 0.9)`): tooltips and
  small raised tags.
- **Card lift** (`box-shadow: 5px 5px 0 rgba(23, 21, 15, 0.9)`): cards that are
  meant to sit above the page.
- **Dialog lift** (`box-shadow: 6px 6px 0 rgba(23, 21, 15, 0.85)`): dialogs,
  menus and the command palette.
- **Focus ring** (`0 0 0 3px rgba(44, 70, 168, 0.25)` for component-level focus,
  and a 3px solid cobalt outline for the global `:focus-visible`): attention,
  not elevation.

**The Flat-by-Default Rule.** A surface is flat unless it can be dismissed,
moved or opened. Soft ambient shadows, glassmorphism and blurred depth are not
part of this system.

## Shapes

Corners are barely rounded: 3px for the base radius, 2px for the small radius,
4px for the large radius, and a full capsule only for pills. Borders are 1px
ink rules; a 2px strong rule is reserved for an active or selected edge. Filled
surfaces are flat; the one gradient exception is the three-tint accent rule
selected by the `gradiente` preference.

Portraits and media frames use the 4/5 portrait ratio; the wide media frame uses
16/7. The identity mark is a square with a flat tint, not a rounded avatar. The
accent rule under a page title is a short, thick bar; it is an identity atom, not
a divider.

**The Barely-Rounded Rule.** If a surface is not a pill, its corner stays at 4px
or below. Do not introduce large radii, floating cards or soft chrome.

## Components

### Buttons

A low-radius rectangular control with an ink rule and a flat fill. The geometry
is stable across enabled, hover, pressed and selected states.

- **Primary:** Seal Vermilion fill with Off-white Surface text; 56px medium
  height, 24px inline padding, 3px radius.
- **Secondary:** transparent fill with a Hairline border and Letterpress Ink
  text; hover strengthens the border to Muted Ink.
- **Text:** a monospace, uppercase action with an ink underline; used for
  small in-place commands such as “Svuota”.
- **Sizes:** `xs` 32px, `sm` 40px, `md` 56px, `lg` 96px, `xl` 136px. On a phone
  every button keeps a 44px minimum height; a disabled button keeps its box and
  drops to 45% opacity.

### Fields

The text field follows the Material 3 filled and outlined anatomy with the atlas
skin. The outlined variant draws a full ink rule with a notch; the filled
variant draws a bottom rule on Surface Sunk. Both are 56px tall, use the 3px
radius and float their label to the top on focus or when populated. Focus uses
Seal Vermilion; errors use Danger and keep the same geometry.

### Pills

A capsule with an ink rule, a flat tinted fill and a monospace, uppercase label.
Status, role and product variants exist; the selected or important variant may
invert to Letterpress Ink with paper text. A dashed border marks a draft or an
NPC where the content is not an ordinary published item.

### Entity Cards

A portrait-first card: a 4/5 media frame, then the name, the title and the owner.
The frame is an ink rule on Off-white Surface, with no radius and no shadow at
rest. An NPC card adds a small dashed “NPC” badge and a dashed owner rule; the
title and owner use muted ink.

### Dialog

A paper surface with a 4px radius, an ink rule, a hard 6px offset shadow and a
40% black backdrop. The maximum width is 480px; on a phone it becomes nearly
full width and its body scrolls. The close control keeps the 44px target.

### Navigation

The desktop rail is a 276px dark column with its own ink hierarchy: Rail Black
background, Rail Ink text, Rail Muted secondary text and a Rail Line rule. The
world mark is a square with an ochre field and a vermilion band. At 900px the
rail becomes a drawer and the paper topbar appears with the world name, search
and the current page actions.

**The rail foot (owner note 2026-10-25):** the foot stacks the quiet commands
(search with its spread keyboard hint, report) without the text action's
editorial underline — the hover fill carries the affordance; one hairline
separates the commands from the identity row. Low-frequency commands fold into
the identity menu when their surfaces port.

### Document Composition

A document is a portrait or media column beside an identity column, followed by
the prose. The identity column carries the name, title, summary, play tracks and
the body. The backlinks are a separate 16rem column. The composition collapses by
container width: backlinks first, then the portrait above the identity. The face
is a 4/5 frame; the editable image state may replace it with the image editor
without changing the composition.

### Play Tracks

The current NPC and character play-track control: four optional rows (Fatica,
Ferite, Usura, Morale for NPCs), each with a label, a row of 24px square marks
inside a 44px target, a monospace `marked / capacity` readout and a text
“Svuota” action. Master-only capacity configuration is disclosed under a
“Configura capacità” summary. The marks are flat ink fills; the control uses the
same rules and paper as the rest of the document.

## Do's and Don'ts

### Do

- **Do** use 1px ink rules and paper fills to organise the page.
- **Do** keep the serif for reading, the sans for controls and the mono for
  metadata.
- **Do** let identity tints fill flat areas or mark a single edge.
- **Do** use hard offset shadows only for cards, dialogs, menus and tooltips.
- **Do** keep prose at 68ch and preserve the 44px phone target.
- **Do** change composition by container width when a document loses room.

### Don't

- **Don't** introduce soft, blurred or ambient shadows, glassmorphism or glow.
- **Don't** use gradients for identity surfaces; the three-tint accent rule is
  the exception.
- **Don't** round buttons or cards beyond 4px, except for pills.
- **Don't** give more than one action the vermilion command accent.
- **Don't** shrink body type or squeeze the prose to keep a desktop composition.
- **Don't** add a new palette, type family or component skin outside the token
  layer.
