# Project Guidelines

Speak and write like a library maintainer: concise, calm, precise, and practical.
Lead with the result or the issue, explain relevant behavior and compatibility,
and state what was verified and what remains uncertain. Use plain language and
concrete facts. Avoid salesmanship, theatrical emphasis, flattery, and filler.

This file is reserved for coding agents.

## Communication Style

Avoid forced contrasts such as "it's not X, it's Y" or "not just X, but Y"
unless the distinction corrects a real misunderstanding. State the useful fact
directly; omit a contrasting clause when it adds no information. Do not use
stock LLM phrasing such as "honest take", "genuine", "blast radius",
"game-changer", or "let's dive in". Describe the specific assessment, affected
code, or consequence instead. These examples are not an exhaustive blacklist:
remove canned enthusiasm, inflated metaphors, and claims of sincerity wherever
they appear. Apply this style to replies, documentation, comments, and commit
messages.

## Code Principles

Every line of code is a potential liablity, so a solution should not add useless complexity.
Don't fragment code into a million private helpers, especially ones used by a single function: promote reuse, not fragmentation. If a snippet is not easy to follow, prefer a comment over extracting it.
A change done in a file in general should not have a ripple effect on a very distant unrelated file.
If there is a bug, the bug should be as much as possible local to the place where it happened.
Do not use `getattr` or `setattr`. Use explicit typed attributes.
Use Pydantic models instead of untyped dictionaries for domain data and internal boundaries.
DO NOT COAUTHOR THE COMMITS
Never ask questions through multiple-choice polls: ask in plain prose.

## Working process

**Large changes are tickets.** Split a big change into tickets and finish each
one on its own — implement it, test it, commit it — before starting a dependent
ticket. A large change is never delivered as a single commit. Independent tickets
may run concurrently only through the approved workflow below.

Commit each completed code or documentation change locally after verification,
including only that task's work. This does not authorize a push.

### Delegation and parallel tickets

- For a long ticket list, evaluate whether subagents would keep research and
  implementation details out of the coordinating agent's context.
- Check dependencies, shared files, shared configuration, and test-environment
  isolation before proposing parallel implementation. When tickets are
  independent and conflicts are unlikely, consider N agents in separate git
  worktrees, one ticket per worktree.
- **Ask the user before launching subagents or creating parallel worktrees.**
  Propose which tickets to delegate, which can run concurrently, the number of
  agents, and how results will be integrated. Do not assume delegation or
  parallel execution is the default. Until approved, work sequentially yourself.
- Give each approved subagent the ticket, relevant paths and conventions,
  previous decisions, verification requirements, and explicit edit boundaries.
- Separate worktrees do not automatically isolate ports, databases, uploads, or
  harness state. Verify that isolation before running concurrent test suites;
  do not reset or tear down another agent's environment or the user's showcase.
- The coordinating agent reviews each diff and verifies the result independently.
  Integrate tickets in dependency order, with one commit per ticket and the
  required tests and visual checks. A subagent's completion report is not proof
  that the ticket is done.

### Shared workflow

- After a context compaction, re-read `docs/features-request/*.md` before continuing.
- All source is English, including URL paths and endpoints. Only the UI copy is
  Italian.
- A ticket is done only with a passing test and a desktop + phone screenshot
  compared against `prototypes/devin-prototype/`.
- Document what is built: one short file per feature in
  `docs/features-implemented/` — what it does, how it is built, its limits.
  Human-sized, not a changelog. Specs and problem lists live in
  `docs/features-request/`.

### Planning and releases

- Requests use stable numeric IDs and Markdown frontmatter; feature manuals keep
  thematic names. Many tickets require individual outcomes, not a new feature
  manual per ticket. Update an existing manual when the same capability evolves.
- Request frontmatter is exactly `id`, `requested_on`, `title`; a request with
  no stated date uses `requested_on: unknown` plus `recorded_on` as Git
  evidence. Never add a status field: Vikunja owns current state.
