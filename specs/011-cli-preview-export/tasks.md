---
description: "Dependency-ordered tasks for Local CLI Preview and Static Export"
---

# Tasks: Local CLI Preview and Static Export

**Input**: Design documents from `specs/011-cli-preview-export/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/cli-contract.md`, `quickstart.md`

**Tests**: Included because the user requested tests earlier in this development thread. Add CLI and integration tests before the corresponding implementation tasks.

**Organization**: Tasks are grouped by independently verifiable user story.

## Phase 1: Setup

**Purpose**: Expose the local command through the existing Node package.

- [x] T001 Add package version, `speclens` binary mapping, and runtime file allowlist to `package.json`.

## Phase 2: Foundational

**Purpose**: Define a shared, safely embedded project snapshot before preview or build uses it.

- [x] T002 [P] Add `project-data.js` serialization and HTML-embedding contract tests in `tests/cli.test.js`, covering `ProjectSnapshot.name`, `ProjectSnapshot.files`, and `ProjectFile.path` and `ProjectFile.content` constraints from `data-model.md`.
- [x] T003 [P] Add tests for parsing an embedded snapshot into a source-backed project in `tests/app.test.js`, including `ProjectFile.lastModified` behavior from `data-model.md`.
- [x] T004 Implement snapshot validation and safe JSON embedding in `project-data.js`, and add `parseProjectSnapshot` plus the embedded-project bootstrap in `app.js` and `index.html`, following `ProjectSnapshot.name`, `ProjectSnapshot.files`, `ProjectFile.path`, `ProjectFile.content`, and `ProjectFile.lastModified` in `data-model.md`.

**Checkpoint**: A browser document can initialize from a safe, source-backed snapshot while the default example remains unchanged.

## Phase 3: User Story 1 - Preview the current project (Priority: P1) 🎯 MVP

**Goal**: Start a loopback-only preview from the current or explicitly selected project and print its URL.

**Independent Test**: Start preview for a fixture project on an ephemeral port; verify its project name, counts, source paths, injected snapshot, and local-only URL while unrelated files stay out.

### Tests for User Story 1

- [x] T005 Add discovery tests for supported constitution and feature documents, path normalization, modification times, and ignored files in `tests/cli.test.js`, asserting the `ProjectFile.path`, `ProjectFile.content`, and `ProjectFile.lastModified` rules in `data-model.md`.
- [x] T006 Add preview-server and command integration tests in `tests/cli.test.js` for injected project data, asset responses, GET/HEAD behavior, loopback binding, URL output, and request-path traversal protection.

### Implementation for User Story 1

- [x] T007 Implement allowlisted Spec Kit file discovery and snapshot creation in `cli.js`, preserving `ProjectFile.path`, `ProjectFile.content`, optional `ProjectFile.lastModified`, and stable `ProjectSnapshot.files` ordering as constrained by `data-model.md`.
- [x] T008 Refactor `server.mjs` to export an importable server factory that serves only reader assets, embeds `PreviewSession.snapshot`, satisfies `PreviewSession.host` and `PreviewSession.port` in `data-model.md`, accepts GET/HEAD, and preserves `node server.mjs` behavior.
- [x] T009 Implement `CLIInvocation.command`, `CLIInvocation.projectPath`, and `CLIInvocation.port` from `data-model.md` in `cli.js`; start the preview server and print the project summary and local URL.

**Checkpoint**: One command opens the selected project's existing SpecLens views without browser folder selection or source writes.

## Phase 4: User Story 2 - Share a static project portal (Priority: P1)

**Goal**: Write a browsable, static portal containing only reader assets and recognized project content.

**Independent Test**: Build a fixture project to an empty directory, serve it with a static server, and confirm the project renders; verify unrelated Markdown is absent and a non-empty output remains unchanged after a rejected build.

### Tests for User Story 2

- [x] T010 Add static-build tests in `tests/cli.test.js` for the asset allowlist, embedded snapshot, default/explicit output paths, and refusal to overwrite a non-empty directory.

### Implementation for User Story 2

- [x] T011 Implement `speclens build` in `cli.js` to write `CLIInvocation.outputPath`, `StaticPortal.outputPath`, `StaticPortal.assets`, and `StaticPortal.snapshot` plus `ProjectSnapshot.name` and `ProjectSnapshot.files` from `data-model.md` without copying unrelated project files or replacing a non-empty destination.

**Checkpoint**: The exported directory can be served without the original checkout or an application backend.

## Phase 5: User Story 3 - Understand command results and protect files (Priority: P2)

**Goal**: Provide clear help and safe, actionable failures for invalid commands, project paths, ports, and outputs.

**Independent Test**: Run help/version and invalid-input cases; verify exit status and messages, and confirm project and existing destination contents remain unchanged.

### Tests for User Story 3

- [x] T012 Add CLI tests in `tests/cli.test.js` for help/version, invalid options and values, unreadable/empty projects, unavailable ports, and clear non-zero failure results.

### Implementation for User Story 3

- [x] T013 Complete `CLIInvocation.command`, `CLIInvocation.projectPath`, `CLIInvocation.port`, and `CLIInvocation.outputPath` validation from `data-model.md`, plus help/version output, port conflict handling, and actionable filesystem/build errors in `cli.js` to satisfy `contracts/cli-contract.md`.

**Checkpoint**: Invalid input is understandable and never overwrites source files or a non-empty static output.

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T014 Update `README.md` and `specs/011-cli-preview-export/quickstart.md` with preview, build, defaults, output safety, and current private-package invocation.
- [x] T015 Validate the package file list with `npm pack --dry-run`, run `node --test`, complete the CLI browser walkthrough, verify this feature's tasks and checklists, and mark `spec.md` Implemented.

## Dependencies & Execution Order

- T001 establishes the package entry before end-to-end CLI commands are exercised.
- T002 and T003 precede T004; tests must fail before snapshot and app initialization are implemented.
- T005 and T006 precede T007 through T009; collector, server, and command behavior share the same snapshot contract.
- T010 precedes T011; build tests verify the output contract before static export is added.
- T012 precedes T013; help and failure handling are tested before implementation is finalized.
- T014 follows stable CLI behavior; T015 is the final verification and status checkpoint.
- User story order: US1 -> US2 -> US3.

## Parallel Opportunities

- T002 and T003 can run in parallel because they add tests in separate files.
- T005 and T006 touch the same test file and should be done sequentially.
- User stories depend on the shared snapshot foundation; implement them sequentially in priority order.

## Implementation Strategy

1. Establish an inert snapshot and browser bootstrap while preserving the sample project.
2. Deliver local preview as the MVP, with strict document discovery and a loopback server.
3. Add static export from the same snapshot, with an asset allowlist and non-destructive output rules.
4. Finish command help/errors, documentation, package inspection, automated tests, and a browser walkthrough.

## Notes

- The CLI is a local package entry point; publishing the private workspace package is outside this increment.
- Git history and change comparison remain deferred as requested.
