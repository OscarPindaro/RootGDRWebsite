# Worlds React pilot

The new React app lives in `frontend/`. Its `/worlds` archive follows the
approved desktop design on Penpot's **Flows / worlds** page. It has a narrow
layout so the pilot remains usable on a phone; there is no approved phone design.

The archive starts with 26 sample worlds. Search matches names and descriptions
before pagination. The creation dialog uses Radix for keyboard and focus
behavior, CodeMirror for the Markdown description, and local image or Mondrian
cover previews. Generating alternatives preserves the selected cover. Successful
creation prepends a world in memory; reloading restores the sample archive.

The Penpot compiler was tested on `Masthead`, `WorldCard` and `Pill`. Its WorldCard
output exposed a hidden volume badge and lost the cover's positioning. It also
emitted unresolved token references, so this pilot uses handwritten TSX and a
snapshot of selected resolved Penpot tokens. The Penpot boards remain the visual
reference for layout and states.

Account access, backend persistence, invitations and the full world overview
are outside the pilot. No production data is fetched or written.

FastAPI serves `frontend/dist` in the local and Docker configurations. The
legacy React app is no longer served. Unimplemented client routes show an
unavailable page; backend API routes are unchanged.

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
# With the dev server running:
uv run python frontend/browser_check.py http://localhost:5173 /tmp/worlds-pilot
```
