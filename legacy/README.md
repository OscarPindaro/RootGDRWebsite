# Legacy React frontend

`frontend-spa/` is the existing React app. It remains the served UI while
the replacement is designed in Penpot and is a reference for current behavior.
Do not use it as the starting point for new UI features.

From the repository root, build it with `npm --prefix legacy/frontend-spa ci`
followed by `npm --prefix legacy/frontend-spa run build`. FastAPI serves the
result using `frontend.spa_dir`; Docker builds and includes the same bundle.
