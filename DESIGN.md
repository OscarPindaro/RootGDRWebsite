---
name: Root GDR
description: A private campaign archive read like a printed atlas.
colors:
  primary: "#d1402a"
  primary-hover: "#b3311d"
  primary-bg: "#f6e2dd"
  neutral-bg: "#f3efe4"
  neutral-bg-deep: "#e9e3d3"
  surface: "#fffdf6"
  surface-sunk: "#ebe5d6"
  ink: "#17150f"
  ink-soft: "#3b382d"
  muted: "#6d6858"
  hairline: "#d6cfbc"
  hairline-ink: "#17150f"
  cobalt: "#2c46a8"
  ochre: "#e0a327"
  forest: "#3c7a52"
  plum: "#7b3f8f"
  rail: "#14130e"
  rail-raised: "#211f16"
  rail-ink: "#efe9da"
  rail-muted: "#8d8776"
  rail-line: "#35321f"
  success: "#3c7a52"
  warning: "#b07a12"
  danger: "#b3311d"
  success-bg: "#e4efe7"
  warning-bg: "#f6ecd4"
  danger-bg: "#f6e2dd"
  info-bg: "#e2e6f4"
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
    letterSpacing: "-0.015em"
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  lede:
    fontFamily: "Newsreader, serif"
    fontSize: "clamp(1.1rem, 1.6vw, 1.32rem)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "0.7rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.16em"
rounded:
  default: "3px"
  sm: "2px"
  lg: "4px"
  full: "999px"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  6: "1.5rem"
  8: "2rem"
  12: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.default}"
    padding: "0 24px"
    height: "56px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.surface}"
    rounded: "{rounded.default}"
    padding: "0 24px"
    height: "56px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.default}"
    padding: "0 16px"
    height: "40px"
  field-outlined:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.default}"
    padding: "0 16px"
    height: "56px"
  alert-danger:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger}"
    rounded: "{rounded.default}"
    padding: "8px 12px"
---

# Root GDR — design system

## Overview

**Creative north star: the printed atlas.** The application is one bound
atlas volume of the campaign: paper faces, serif display set tight, ink rules,
one vermilion accent, colored plate images. Reading is primary; writing opens
in place over the same paper. The dark left rail is the atlas spine: black
against the paper, holding navigation and identity.

Geometry is stable: a control keeps its box across enabled, hovered, pressed
and selected states (feedback is color and underline, never resize). Motion is
short and quiet (180 ms) and collapses to none under reduced-motion. Shadows
are hard ink offsets — no blur — because the volume is printed, not floating.

## Colors

Paper neutrals carry the page: `neutral-bg` `#f3efe4` is the body paper,
`surface` `#fffdf6` the panel, `surface-sunk` `#ebe5d6` the filled grounds;
`ink`/`ink-soft`/`muted` are the three ink weights. Identity accents
(`vermilion` primary, cobalt, ochre, forest, plum) are book marks — used with
intent, never as decoration. The extended palette `p1`–`p12` exists for world
tints (twelve radure); components never hardcode one. The rail owns its dark
set (`rail`, `rail-raised`, `rail-ink`, `rail-muted`, `rail-line`) and never
borrows paper tokens. Status colors pair a base with its tinted bg
(`danger`/`danger-bg` …); on dark ground they adapt through rail-line
hairlines.

## Typography

Newsreader (variable serif) is the face of the volume: display sizes for
titles, lede for introduction paragraphs. IBM Plex Sans is the UI body;
IBM Plex Mono is the editorial voice for labels, eyebrows and keyboard hints
(`0.7rem`, letterspaced uppercase). Headings are margin-zeroed and always
serif. The measure for long text is `68ch`.

## Layout

The rail spine is `276px` on desktop (`--rail-w`), a `min(268px, 74vw)`
drawer under 900px with a scrim; the topbar exists only on that phone width.
Content renders inside a `.container` of `1220px` (wide: `1440px`) with a
clamped gutter `clamp(1.25rem, 3vw, 3rem)` and a bottom pad of 5rem. The one
global rhythm token is the spacing scale (`0.25rem` steps); blocks compose
with `--grid-gap` (1.5rem) and `--stack-gap` (1rem). Phone checks run at 390px.

## Elevation & Depth

Depth is drawn, not blurred: `--shadow-sm/md/lg` are hard ink offsets
(3/5/6 px solid `rgba(23,21,15,.9)`), and openable surfaces lift onto the page
with a `--lift-shift: -3px` + `--lift-shadow: 6px 6px 0 var(--ink)`. Menus and
dialogs sit above with a hairline border and the same offset shadow; no
backdrop blur anywhere. Focus is a 3px cobalt ring with 2px offset.

## Shapes

Corners are low-radius (`3px` default; `2px`, `4px` steps; `999px` only for
avatars). Rules are the shape vocabulary: `1px` hairlines in `--line` on
paper, `--rail-line` on the spine, and full-ink rules (`--rule-ink`) where a
surface meets paper. Text fields are outlined M3-style with a notched label:
the label starts as resting placeholder at the field's center, floats to the
notch on focus or content (12px), and the rule thickens to 2px in vermilion
while focused. A busy command grows an ink rule along its bottom edge — no
spinners.

## Components

- **Button** — `height: 56px` (md; 32/40/96/136 for xs/sm/lg/xl — stable per
  size), border `1px solid ink-rule`, radius `3px`, weight 500, tight leading.
  Primary: vermilion fill, `--clr-text-on-accent` text, hover steps to
  `#b3311d`. Secondary: transparent with hairline; hover strengthens the
  border. Text action: mono, uppercase, letter-spaced, ink underline — used in
  prose contexts, **dropped inside the dark rail** (hover fill instead).
  Disabled: `opacity: .45`. Phone: every command keeps a 44px touch floor.
- **Field** — outlined/filled; height 56px, inline padding 16px, label 16px
  resting → 12px floated; outlined draws a real notch (fieldset/legend); focus
  turns the rule vermilion (2px) or extends the filled bottom indicator with a
  1px shadow; error turns label+rule `danger`; supporting text 12px.
- **Alert** — tinted status block: `8px 12px`, radius 3px, 12px text;
  `danger` announces assertively (`role=alert`), the rest politely.
- **Menu** — hairline-bordered panel, radius 4px, hard-offset shadow, `4px`
  inset padding; items ≥ 28px+ (0.5rem+1.25rem padding), hover fill
  `--paper-deep` (rail: `--rail-line`); opened from the rail it adopts the
  dark palette.
- **UserMenu / rail foot** — identity row (Avatar 32px, name, email, chevron)
  at the rail foot; the foot stacks commands without underlines and separates
  identity with a hairline; search spreads its label and shortcut hint apart.

## Do's and Don'ts

- Do keep geometry stable across states; do not animate size on hover/press.
- Do use one vermilion accent per screen intent (the short `rule-accent`
  76×6px under titles) with the gradient variant only under the
  user's `gradiente` preference.
- Do put mono eyebrows above serif display for section openings.
- Do not invent blur, glow or soft shadows; depth is an ink offset.
- Do not introduce a second UI typeface or a second radius scale.
- Do not hardcode a world tint (`--p1`… are data, consumed by user selection).
- Do not use spinners for in-flight commands; keep the label, add the ink
  rule.
- Do keep reading surfaces free of chrome; the rail hides its drawer fully
  before content is consulted (`aria-hidden`), and the skip link stays first
  in the focus order.
