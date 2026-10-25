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

Scope correction (2026-10-25): the deferred editor is the **drawings canvas**
only. Character, NPC and place creation and their document editing surfaces
stay in React — the document editor is in scope, not deferred.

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
   editorial type atoms in `styles/editorial.css`.

   **Slices c1–c2 done 2026-10-25:** `GET /auth/me` + integration tests; the
   session guard (`RequireAuth`/`RequireGuest`) with the me-query cached at
   the login handover; Avatar, the first Radix menu, UserMenu, Topbar, Rail
   (platform and world variants) and the phone drawer ported and
   screenshot-verified against the current app — the drawer class-hash bug
   was caught by screenshot and fixed. Deviation recorded: the Radix
   primitive is used directly instead of through the shadcn recipe, because
   the recipe would inject its default palette over the ported tokens;
   behavior stays Radix, the skin stays the ported CSS.

   **Slice d done 2026-10-25:** `frontend.spa_dir` config + catch-all in
   `server.py` (registered last; backend prefixes excluded; trailing-slash
   redirects mirrored for every method); five integration tests; a live
   cutover check with views off (client routes serve the shell, `/version`
   stays JSON); multi-stage Dockerfile (throwaway node stage, verified with
   `podman build --target spa`) and `spa_dir` enabled in `config.docker.yaml`
   (safe: the JinjaX views keep precedence for all their routes).

   **DESIGN.md done 2026-10-25:** committed at the repo root after the owner
   confirmed the language (north star "the printed atlas"). Correction while
   doing it: an incumbent DESIGN.md existed (added by the impeccable session,
   commit 6856664) and was silently overwritten first; it is restored
   (7a6062f) with only the deltas merged — the new north-star naming and the
   rail-foot rules from this session.

   **Worlds area done 2026-10-25:** the worlds list and the creation page are
   real SPA pages over the JSON API, with the viewer's role now carried by the
   world payloads (`viewer_role` on WorldResponse + route test) and the list
   position computed client-side for plate selection; the empty state, masthead,
   cover and pills are ported; an unknown address gets the styled error page;
   the browser flow (login → list → create → the API asserts persistence)
   is verified and desktop screenshots are compared with the current app.
   Tests: 20 Vitest component tests pass.
   Learned twice: the Vite dev server serves stale CSS modules after heavy
   edits — restart `npm run dev` before diagnosing rendering.

   **Overview slice done 2026-10-25:** the aggregate endpoint now also renders
   the world description for the masthead (`description_html`, single
   renderer); the SPA has the world rail (identity cell, sections with the
   counts, rail pages) through a world-scope route branch whose Shell lives
   inside the world payload provider — one rail per screen verified, back
   navigation and the platform rail restored on `/worlds`; the overview page
   carries the quick strip, the diary and open-arc states and the
   where-now surface (all ported from the editorial components: Quick,
   Timeline, StoryCard/StoryBand, SectionHead, EmptyState, Plogo/wherenow as
   global editorial vocabulary). The quick entries render without the
   create-session/world-settings commands until those areas arrive; the
   sessions/story/places routes they point at 404 to the styled page for now.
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

## Scaffold execution plan — slices c–e (written 2026-10-25, before execution)

Slicing c into three, because the shell is the largest surface in this ticket
and each part carries its own verification.

### Slice c1 — identity and route protection

Backend (small, testable standalone):

- `GET /auth/me` — `user: User = Depends(get_current_user)`, returns the User
  schema. Session already self-heals: `get_current_user` re-mints the access
  token from the refresh cookie and sets both cookies on the response, so the
  SPA needs no client-side refresh logic (verified in
  `auth/dependencies.py:88`). No other endpoint change is expected; if a
  verification contradicts this, stop and reconsider.
- Integration test: anonymous → 401; overridden user → 200 with the user
  payload; cookie self-heal asserted by checking `set-cookie` on an expired
  access cookie.

SPA:

- `src/lib/session.ts` — `me` query (`["me"]`) via getJson; export
  `useCurrentUser`.
- `src/routes/RequireAuth.tsx` — layout route: on `me` error with 401 →
  redirect `/login`; loading state renders the boot screen (paper background
  only); `/login` gains the inverse: if `me` resolves, redirect `/worlds`.
