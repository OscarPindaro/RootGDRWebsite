# Worlds React pilot

The new React app lives in `frontend/`. Its `/worlds` archive follows the
approved desktop design on Penpot's **Flows / worlds** page. It has a narrow
layout so the pilot remains usable on a phone; there is no approved phone design.

The authenticated archive loads visible worlds from FastAPI. Search matches
names and descriptions before server pagination; the page and search are
encoded in the URL. Worlds are ordered by each account's latest overview visit,
with creation time as the fallback. Cards link to real overview and collection
routes.

The Penpot compiler was tested on `Masthead`, `WorldCard` and `Pill`. Its WorldCard
output exposed a hidden volume badge and lost the cover's positioning. It also
emitted unresolved token references, so this pilot uses handwritten TSX and a
snapshot of selected resolved Penpot tokens. The Penpot boards remain the visual
reference for layout and states.

The creation dialog saves the name, optional Markdown, and chosen upload or
Mondrian cover in one request. Retrying an unchanged submission uses the same
request ID. After any successful creation, the app opens the new world's
overview. Returning to the archive restores its search, page, and scroll.
The server allows administrators, existing masters, and accounts
with no memberships to create worlds; player-only accounts cannot create.

The overview reads campaign summaries and links to collections, with first
actions for characters, places, and sessions. World owners can record player
invites, view their status, and share the sign-in link. The application does
not send an email. Full editing of existing campaign content and unrelated
routes in the previous SPA remain outside this implementation.

FastAPI serves `frontend/dist` in the local and Docker configurations. The
legacy React app is no longer served. Unimplemented client routes show an
unavailable page. Other API features remain available.

Use `uv run harness dev up` and `uv run harness dev seed --db work` for a
local preview. The browser check writes to the scratch database:

```sh
uv run python frontend/browser_check.py http://localhost:8001 /tmp/worlds-pilot
```
