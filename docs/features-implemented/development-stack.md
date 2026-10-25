# Three environments: test, scratch, showcase

Keep the database the tests write to away from the one being looked at.

## What it does

- **test** — `harness env up` / `harness test`, with two isolated databases in
  one container: `backend_integration_test` for integration and
  `backend_e2e_test` for E2E. Tests create and delete worlds here. The derived
  env and YAML config live in the harness state directory, never in the
  worktree; `harness test` and plain `uv run pytest` both use them while the
  environment is active.
- **scratch** — `harness dev up`, database `root_gdr_dev`, app on **8001**.
  Where the agent works.
- **showcase** — same stack, database `root_gdr_show`, app on **8002**. What is
  shown to the user; `harness dev reset --db show` recreates it and seeds only
  the reference world, so it never shows scratch data.

One Postgres container holds both dev databases; each has its own app container,
so working and showing do not take turns.

## How it is built

- `src/harness/dev/` — `compose.dev.yml` (db + `app-work` + `app-show`),
  `compose.py` (the compose calls), `state.py` (ports and project name).
  `harness dev up|down|status|seed|reset` lives in `commands/dev.py`.
- `deploy/init_dev_db.sh` creates the roles once and both databases, then
  applies `deploy/init_dev_db.sql` (grants) to each. Recreating a database means
  dropping the schema, re-granting and migrating — `reset` does that.
- `.env` (gitignored) holds the two database names and `AUTH__JWT_SECRET`; copy
  `.env.example` if it is missing.
- The dev databases are reached from the host for migrations and seeding by
  pointing the app's own config at them (`DATABASE__DB`, `DATABASE__PORT`).
- `harness status [--json]` (in `commands/status.py`) reads the state files of
  both stacks and probes their ports with `test/ports.py`; it is the cheap read
  for tooling, not a replacement for `harness dev status` or `harness doctor`.
  The JSON form is what `.pi/extensions/harness.ts` renders in Pi's footer:
  `work`, `show` and the test `backend` port are OSC 8 links to `localhost`,
  refreshed at session start, after an agent run settles, and on
  `/harness-status` or `ctrl+shift+h`. A `REC` chip marks an active replay
  recording, which `harness doctor` also warns about. The same extension
  exposes `/spin-up [local|docker]` and `/spin-down`, which run
  `harness env up` and `harness env teardown` for this worktree and then
  refresh the footer.

## Notes and limits

- The footer shows this worktree only, and Pi truncates the line at the
  terminal width. Terminal link support is also required for the ports to be
  clickable.
- The harness compose calls pass `--env-file` explicitly: without it,
  `podman-compose` auto-loads the repository `.env` and the test database got
  created with the dev name.
- `harness dev up` makes `harness-artifacts/replay/` writable by the container
  user, which is how recordings land on the host.