- `src/components/ui/avatar.tsx` + module (port of common/Avatar.css).
- `src/components/ui/dropdown-menu.tsx` — the first Radix-based primitive via
  `npx shadcn add dropdown-menu`, restyled through the user-menu module CSS
  (ported from common/Menu.css + layout/UserMenu.css); this is also the shadcn
  initialization step: components.json + `cn` already exist.
- `src/components/layout/user-menu.tsx` + module — identity trigger (Avatar,
  name/email, chevron), items: Impostazioni, Esci (POST /auth/logout then
  redirect /login), dev-only replay toggle stub.
- `src/components/layout/topbar.tsx` + module — menu toggle (opens the Rail
  drawer in c2), title, Cerca (palette trigger, visual only until c3), report
  button (visual only until c3).
- Verification: build; live: anonymous `/worlds` redirects to `/login`,
  dev-login lands on `/worlds`, user menu opens, Esci returns to `/login` and
  the cookies are gone (asserted via `/auth/me` → 401).

### Slice c2 — Rail and the phone drawer

- `src/components/layout/rail.tsx` + module (port of layout/Rail.css, 197
  lines), `rail-item.tsx`; the logo cell; the platform nav via the same
  `NavItem` shape as `navigation.py`; the world sections rendered when a world
  context exists — **without counts** (those arrive with the overview
  aggregate in the next main phase); settings link; user menu at the bottom.
