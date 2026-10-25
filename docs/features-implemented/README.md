# Implemented features

One short document per feature that exists. Each says **what it does**, **how it
is built**, and its **limits**. This is not a changelog or a test log.

Template:

```markdown
# <Feature>

<One sentence: what it is for.>

## What it does

## How it is built

## Used by          <!-- only when it has real callers -->

## Limits
```

## Index

| Feature | Document |
|---|---|
| Opt-in development workflow skills | [development-skills.md](development-skills.md) |
| Three environments: test, scratch, showcase | [development-stack.md](development-stack.md) |
| Record actions and generate tests | [action-replay.md](action-replay.md) |
| Write documents on their reading page | [in-place-editing.md](in-place-editing.md) |
| Compare the app with the prototype | [harness-tooling.md](harness-tooling.md) |
| Admin chat call over Haystack and Ollama | [world-assistant-transport.md](world-assistant-transport.md) |
| Component tests: JinjaX in Chromium | [component-tests.md](component-tests.md) |
| Material 3 token provenance | [material-token-provenance.md](material-token-provenance.md) |
| Create campaign content as drafts | [draft-first-content.md](draft-first-content.md) |
| Pick a document tint | [tint-picker.md](tint-picker.md) |
| Render and reference Markdown summaries | [markdown-summaries.md](markdown-summaries.md) |
| A mention that reads as a link in a sentence | [mention-weight.md](mention-weight.md) |
| Keep and restore uploaded images | [image-history.md](image-history.md) |
| Edit the image, face and history in place | [live-image-editor.md](live-image-editor.md) |
| Buttons and selection groups, stable geometry | [button-groups.md](button-groups.md) |
| One action-button skin and one status-pill skin | [button-pill-skins.md](button-pill-skins.md) |
| One M3 text field: filled and outlined | [field-anatomy.md](field-anatomy.md) |
| Icon-only commands with a label and a tooltip | [icon-button.md](icon-button.md) |
| One aspect ratio for a media block | [media-frame.md](media-frame.md) |
| What a list shows when it is empty | [empty-state.md](empty-state.md) |
| On/off settings | [switch.md](switch.md) |
| Two views of the same document | [tabs.md](tabs.md) |
| The page's single save indicator | [save-indicator.md](save-indicator.md) |
| Choose from a known list, or type freely | [combobox.md](combobox.md) |
| Grid, VStack, HStack: layout as components | [layout-primitives.md](layout-primitives.md) |
| The supported component options, experiments and reserved no-ops | [component-vocabulary.md](component-vocabulary.md) |
| One owner per root selector, one asset declaration per component | [css-ownership.md](css-ownership.md) |
| One grid for a document and its backlinks | [document-layout.md](document-layout.md) |
| One dialog surface for confirmations and overlays | [dialog-pattern.md](dialog-pattern.md) |
| One ordered keyboard sequence across document blocks | [document-navigator.md](document-navigator.md) |
| Icons or shapes for every role mark, applied on selection | [symbol-style.md](symbol-style.md) |
| See and change who can access a world | [world-access.md](world-access.md) |
| Document bar: facts and commands in two regions | [docbar-regions.md](docbar-regions.md) |
| The collection creation grammar: a card in grids, a masthead command elsewhere | [collection-create-card.md](collection-create-card.md) |
| One collection language: entity cards, story bands, ledgers and rows | [collection-language.md](collection-language.md) |
| Compose a story from sessions | [story-composition.md](story-composition.md) |
| Open a document's details in a panel | [doc-details.md](doc-details.md) |
| Author a page and its address | [page-authoring.md](page-authoring.md) |
| One accessible shell: rail, topbar, drawer and identity | [shell.md](shell.md) |
| Search the archive from a dialog combobox | [palette.md](palette.md) |
| The auth cover/colophon and the landing redirect | [auth-surface.md](auth-surface.md) |
| Admin users/invitations and account settings in the atlas system | [admin-settings.md](admin-settings.md) |
| Request feedback, one owner per surface, and designed error pages | [request-feedback.md](request-feedback.md) |
| Server-rendered icons and self-hosted fonts | [icon-and-font-delivery.md](icon-and-font-delivery.md) |
| Final responsive and visual pass: audit table, fixes, accepted findings | [final-pass.md](final-pass.md) |
| Remove the transitional frontend system: one owner, no dead names | [final-consolidation.md](final-consolidation.md) |
| Compare Kanboard and Vikunja locally, with isolated persistent data | [local-task-boards.md](local-task-boards.md) |
| Production image, isolated credentials and persistent runtime storage | [production-deployment.md](production-deployment.md) |
| Request IDs, dates and links, validated offline | [request-metadata.md](request-metadata.md) |
| Release notes: write now, publish on Oscar's version | [release-notes.md](release-notes.md) |
| Local AFK coordinator watchdog and safe CLI wake-up | [afk-watchdog.md](afk-watchdog.md) |
| The drawing workspace: tools, artboard, layers | [drawing-workspace.md](drawing-workspace.md) |
