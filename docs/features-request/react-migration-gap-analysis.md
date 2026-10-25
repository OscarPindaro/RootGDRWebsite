# React migration gap analysis — 2026-10-25

Companion to `react-frontend-plan-2026-10-25.md`, output of its ticket 1.
Produced by scripted extraction of every route decorator (`ast`), then manual
classification of each HTML view endpoint against the JSON API. Numbers come
from the decorators in the source, not from memory.

## Inventory

- **JSON API: 102 endpoints.** 87 declared in the per-module `routes.py`
  files, plus auth (7), invitations (3), content actions (4), palette (1).
- **HTML view layer: 78 endpoints**, plus one dev-only showcase page
  (`/components`) that retires with the JinjaX layer.
- **Serving topology (verified):** production runs one backend container as
  the only web-facing process (`deploy/production.compose.yaml`; no nginx or
  caddy anywhere in `deploy/`). The whole JinjaX view layer mounts behind
  `config.frontend.enabled` — API-only operation is already a configuration
  switch, which makes the migration and the final retirement straightforward.

## How each HTML endpoint is covered

**REST twins that already exist** — the SPA calls these directly, no backend
work:

- CRUD for all six content types: `GET/POST /api/.../{kind}` lists and
  creation, `GET/PATCH/DELETE /api/.../{kind}/{id}`. All view form posts
  (`…/new` POST, `…/edit` POST) map to the collection or item endpoints.
- Document actions: the five `…/cancel-draft` HTML endpoints hard-delete the
  draft via the same service as `DELETE /api/.../{kind}/{id}` (verified in
  `characters/views.py:character_cancel_draft`) — covered.
- Images: HTML `POST /{id}/image` maps to `PUT /api/.../{id}/image`; image
  history (revisions, restore, delete-current) is fully behind the images
  module. World cover: `PUT /api/worlds/{id}/image`.
- NPC tracks (the newest feature): `GET/PATCH /api/.../npcs/{id}/tracks`
  covers both HTML track toggles.
- Auth: HTML form posts have exact twins — `POST /auth/login`,
  `/auth/register`, `/auth/dev-login`, `/auth/logout`. The Google flow is
  backend-native (`GET /auth/google` + `GET /auth/callback`).
- Users, invitations, reports, drawings, libraries, palette, agents, tasks,
  health, replay: data flows fully live behind JSON; their HTML endpoints are
  page renders, forms and confirm dialogs, replaced by client routes.

**Client routes with no data need** — pure page renders (`*_page`,
`*_new_page` redirects, the confirm dialogs `world_member_remove_confirm`,
`revoke_invitation_confirm`, `world_member_dialog` as a client-side dialog).
No backend work.

## Missing JSON (the real API work, sized)

1. **World overview aggregate.** `GET /api/worlds/{id}` returns world fields
   (members on request) but the overview page also shows per-kind counters
   (`register_counter` in `server.py`) and the navigation rail/quick cards.
   Needs an aggregate endpoint or an extended response. Decision during
   scaffold, before ticket "world overview".
2. **Places "current" marker.** `place_set_current` and `place_clear_current`
   have no JSON twin (`places/routes.py` confirms). Two endpoints.
3. **Member add for existing accounts.** `world_member_add` adds by email or
   invites when the account does not exist; `POST /api/invitations` covers
   only the invitation path. Either extend the invitations creation or add
   `POST /api/worlds/{id}/members`. One decision.
4. **Settings symbol-style preference.** `settings_submit` saves the symbol
   preference; verify `PATCH /api/users/{id}` accepts it, else add a small
   preference endpoint.
5. **Page detail by slug.** `GET /api/.../pages` supports id lookup only; the
   URL scheme is slug-based. Add a by-slug GET or resolve client-side — one
   small decision.
6. **Login options — added 2026-10-25.** `GET /auth/options` now returns the
   public login-page flags (app name, Google SSO, dev login and the bootstrat
   admin email) that the HTML login view computes; the SPA login reads it
   instead of guessing. Implemented with an integration test mirroring the
   login view's flag logic.

## Page inventory → migration areas

34 page components under `src/frontend/components/pages/`:

- **Phase A — scaffold:** Login; layout shell. (ErrorPage reused as a
  client-side error boundary.)
- **Phase B — worlds:** WorldList, WorldNew, WorldSettings,
  WorldMemberDialog/WorldMembersTable (needs member-add JSON from above).
- **Phase C — overview + navigation:** WorldOverview and the nav rail (needs
  the overview aggregate and the quick-card/counter language).
- **Phase D — collections:** Character, Npc, Place, Page, Session, Story —
  lists first, then structured detail surfaces. Detail pages embed the
  document editor, which stays on the JinjaX stack until the editor is taken
  up; the same-origin strangler serves SPA and JinjaX per URL during the mix.
- **Phase E — admin/settings:** AdminDashboard, UsersTable, InviteDialog,
  InvitationsTable, Settings/SettingsStatus.
- **Phase F — planning:** Planning, PlanningAgent, PlanningNpc,
  PlanningReference (the agent panel; lowest priority, last in scope).
- **Deferred with the editor:** DrawingList, DrawingDetail (they embed the
  canvas engine).
- **Retires:** Showcase.


## Discovered while implementing

- **Commit timing (corrected, 2026-10-25):** an initial note claimed
  `get_db_session` commits after the response is sent, inferring data loss
  from an observation. The database check disproved it: every write of the
  session persisted. In FastAPI 0.135.1 a yield-dependency declared with
  `scope="function"` — which this app uses on every database dependency —
  is closed when the route function returns, BEFORE the response is sent
  (`fastapi/routing.py`, the `function_stack`); a commit failure therefore
  cannot coexist with a delivered payload. The constructible
  commit-fails-payload-delivered case exists only for default (request)
  scope, which the app never uses. No settle beat is needed on the SPA
  hand-off.
- **The mixed-stage hand-off through the Vite dev server:** the dev server's
  history fallback serves the SPA shell for every `/worlds/...` path, so a
  full page load onto a JinjaX document page lands on the SPA's 404 while
  the dev proxy is prefix-based. The Vite config carries regex proxy rules
  that send document URLs (one path level deeper than the SPA's lists) to
  the backend during the mixed stage; production has this naturally, since
  the SPA and the views share one origin and the views keep precedence over
  the catch-all.
- **Entity-card navigation during the mixed stage:** list cards keep plain
  `href` navigation because the document pages (with the editor) remain on
  the JinjaX stack; they become client Links when document pages migrate.
