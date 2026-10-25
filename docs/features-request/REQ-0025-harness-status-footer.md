---
id: REQ-0025
requested_on: 2026-10-25
title: Harness status in the editor footer
---

# Harness status in the editor footer

## Request and motivation

The repository runs three environments with different ports and databases:
scratch and showcase on the dev stack, and the test environment with its own
database. Remembering which one is running currently means running
`harness doctor`, which execs into the container engine and reports much more
than needed, or `harness dev status`, which only covers the dev stack and also
consults the container engine.

The status should be cheap enough to show continuously, and its application
ports should open the page when clicked.

## What is built

- `harness status [--json]` reads the state files `harness dev` and
  `harness env` already write, probes each recorded port, and reports the dev
  and test stacks for the current worktree. It never calls the container
  engine, so a run takes milliseconds. It does not replace `harness dev status`
  (compose state) or `harness doctor` (deep health).
- The JSON form is the contract for tooling; missing stacks are `null` rather
  than an error.
- `.pi/extensions/harness.ts` renders that report in Pi's footer, with the
  work, showcase and test backend ports as OSC 8 hyperlinks. It refreshes when
  a session starts, after an agent run settles, and on `/harness-status` or
  `ctrl+shift+h`. There is no timer.
- `/spin-up [local|docker]` and `/spin-down` run `harness env up` and
  `harness env teardown` for this worktree from the editor, then refresh the
  footer. They are user commands: the model keeps using the CLI through bash.
- `replay_recording` reports whether `harness-artifacts/replay/.recording.json`
  exists — the same signal `harness doctor` uses. The footer shows a `REC` chip
  while it does, because a forgotten recording captures what the user does next.
- A failed read degrades to `harness unavailable`; the extension never blocks a
  turn and never raises into the session.

## Exclusions

- Other worktrees' stacks are not listed. The report is scoped to the worktree
  the editor opened, which is the one its commands act on.
- The widget does not replace `doctor`. Readiness, Postgres connections and the
  active test config stay there.
- No polling. A stale indicator would be worse than none.

## Acceptance criteria

- `harness status --json` reports dev and test stacks for the current worktree,
  marks closed ports, and exits 0 when neither exists.
- Unit tests cover dev only, test only in both modes, both, neither, and the
  JSON shape.
- In a Pi session the footer shows the dev and test ports after startup and
  after an agent run; clicking an application port opens it in a terminal that
  supports OSC 8 links.
- `/spin-up` starts this worktree's test environment in the requested mode and
  `/spin-down` stops it; both report failure with the harness line that explains
  it and never leave the footer stale.

## Tickets

- `REQ-0025/T01` — the CLI report and the footer widget, including tests and
  this documentation.
- `REQ-0025/T02` — `/spin-up` and `/spin-down` in the same extension.
- `REQ-0025/T03` — the replay recording indicator.

## Remaining uncertainty

- OSC 8 links depend on the terminal. Terminals without link support show the
  plain `localhost:<port>` text, which is still readable.
- The footer line is truncated by Pi at the terminal width, so a narrow terminal
  shows the dev ports and drops the test ports at the end.