- `uv run harness backlog check-requests` validates request IDs, relative links
  and ticket references offline. Historical documents and the retained
  `H1`–`H7`/`F1`–`F22` aliases are catalogued in
  `docs/development_processes/legacy-document-inventory.md`.
- Vikunja is the chosen authority for backlog and current ticket status. The
  repository owns specifications, decisions, feature manuals and release notes.
  Do not manually mirror live status in both places.
- Kanboard is a retained comparison deployment, not a second backlog. Target
  Vikunja's API for future ticket tooling. The existing demo cards have simulated
  states; do not treat them as real requests or import them into the real backlog.
- Choosing Vikunja does not authorize deleting Kanboard's data, migrating the
  historical backlog, or assigning release versions.
- Towncrier with Markdown fragments is configured: one fragment per significant
  change in `changelog.d/` named `REQ-nnnn-Tnn.<type>.md`, rendered with
  `uv run towncrier build --draft --version UNRELEASED`. `pyproject.toml` is
  the single version authority. Ask the user to choose the version at release
  time; never infer or apply a major/minor/patch bump, tag or consume fragments
  without approval.
- A release may group an entire multi-ticket cycle. Git commits, board ticket IDs,
  application versions and Alembic revisions are distinct identifiers.
- The approved 2026-10-03 cycle defers GitHub App/mandatory PR setup: local
  ticket commits and normally one final ordinary push to `main`, with the
  existing Git authentication and no global configuration changes. CI on
  PRs/pushes never deploys; Ansible is invoked locally. See REQ-0001 for the
  current server, LAN, backup and first-bootstrap decisions.
- The MCP harness process may point at a different checkout. If a selector
  exists locally but MCP reports it missing, use the repository's harness CLI
  and verify its worktree root; do not reset or reconfigure another environment.

## Tools
If available in your environemnt, use
- haystack MCP when creating haystack pipelines
- semble: semble mcp is superfast and superaccurate searhc tool. use it instead of ytour usual tools and grep searches. use these tools only if semble did not give you an answer.

Project skills in `.devin/skills/` are opt-in: declare `triggers: [user]` and load
full instructions only when the user explicitly invokes the skill.

## Project Structure

Keep the repository organized by responsibility rather than listing every module here:

- `src/backend/` contains the FastAPI application. Keep each domain in a self-contained feature module.
- `frontend/` contains the served React pilot for the Worlds archive.
- `src/frontend/` contains legacy JinjaX components and shared static assets.
- `alembic/` contains database migrations; `deploy/` contains deployment configuration.
- `docs/` contains workflows and project-specific technical guidance.
- Root configuration belongs in files such as `config.yaml`, `pyproject.toml`, and `alembic.ini`.

A typical backend feature looks like this:

```
src/backend/<feature>/
├── routes.py       # JSON API endpoints
├── views.py        # HTML/htmx endpoints, when needed
├── schemas.py      # Request and response models
├── service.py      # Business logic and database queries
├── models.py       # SQLAlchemy models, when needed
└── exceptions.py   # Feature-specific exceptions
```

Use existing neighboring features as the source of truth. Shared infrastructure belongs in the appropriate top-level backend module, not in a feature merely because it is convenient there.

### Feature Organization

Features under `src/backend/` should be self-contained. Routes and views handle transport, schemas handle validation, and services own business logic and SQLAlchemy queries. JSON and HTML/htmx routes should share the same service layer.

### Frontend

The served frontend is the [React Worlds pilot](docs/features-implemented/worlds-pilot.md).
Its visual reference is the approved Penpot design. Keep application behavior
in React, separate from exported design data. The previous SPA in
`legacy/frontend-spa/` is a reference and is not served.

