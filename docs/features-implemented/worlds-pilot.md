# Worlds React pilot

The new React app lives in `frontend/`. Its `/worlds` archive follows the
approved desktop design on Penpot's **Flows / worlds** page. It has a narrow
layout so the pilot remains usable on a phone; there is no approved phone design.

The authenticated archive loads visible worlds from FastAPI. Search matches
names and descriptions before server pagination; the page and search are
encoded in the URL. World cards link to real overview and collection routes.

The Penpot compiler was tested on `Masthead`, `WorldCard` and `Pill`. Its WorldCard
output exposed a hidden volume badge and lost the cover's positioning. It also
emitted unresolved token references, so this pilot uses handwritten TSX and a
snapshot of selected resolved Penpot tokens. The Penpot boards remain the visual
reference for layout and states.

The overview reads campaign summaries and links to collections. The initial
archive integration does not yet submit the creation form or manage invites.

FastAPI serves `frontend/dist` in the local and Docker configurations. The
legacy React app is no longer served. Unimplemented client routes show an
unavailable page; backend API routes are unchanged.

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
# With the dev server running:
uv run python frontend/browser_check.py http://localhost:5173 /tmp/worlds-pilot
```