- Phone: drawer + scrim behavior (port of the shell's JS-driven toggle),
  focus trap via Radix Dialog if needed.
- Verification: screenshots desktop + phone compared against the 8001 app's
  `/worlds` page side by side.

### Slice c3 — palette and report panel

- Decide then: whether the command palette (Palette.js, ~11 KB) ports via
  `cmdk` (Radix-based, the ecosystem's tool for command palettes) or stays
  deferred behind a disabled Cerca control while areas migrate. The report
  panel depends on the reports JSON already present. Record the decision in
  the plan before implementing either.

### Slice d — FastAPI serves the built bundle

- `config.frontend.spa_dir: str | None` — when set, the app mounts the bundle:
  `/assets` via StaticFiles and one catch-all route returning
  `dist/index.html` (must be registered **after** every API and view router,
  excluding `/api`, `/static`, `/auth`, `/health`; the JinjaX view router must
  keep precedence while both stacks run).
- Integration tests: SPA on → client route returns the root HTML, `/api/...`
  still returns JSON, unknown `/api/...` still 404s; SPA off → unchanged.
- Manual live check on the scratch app: build, point the config, confirm
  `/login` and `/worlds` over 8001.
- Docker image: node stage added to the image build (locate the image recipe;
  risk: build time and cache), verified in `harness env up --mode docker` + e2e.

### Slice e — DESIGN.md

- Impeccable scan mode against prototypes + tokens; the two qualitative
  questions (creative north star, descriptive language) are put to the owner
  in two short rounds, since the format's process requires them.
- Token drift guard: a unit test comparing DESIGN.md frontmatter values with
  `tokens.css` custom properties, mirroring the `harness material check`
  pattern; keeps the machine-readable layer honest.

Risks worth their note: Radix peers with React 19 (verify at install); the
Rail's mark geometry uses phone/desktop variants that must match Rail.css,
not approximate it; catch-all must never shadow the auth callback
(`GET /auth/callback`) or Google's `/auth/google`.

## Open questions

1. Astra meaning — informational only: Astro is ruled out on use-case grounds
   regardless of what the colleague uses.
2. Whether the current UI feature set is frozen during migration (recommended:
   yes — new UI work pauses until the SPA reaches the current feature set;
   backend tickets unaffected).

## Document-page slice plan (written 2026-10-25; E1 executed 2026-10-25)

**E1 done** (`0eeb780` + `3e2f2ce`): the character document page renders the
read surface — docbar (facts + edit/lock/publish commands + the menu with the
destructive action), face, name/title blocks, summary and body as rendered
prose via the new `GET .../characters/{id}/render` endpoint, backlinks aside.
Name/title/summary edit in place (click-to-edit, Enter/⌘+Enter commits, Esc
cancels) with the version as precondition, asserted end-to-end in the browser
(name → version 2, summary → version 3, publish/unpublish → both directions
verified through the API). Body editing, the keyboard navigator and CodeMirror
are E2; the empty-block placeholder treatment is in (`:empty::after`).
The docbar's confirm dialogs (cancel-draft / delete) act directly for now;
E4 introduces the styled confirm step.

Scope correction applied: the deferred editor is the drawings canvas only;
the character/NPC/place document surfaces (identity editing, markdown body,
autosave, images) are React scope.

- **E1 — document read + simple-field editing (characters first).** Read
  view: Document.css layout, Face media, Docbar (eye row: eyebrow, status
  pill, owner, commands), identity (name/title), summary + body as rendered
  prose, Links column. Editing: name/title/summary via PATCH
  `/api/worlds/{id}/characters/{cid}` (the JSON twin exists) — click-to-edit
  per block, the megaplan's navigation/editing modes (arrows navigate,
  Enter/F2 opens, Esc closes) may start simplified and be completed in E2.
- **E2 — the markdown editor.** CodeMirror 6 in React (the same packages the
  current bundle uses: @codemirror/*, the mention autocomplete against
  `/api/worlds/{id}/mentions`), plus the preview: needs a JSON twin for
  `POST /worlds/{id}/preview` → add `POST /api/worlds/{id}/preview`
  (`{text}` → rendered html), gap #7. Then the full navigation/editing-mode
  keyboard contract from the megaplan.
- **E3 — the image editor** (upload, tint/animal ChoiceGrid identity, image
  revisions via the images endpoints, restore/delete-current) — ports
  editorial/ImageEditor's surfaces; the JSON endpoints all exist.
- **E4 — document bar actions**: publish (content actions), cancel-draft
  (DELETE twin exists), lock state display; the confirm dialogs via Radix.
- **E5 — replica for NPC and place detail pages**, per-area diffs
  (place: shape instead of animal; the where-now/current-scene marking).
- **E6 — collections of sessions, stories, pages** (list pages over the
  existing JSON; sessions/story cards reuse the ported language; pages are a
  row list).
- **E7 — world settings + members surface (Master), the admin users area,
  the settings page (symbol-style switch), the planning pages, the command
  palette (cmdk) and the report panel (the Segnala fold).**
- **E8 — cutover:** `config.yaml` gets `spa_dir` with the views on (one
  origin at 8001, SPA routes real, document pages until E1–E5 land);
  `frontend.enabled: false` only when no URL needs the views. The JinjaX
  layer + component tests retire; the e2e suite re-targets the SPA pages.

Deviations from strict parity are only the owner-directed ones recorded
above (rail foot). Everything else is checked against the current app.

## E6–E8 execution record (2026-10-25, autonomous per the owner's instruction)

- **E6 done** (`5527679`): the sessions ledger, the stories grid and the
  pages ledger as SPA pages; the sessions/story/page documents share the
  document surface (`identity: "none"`); the render endpoints now cover every
  kind + the page by-slug get; the draft triggers go through the view
  creation posts via the proxy rules. Sessions' creation verified end to end
  (the draft appears, the API asserts it).
- **E7 partly done** (`4028849`, `bb29d04`): the settings page (symbol-style
  switch through the settings form; the marks flip in the rail live) and the
  admin users list (`GET /api/users`, admin-only) + the invite/revoke panel.
  **Deferred and recorded:** the command palette (cmdk), the report panel
  (the `Segnala` fold), the world settings/members surface, the editor's
  mention autocomplete and navigator keyboard contract — each a small slice
  left for the next pass; nothing else was missing.
- **E8 done** (`306a264`): the work stack is cut over — `config.docker.yaml`
  (and `config.yaml`) with `enabled: false` + `spa_dir`; one origin at 8001
  serves the SPA for every client route, the API for `/api`, and the content
  actions under `/worlds/...`; the SPA login, the seeded world's rail
  (identity, counts 4/3/3/3/1/2, the rail `Pagine` subsection), the document
  page of a seeded character, the body edit (persisted, version bump), the
  backlinks panel with a mention link, the image editors' choice grids and
  the tint strip: all verified with desktop + phone screenshots.
- **Environment note:** `harness dev down` removes the dev scratch volume; my
  down/up for the config flip erased the owner's test world ("Pippo") with
  it. Re-seeded with the reference world; the work DB is agent scratch by
  rule, but the loss is reported here for transparency.
- **Open verification gap:** the publication toggle on the SEEDED character
  printed False after the click in the E8 run (it worked in the E1 flow);
  re-check the toggle's precondition when reading seeded documents next.
