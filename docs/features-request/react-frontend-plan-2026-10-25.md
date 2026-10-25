# React frontend plan — 2026-10-25

Discussion document. Not an approved specification: it lists settled decisions,
recommendations still open for veto, and the one decision that must be made
before scaffolding. A predecessor of the 2026-09-21 frontend mega-plan, same
role, but it considers replacing the rendering stack instead of consolidating it.

## Problem being solved

Reasons for considering a rewrite, in the owner's words and with the evidence
found in the repository:

1. **CSS cascade fights.** Two styling systems overlap (M3-derived library and
   editorial styles); load order decides winners (the `Button` border bug in
   the retrospective). The mega-plan consolidated the damage instead of
   removing the cause: hand-rolled CSS files per component, global cascade.
2. **Reinventing the wheel.** Dialog, DatePicker, Combobox, ConfirmDialog,
   Mark, ButtonGroup are hand-built JS+Jinja+CSS triples. Mature React
   libraries provide accessible, keyboard-correct versions of all of them.
3. **LLM obtuseness.** JinjaX is niche; agents confuse it with plain Jinja2,
   miss the catalog/props conventions, and there is little training data. The
   React + TypeScript + Tailwind ecosystem is the densest-documented frontend
   material models have seen.
4. **Slow edit/reload cycle.** JinjaX changes need a server round trip; Vite
   hot module replacement is under a second, no state loss.

What React does **not** fix by itself: visual parity work (the megaplan's core
effort) must be redone in the new stack; the editorial identity still needs one
styling system chosen deliberately. The parity goal from the prototypes and the
megaplan's settled product decisions (autosave-only, navigation/editing modes,
`Giocatori` naming, etc.) carry over unchanged — they are stack-independent.

## Recommended stack (open for veto, not contested like the component choice)

- **Vite + React SPA**, TypeScript. The app is a login-gated tool; no SEO, no
  per-URL server rendering needs. The backend already exposes 87 JSON
  endpoints under the same cookies.
- **React Router** for routing. Keep every current URL — the e2e suite,
  bookmarks and the prototype map depend on them. UI copy stays Italian, URLs
  stay English (settled in AGENTS.md).
- **TanStack Query** for data fetching/cache/invalidation. This is what
  replaces htmx targeted updates: mutations declare which queries to
  invalidate. Plain `fetch` state does not scale to ~20 modules.
- **Why not Next.js:** its advantages (SSR, RSC, SEO) target public content
  sites; self-hosting it on the mini-server adds a Node runtime process to the
  Ansible deployment. Its static-export mode is a Vite SPA with extra
  conventions.
- **Why not Astro** (the likely "Astra" the colleague means; there is also an
  unrelated web-components library called Astra UI — verify with the
  colleague): Astro shines for content/marketing sites and renders islands of
  interactivity. Root GDR is one dense authenticated app; every screen is an
  island. Astro would end up as "Vite + React anyway", with its own conventions
  on top.
- **Deployment:** multi-stage build — `node` builds `dist/`, the existing
  FastAPI container serves it via `StaticFiles` (HTML fallback to `index.html`
  for client routes). No new runtime processes. E2E and compare harnesses keep
  working; screenshots target the SPA pages.

## Component source — settled: shadcn (2026-10-25)

React has three patterns for components ("how people create React components"):

- **Styled library** (MUI, Chakra, Mantine): `npm install`, theme-override your
  identity onto their props/classes. Many ready-made parts; but you fight a
  design system to impose the atlas identity — the exact shape of the M3 fight
  already lost once here. The team does have MUI conventions available.
- **Copied sources / shadcn model**: Radix behavior + Tailwind styles copied
  into the repo, owned and editable. Massive ecosystem, agents know it
  extremely well. Tailwind is a new paradigm for the team.
- **Headless primitives + own styles** (Radix Primitives, React Aria):
  unstyled, accessible behavior (dialog, menu, combobox, tooltip, tabs…), you
  write the editorial look with CSS Modules on the existing tokens. Closest to
  current habits; the wheel-invention stops at behavior, not at markup.

Settled: **shadcn-style ownership, two styling vehicles.** Components that need
real behavior (Dialog, Menu, Combobox, DatePicker, Tooltip) come from the
shadcn recipe — Radix behavior copied into the repository — restyled to the
atlas skin. Ported presentational primitives (Button, Field, Alert, Divider,
MediaFrame) keep their CSS as **CSS Modules** copied 1:1: transcribing the
tuned M3/atlas CSS (notch fields, busy rules, reduced-motion states) into
Tailwind utilities would risk the parity this migration protects. Tailwind is
the page/composition layer. The design tokens live in
`src/frontend-spa/src/styles/tokens.css` — verbatim copies of both `:root`
layers of `main.css` — so parity work happens on files the project owns.
Acceptance for scaffold and primitives remains visual parity with
`prototypes/devin-prototype/` (and, where no prototype page exists, with the
current JinjaX page).

## Owner's operating mode