The conventions below apply only when maintaining the older
[JinjaX](https://jinjax.scaletti.dev/)/[htmx](https://htmx.org/) templates
or the assets under `src/frontend/`. Those views are disabled by default.

- **`common/`** — Reusable primitives, no domain knowledge: Button, Card, Field, Dialog, Alert, Divider, Pill, Table, Icon, Avatar, Menu, Tooltip, ChoiceGrid, ButtonGroup, Grid, VStack, HStack, IconButton, MediaFrame, EmptyState, Switch, Tabs, SaveIndicator, Combobox
- **`editorial/`** — The product's vocabulary and its atlas identity: Masthead, Crumbs, Cover, Quick, Timeline, Plogo, Face, EntityCard, StoryCard, StoryBand, Ledger, Row, RowList, CollectionCreate, Docbar, DocIdentity, DocEdit, DocSummary, ImageEditor, Links, Metadata, SectionHead
- **`layout/`** — Page shells: BlankPage (bare HTML), Page (with the shell), Rail, Topbar, UserMenu
- **`pages/`** — Full pages composed from the three above, one folder per module

**Read `docs/frontend_guide.md` before touching the frontend.** It holds the
folder rules, the anatomy of a component, the token rules, the checklists for
adding or changing a component, and the test commands. `docs/design_guide.md` is
the portable process behind the visual language (reusable on other projects),
`docs/features-request/frontend.md` holds the settled visual decisions, and
`docs/jinjax.md` is the JinjaX mechanics reference.

Each new module generally gets its own page.

## Testing

Unit testing is rarely useful for API development since most API calls are a chaining of simple operations. Prefer integration tests and avoid mocks except for external services.

- **Unit (ms):** Test pure logic only; use integration tests for database-dependent code.
- **Integration (s):** Use a real database and FastAPI's test client; verify behavior and database state.
- **E2E (s–min):** Test complete workflows as a black box without mocks.
- **Fuzzy/performance (min+):** Add these when robustness or load behavior matters.
- After a browser action writes data, assert the persisted result through the API
  or an integration database query; visible editor/DOM text is not proof of a save.

### Test Harness

Use the `fastapi-template-test-harness` MCP tools when available. Otherwise use `uv run harness`. Do not manually start Uvicorn or modify `config.test.yaml` for testing: the harness manages isolated environments, configuration, and dynamic ports.

- Unit: `test_unit` or `uv run harness test unit`
- Integration: `env_up(mode="local")`, then `test_integration`, then `env_teardown`
- E2E: `env_up(mode="docker")`, then `test_e2e`, then `env_teardown`
- External integrations (containers, Ansible, restic, the board):
  `env_up(mode="local")`, then `uv run harness test external_integrations`.
  Local only: never run by default (the `external_integrations` marker is
  deselected in `addopts`) and never run by CI.

## New Feature Workflow

Work in small increments: implement one layer, test it, then move on. Do not write the whole feature in one pass.

### Modifying an existing feature

1. Understand what needs to change and where it lives.
2. Make the smallest change that moves toward the goal.
3. Add or update tests for that change.
4. Run the tests. Repeat until the feature is done.

### Creating a new feature

1. Create the feature module under `src/backend/<feature>/` (see the structure above).
2. Add the SQLAlchemy model, then the schemas, exceptions, service, and routes — one layer at a time, testing each before continuing.
3. Register the router in `server.py`.
4. Add the frontend: a new page, and a new component only if no existing one fits. Reuse `common/` and `layout/` primitives as much as possible.
5. If the feature needs functionality from another module, call that module's service (preferred) or repository — do not duplicate its logic.

### Tests

Cover happy path, error path, and any non-trivial case (concurrent access, partial input, external dependency failure). See `docs/new_feature_workflow.md` for the detailed checklist.

## Database and Migrations

This project uses **PostgreSQL** with **Alembic** for schema migrations and a **two-role security model**:

- **`migrator_user`**: Owns the schema, runs migrations (DDL rights)
- **`app_user`**: Runtime application user (DML only - no table creation/modification)

### Key Principles

- ✅ **All table management MUST be done through Alembic migrations**
- ❌ Never use `Base.metadata.create_all()` in production
- ❌ Never grant DDL rights to the runtime application user

### Quick Migration Workflow

1. Define your SQLAlchemy model in the relevant feature module, e.g. `src/backend/users/models.py`
2. Ensure the model registry is updated by the model registry pre-commit hook
3. Generate migration: `uv run alembic revision --autogenerate -m "description"`
4. Review the generated file in `alembic/versions/`
5. Apply migration: `uv run alembic upgrade head` (or restart Docker)

See **`docs/database_migrations.md`** for complete documentation on:
- Database architecture and security model
- Configuration files (`.env`, `config.yaml`, `config.docker.yaml`)
- Detailed migration workflows
- Best practices and troubleshooting

## Local harness (learned)

The harness drives a real Postgres via docker/podman and is the only supported
way to run integration tests and browser checks.

```bash
uv run harness dev up                     # dev stack: scratch 8001 + showcase 8002
uv run harness dev reset --db show        # recreate the showcase DB + seed it
uv run harness env up --mode local        # database only, for integration tests
uv run harness test integration           # uses the active environment
uv run harness test frontend              # component tests: real JinjaX in Chromium, no backend
uv run harness env up --mode docker       # database + backend container
uv run harness test e2e --fresh           # reset only the E2E DB/uploads, then run E2E
uv run harness doctor                     # environment, ports, DB, browser, replay checks
uv run harness status [--json]            # recorded stacks + port liveness, no container calls
uv run harness artifacts list             # artifact runs; `show <id>`, `clean --keep-latest N [--apply]`
uv run harness material check             # offline: M3 token inventory vs main.css
uv run harness smoke                      # authenticated main-page checks
uv run harness logs --request-id <id>     # filter structured compose logs
uv run harness screenshot /worlds --email e2e-admin@example.com --name worlds
uv run harness compare /worlds/<id>       # app vs prototype report + pixel diff
uv run harness env teardown
```

- Three environments, never mixed:
  - **test** — `harness env up` / `harness test`, `config.test.yaml` + `test.env`,
    two isolated databases in one PostgreSQL container:
    `backend_integration_test` (integration) and `backend_e2e_test` (Docker
    backend + E2E). Tests create and drop worlds here; the suites can run in
    parallel and `--fresh` only ever resets the E2E one.
  - **work** — `harness dev up`, `config.yaml`/`config.docker.yaml` + `.env`,
    database `root_gdr_dev`, app on **8001**. The agent's scratch space.
  - **showcase** — same stack, database `root_gdr_show`, app on **8002**. What is
    shown to the user; `harness dev reset --db show` recreates it and seeds only
    the reference world.
- `harness dev up` starts both apps with reload on (`--no-reload` turns it off).
  `harness dev seed --db work|show` migrates and seeds one database; `reset`
  drops the schema first.
- `harness dev reset --db show` run against an already-serving stack can answer
  the seed's first request with a 500: dropping the schema invalidates asyncpg's
  prepared-statement plans and the pool only clears them once it has seen the
  error. Run the reset again (or restart the app) and it seeds cleanly — this is
  not an application failure.
- `.env` (gitignored) holds the dev database names and `AUTH__JWT_SECRET`; copy
  `.env.example` and add a dev secret if it is missing.
- `harness compare` pairs an application page with its prototype page (see
  `seed/prototype_map.yaml` and `docs/features-request/prototype_map.md`) and writes
  `harness-artifacts/compare/report.html`. The pixel percentage is a signal, not
  a gate (`--fail-on-diff` makes it one).

- The committed `test.env` is preferred over `.env.test`; the harness and
  `tests/conftest.py` both read it, so a fresh checkout runs tests without
  private secrets.
- `harness env up` derives its configuration into
  `~/.cache/fastapi-template/harness/<worktree>_<hash>/` and never rewrites the
  worktree's `config.test.yaml`; `harness test` and plain `uv run pytest` both
  resolve those derived files while the environment is active. Direct
  `uv run alembic` still needs the derived env and YAML paths exported:
  `ENV_FILE=~/.cache/fastapi-template/harness/<worktree>_<hash>/test.integration.env YAML_CONFIG_FILE=.../config.test.integration.local.yaml`
  (use `test.e2e.env` + `config.test.e2e.local.yaml` for the E2E database).
- Playwright's browser is installed with `uv run harness browsers` into the
  repository (`.playwright-browsers/`, gitignored). Do not use
  `playwright install` directly: the default `~/.cache` location is pruned by
  some environments, which re-downloads it on every run. Re-run after a
  playwright bump.
- Screenshots land in `harness-artifacts/<run-id>/` (gitignored) with a
  manifest; pass `--output-dir /tmp/...` when the agent needs to read them back
  (the artifacts area is not readable by tooling).
- Bind mounts in the test compose files use `${HARNESS_REPO_ROOT}` and `:z`
  because podman-compose resolves relative volume paths against the cwd and
  SELinux blocks unlabelled mounts (the app would silently fall back to
  `localhost` for the database).
- `dev login` (`POST /auth/dev-login`) sets the same cookies as a real login;
  browser contexts are authenticated through it.
- `.pi/extensions/harness.ts` puts `harness status` in Pi's footer, with the
  work, showcase and test backend ports as clickable links. Refresh it with
  `/harness-status` or `ctrl+shift+h`; it also refreshes at session start and
  after an agent run settles. It never blocks a turn, and a failed read shows
  `harness unavailable`, and a `REC` chip while a replay recording is active.
  `/spin-up [local|docker]` and `/spin-down` run `harness env up` and
  `harness env teardown` for this worktree; they are commands for the user, not
  tools for the model.
- **Removing a worktree removes its environments with it.** Tear them down
  first — `harness dev down` and `harness env teardown` — because the harness
  state is keyed to the worktree path: once the directory is gone the CLI can no
  longer reach that worktree's containers, and they keep running with nothing
  pointing at them. Deleting a workspace without doing this is the mistake, not
  an accepted cost. If it already happened, the containers are named after the
  worktree path hash (the same one in
  `~/.cache/fastapi-template/harness/<worktree>_<hash>/`), so remove them by
  name and then drop the state directory:

  ```console
  podman pod rm -f pod_rootgdr_dev_<hash> pod_fastapi_template_harness_<hash>
  podman volume rm rootgdr_dev_<hash>_rootgdr_dev_pgdata
  rm -rf ~/.cache/fastapi-template/harness/<worktree>_<hash>
  ```

## Replay (learned)

Turn a bug found by hand into a reproducible test, from either side:

- **Browser steps** — open the user menu and switch on **Registra azioni**
  (admin), then work normally; every page, field and click is recorded.
- **Backend calls** — `uv run harness replay start` (the middleware records
  each request plus its response body), work, then `uv run harness replay stop`.
- `uv run harness replay describe <session> --name "…" --description "…"` names a
  recording (editable any time); the name becomes the generated test's function
  and file name, the description its docstring.
- `uv run harness replay list|show|export <session> [--mode ui|backend]`;
  `export` writes a Playwright test (ui) or an integration test (backend) into
  `tests/e2e/` or `tests/integration/`. Ids created during the session are
  rebound, so the backend test runs on any database; it asserts the recorded
  statuses and, for JSON object responses, the body with UUIDs, timestamps and
  the actor normalized.
- `uv run harness replay run <session> [--bundle <file>]…` replays a recording
  against the dev stack (or `--base-url`), importing precondition bundles and
  reporting expected vs actual status per step.
- `export --bundle <dir>` writes each referenced world as a content bundle, so
  a recording can move between environments.
- Recordings live in `harness-artifacts/replay/` (gitignored) and are mounted
  into both stacks. Recording is always on in dev; elsewhere it needs
  `replay.enabled` and an admin. Emails, user names and tokens are anonymized
  at write time.

## Content harness (learned)

```bash
ENV_FILE=$PWD/test.env YAML_CONFIG_FILE=config.test.yaml \
  uv run harness content seed --email e2e-admin@example.com
uv run harness content export <world-id> --email <email> -o /tmp/bundle.yaml
uv run harness content import /tmp/bundle.yaml --email <email>
uv run harness content rebuild --email <email> [--world <world-id>]
```

- `seed` imports the committed reference world (`seed/boschetto-di-smeraldo.yaml`)
  by default; `--file` imports another bundle. The YAML is the shared dataset for
  screenshots, the visual comparison and e2e tests.
- Export/import are idempotent: the world matches by name, content by its
  natural key (name, or slug for pages), so a round trip updates instead of
  duplicating. In dev, the same bundle is available over the API at
  `/api/dev/worlds/{id}/export` and `/api/dev/worlds/import`.
- Pass `ENV_FILE`/`YAML_CONFIG_FILE` to point the CLI at the test database;
  without them it uses `config.yaml` (the dev database).

## Deployment verification (learned)

- Podman can chown a named volume's root to the helper UID/GID even on a
  read-only mount. Backup/capacity helpers resolve an existing volume's canonical
  mountpoint and bind it read-only instead; verify ownership and readiness after
  preflight. Do not compensate with broad chmod/chown of live uploads.
- A native user service being active means its containers have started. Wait for
  `/health/ready` before treating restart as healthy or checking unchanged no-op.
- Disposable deployment tests own `rootgdr-disposable-<uuid>` namespaces, loopback
  ports, private temporary config and any temporary user unit. Clean only those
  new resources; preserve work/showcase, board demos and unrelated user services.
- Vikunja 2.6.0 API v2 exposes registration under `info.auth.local`, requires
  `it-IT` for Italian registration, and returns negative IDs for virtual projects.
  Ordinary accounts receive an Inbox; use an owned `bot-` tooling account shared
  only with the real backlog. Scoped-token denials can return 401 as well as 403.
- The isolated Vikunja restart test also reproduces Podman named-volume root
  ownership changes. Runtime bind mounts use canonical existing volume mountpoints;
  initialize ownership only for new disposable/bootstrap volumes.
- Reviewed tool images are pinned twice: by digest reference in the source
  constants, and by immutable image ID at transfer time. A target that received
  the image as a transferred archive holds it **only** by ID, so the digest
  reference does not resolve there. `CaptureSpec.helper_image`,
  `DeploymentPlan.helper_image_id`, `CurrentDeployment.helper_image_id` and
  `VikunjaPlan.helper_image_id` carry the resolved ID into capture, capacity and
  the board bootstrap. Oscar asked to re-evaluate this double pinning at the end
  of the deployment cycle; do not change it as a side effect of another ticket.
- The current cycle plan and a handoff for the next agent live in
  `docs/development_processes/` (`afk-cycle-plan-2026-10-03.md`,
  `handoff-2026-10-05.md`). The plan is committed only for that handoff.
- This file has grown by accretion and mixes permanent rules with transient
  environment notes. It needs an explicit cleanup pass at the end of the cycle;
  the handoff lists what to prune, including the abandoned watchdog manual.
  Until then, do not assume the current shape is the intended end state.

## Penpot design work (learned)

- **Run `uv run harness penpot check` before committing any Penpot change**, and
  fix what it reports. The audit runs inside the plugin and covers the failures
  that cost us a rebuild: unreadable page roots, stray shapes, overlapping
  boards, clipping boards, duplicate or broken components, unresolved or
  off-grid tokens, `em` letter spacing, empty texts, frames without a rail or a
  label. It is deliberately not a git hook: the agent makes the change, the
  agent verifies it, exactly like the tests. The command exits non-zero on
  errors; `--strict` also fails on warnings.
- Target file: **Root GDR Website** (`db1d5dc0-6109-80c6-8009-0463f2baba1a`).
  Tokens were imported from `legacy/frontend-spa/src/styles/tokens.css`; JinjaX and
  `main.css` are out of scope. `docs/features-implemented/penpot-tokens.md`
  holds the set layout, the naming decisions and the accepted off-grid
  exceptions. Reference viewport: 1440x900.
- Penpot rejects a token whose path extends an existing token
  (`color.p.1.deep` next to `color.p.1`). Use a `.base`/`.deep` pair.
- `fontFamilies` tokens take a comma-separated string with quoted multi-word
  names and are applied with `tok.applyToShapes([shape])` **without** a property
  list. `applyToken(tok, ["fontFamilies"])` and the explicit-property form both
  fail with "should be a set of strings".
- Check off-grid spacing on `resolvedValue`, not on `value`: aliases hold a
  reference string and a naive modulo check reports false positives.
- `typography` tokens need **unitless** `letterSpacing`: an `em` value, literal
  or referenced, makes the whole token silently do nothing while the binding
  still shows in `shape.tokens`. The `tracking.*` primitives keep the CSS unit;
  `tracking.unitless.*` exist for the typography tokens. `shadow` tokens take an
  array of objects, not a CSS string or JSON.
- Variant mains are flex children: assigning `x`/`y` is ignored until
  `layoutChild.absolute = true` on each main. Any shape appended to a variant
  container becomes a variant, captions included — put labels in the
  surrounding sheet. A token created in a call is not usable through a cached
  lookup in that same call; re-read the catalog first.
- `penpot.createText("")` returns `null`: do not create empty Text shapes for
  empty inputs. A component named `Field / Variant=…` is stored under the last
  path segment, so look it up by `Variant=`, not by the full name.
- A Board clips by default (`clipContent = true`). Anything drawn outside a
  board's bounds — a floating field label, the notch above it — is sliced
  unless every board in the chain sets `clipContent = false`. A board sized
  smaller than its content silently hides whole rows.
- `setParentIndex` does not reorder children of a flex Board: give the title
  `layoutChild.absolute` and push the sibling down with `topMargin`.
- **A guess gets a sticky note, not a silent choice.** When a screen shows
  something the app does not have — an invented card, a tint picked by index,
  fake rows — leave a note beside the frame saying what is invented and what the
  alternative is. Draw it as a board named `nota / <screen>` in the free margin
  to the right of the frame (300px, paper `#F4E9C8`, 1px ink rule, mono `NOTA`
  tag, 12px text), not as a native comment: comments are written with Oscar's
  own identity, so they read as his own notes. The audit skips boards whose name
  starts with `nota /`.
- A child of a Board carries `layoutChild.absolute = false` even when the Board
  has no flex layout, and `x`/`y` assignments are silently ignored until it is
  set to `true`. The same applies inside a component main instance, which is how
  a component's internals can be rearranged in place instead of rebuilt.
- Removing a variant container can take the page root with it: a cleanup loop
  that walks `parent` while `type === "board"` passes the root, because the
  plugin reports the page root as a board. Never walk above the sheet you own.

<!-- penpot-ai-kit:begin -->
# Penpot AI Kit — project operating rules
Penpot skills are installed as native, self-contained Codex skills in this project's .agents/skills directory.

Before ANY Penpot design work:
1. Read /home/oscar/.penpot-ai-kit/AGENTS.md and follow it.
2. Your FIRST Penpot tool call each session is `high_level_overview` (no arguments).
3. Let the request trigger the matching penpot-* skill; use penpot-router when it spans several skills.

The MCP configuration remains in the user's global Codex config so secrets never land in this project.
<!-- penpot-ai-kit:end -->