Declared 2026-10-25: pages are described in prose directives ("a character
should be a card and contain these fields"); agents build them; the owner does
not hand-write markup and should not police styles per page. Consequence for
the stack choice: styles must live in the rebuilt `ui/` and editorial layers
and in one token file, with pages composing them — so agent improvisation per
page cannot diverge from the identity. Markup ownership is the agent's fix
loop: a wrong-looking page is repaired in their own `button.tsx`, not by
guessing a library's theme knobs.

## Compatibility and constraints

- **Auth** unchanged: cookie session + JWT, `dev-login` in dev, 401 → login
  route. The SPA is a static page; all authenticated calls hit the same API.
- **Markdown rendering stays server-side (settled 2026-10-25).** The backend's
  single renderer (`content/markdown.py`, including the `@[Name]` reference
  rule) remains the only Markdown renderer: the API returns rendered HTML
  next to the raw Markdown, pages display the HTML for reading and edit the
  raw text. Owner clarification: the clause in PRODUCT.md meant "content is
  stored as Markdown and the frontend renders it", not a no-JS browsing
  guarantee. PRODUCT.md's "readable without JavaScript" wording lapses at
  cutover (reword in the deploy ticket); the storage-and-rendering model is
  preserved.
- **The JSON API becomes the only frontend contract.** Gap-analysis ticket:
  for each of the 78 view endpoints find its JSON twin or list missing ones
  (view form POSTs, htmx-only behaviors). Views retire at cutover.
- **Editor and drawings — deferred (2026-10-25).** The ~6,600 lines of
  working vanilla JS (canvas engine, editor with live preview, reports) stay
  as they are for now, rather than being wrapped during migration. Browsing
  and structured-data surfaces migrate first; document detail pages, which
  embed the editor, stay on the JinjaX stack until the editor work is taken up
  again. The same-origin strangler makes the mix workable.
- **Documents/autosave/concurrency** model (megaplan settled decision 1) is
  preserved as is.
- **Tests:** integration suites (JSON) keep passing untouched; the e2e suite
  stays as the flow gate with htmx-swap assertions updated for SPA
  interactions; the JinjaX component test suite and the harness frontend test
  mode retire, replaced by Vitest with React Testing Library once the rebuilt
  common components land; `harness compare` and `harness screenshot` retarget
  the SPA, prototypes remain the visual contract.

## Draft ticket phases (scale: 34 pages, ~66 components to rebuild)

1. **Decisions + gap analysis.** This document finalized; JSON-coverage map
   per module; page inventory from the 34 page components; Astra clarified.
   Done 2026-10-25: results in `react-migration-gap-analysis.md` (102 JSON
   endpoints, 78 HTML views, five small API gaps, six phase areas).
2. **Scaffold — slices a–b done 2026-10-25.** `src/frontend-spa/`: Vite app
   with React 19, Router 8, Query 5, Tailwind 4; both `:root` token layers
   ported verbatim into `src/styles/tokens.css`; fonts served from the shared
   `/static` mount; dev proxy to the work stack on 8001; production build
   verified. Login page live and verified: desktop and phone screenshots
   compared against the current app's login, real dev-login flow driven in
   the browser with the session asserted through `GET /api/worlds` (200); a
   public `GET /auth/options` endpoint added for it. The first primitives were
   ported as CSS Modules (Button, Field, Alert, Divider, MediaFrame) with the
   editorial type atoms in `styles/editorial.css`. Remaining in this ticket:
   shell + route protection, then the FastAPI catch-all serving `dist/`, and
   the `DESIGN.md` extraction (impeccable scan-mode pass) which is still
   pending.
3. **Common primitives on the chosen base** (Button, Field, Dialog with Radix,
   Menu, Combobox, DatePicker, Tooltip…), each checked against the prototype.
4. **Editorial layer** (Masthead, Crumbs, Cover, EntityCard, StoryCard,
   StoryBand, Ledger, Row, DocIdentity, DocEdit, Metadata…).
5. **Areas, in this order:** auth/worlds list → world overview + navigation →
   collection lists and structured detail surfaces (characters, npcs, places,
   pages, stories, sessions, libraries) → reports/access/settings. Document
   detail pages and drawings remain on the JinjaX stack while the editor and
   drawings are deferred. Each area: e2e passing + desktop/phone screenshots
   vs prototype before cutover.
6. **Deploy + docs.** Ansible builds/serves `dist/`; feature manuals updated.
7. **Retire** the JinjaX layer, views and the component test harness once no
   route depends on them.

Strangler at route-tree level is feasible (FastAPI serves SPA and JinjaX pages
from the same origin during migration) and avoids a frozen development period;
recommended over a big-bang, at the cost of keeping both stacks alive for the
migration's duration.

## Open questions

1. Astra meaning — informational only: Astro is ruled out on use-case grounds
   regardless of what the colleague uses.
2. Whether the current UI feature set is frozen during migration (recommended:
   yes — new UI work pauses until the SPA reaches the current feature set;
   backend tickets unaffected).
