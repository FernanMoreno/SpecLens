# Tasks: Git-backed Specification History

**Input**: Design documents from `specs/012-spec-history/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/history-ui.md`, `quickstart.md`

**Tests**: Tests are included because the user explicitly requested testing and this feature depends on repository state, patch safety, and source preservation.

**Organization**: Tasks are grouped by user story and sequenced so the data model and CLI adapter are ready before the History UI.

## Phase 1: Setup

**Purpose**: Make the new local adapter available in preview and packaged static assets.

- [x] T001 Add `git-history.js` to the root `package.json` file allowlist and confirm no runtime dependencies are introduced.

## Phase 2: Foundational

**Purpose**: Extend the shared project snapshot safely before timeline or comparison data is collected.

- [x] T002 [P] Add `ProjectSnapshot.history` serialization and validation tests in `tests/cli.test.js`, covering unavailable/empty/available states and path allowlisting for every `DocumentChange` path in `specs/012-spec-history/data-model.md`.
- [x] T003 [P] Add a test in `tests/app.test.js` that parses an embedded `ProjectSnapshot.history` while preserving current source-backed project files.
- [x] T004 Implement the supported Spec Kit path predicate and optional `ProjectSnapshot.history` validation in `project-data.js`, following the `ProjectSnapshot.history` and `HistorySnapshot.status`, `HistorySnapshot.reason`, `HistorySnapshot.limit`, `HistorySnapshot.hasMore`, and `HistorySnapshot.revisions` constraints in `data-model.md`.
- [x] T005 Update `parseProjectSnapshot` in `app.js` to retain validated history metadata without changing normal folder-loading or example-project behavior.

**Checkpoint**: A browser snapshot may carry valid Git history while current project files and all non-Git loading paths continue to work.

## Phase 3: User Story 1 - Browse specification history (Priority: P1) 🎯 MVP

**Goal**: Show a bounded timeline containing only committed changes to recognized Spec Kit documents.

**Independent Test**: Use a temporary Git repository containing specification commits, code-only commits, and more than 50 relevant changes; verify the newest 50 relevant revisions, metadata, filters, and `hasMore` behavior.

### Tests for User Story 1

- [x] T006 Add temporary repository fixtures and `collectSpecHistory` tests in `tests/git-history.test.js` for recognized document paths, code-only commit exclusion, commit metadata, changed-path metadata for feature/document filters, ordering, and the 50-revision window.
- [x] T007 Add CLI tests in `tests/cli.test.js` proving preview and build include an optional history snapshot and a non-repository project still starts successfully.
- [x] T008 Add History page tests in `tests/app.test.js` for revision metadata, feature/document filters, truncated-history messaging, and separate empty/unavailable states.

### Implementation for User Story 1

- [x] T009 Implement local Git discovery and revision metadata collection in `git-history.js` with built-in commands passed as an argument array, without shell or remote commands; return `HistorySnapshot.status`, `HistorySnapshot.reason`, `HistorySnapshot.limit`, `HistorySnapshot.hasMore`, and `HistorySnapshot.revisions`, plus `SpecificationRevision.hash`, `SpecificationRevision.shortHash`, `SpecificationRevision.parentHash`, `SpecificationRevision.author`, `SpecificationRevision.authoredAt`, `SpecificationRevision.subject`, `SpecificationRevision.isMerge`, and `SpecificationRevision.changes` following their constraints in `data-model.md`.
- [x] T010 Include the optional history snapshot in the project passed by `cli.js` to both `listenSpecLensServer` and `buildStaticPortal`, keeping Git errors non-blocking for preview and export.
- [x] T011 Replace the History placeholder in `app.js` with the newest-first revision timeline, filters, selected-row state, clear count/window text, and non-repository/empty/browser-loaded states following `contracts/history-ui.md`.

**Checkpoint**: CLI preview shows specification-only revisions; unrelated code commits are omitted and no-history projects remain readable.

## Phase 4: User Story 2 - Compare a specification revision (Priority: P1)

**Goal**: Inspect exact document-level changes between a selected revision and its first parent.

**Independent Test**: Select revisions that add, modify, delete, rename, merge, and initially create a recognized document; verify paths, first-parent baseline, and escaped unified patch lines.

### Tests for User Story 2

- [x] T012 Add Git integration cases in `tests/git-history.test.js` for root, merge, add, modify, delete, and rename revisions, and assert only recognized paths receive patches.
- [x] T013 Add History UI tests in `tests/app.test.js` for context/add/remove line rendering, initial/merge baseline labels, before/after rename paths, inert commit/diff text, and opening an existing current file in the source reader.
- [x] T014 Add a static-build integration test in `tests/cli.test.js` proving a generated portal retains the full selected history and document patches without a Git checkout.

### Implementation for User Story 2

- [x] T015 Populate `DocumentChange.status`, `DocumentChange.previousPath`, `DocumentChange.currentPath`, and `DocumentChange.patch` in `git-history.js` according to each field's constraints in `data-model.md`; compare only with the first parent, use an empty baseline for root commits, and disable external diff and text-conversion helpers.
- [x] T016 Render the selected revision's escaped, source-ordered diff lines and before/after paths in `app.js` and `styles.css`, and add an **Open current file** action only when the path exists in the current snapshot, following `contracts/history-ui.md`.
- [x] T017 Verify static history exports include the Git adapter and embedded patches using the `package.json` allowlist and `cli.js` build path; retain refusal to overwrite non-empty output directories.

**Checkpoint**: Users can inspect exact committed changes in preview or static export and open the current source version without writing to the project.

## Phase 5: User Story 3 - Understand when history is unavailable (Priority: P2)

**Goal**: Keep other SpecLens views useful when Git is absent, unavailable, or has no relevant committed changes.

**Independent Test**: Preview non-repository, empty-history, and dirty-working-tree fixtures; verify an accurate History message, unchanged repository state, and continued access to Overview and source readers.

### Tests for User Story 3

- [x] T018 Add tests in `tests/git-history.test.js` for a missing Git command, a non-repository, no relevant commits, and a dirty working tree; verify collection does not alter status/index or refs.
- [x] T019 Add app coverage in `tests/app.test.js` for actionable CLI-only guidance and continued non-History navigation when history data is absent or unavailable.

### Implementation for User Story 3

- [x] T020 Complete safe fallback reasons in `git-history.js` and actionable History guidance in `app.js`; keep browser-selected folders and sample mode non-blocking and exclude uncommitted changes from committed history.

**Checkpoint**: All Git absence/error states are explained without preventing project reading.

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T021 Update `README.md` and `specs/012-spec-history/quickstart.md` with Git availability, local-only behavior, supported-history scope, CLI preview, static exports, and comparison limits.
- [x] T022 Run the temporary-repository walkthrough, verify the current no-repository workspace state, run `node --test` and `npm pack --dry-run`, confirm `specs/012-spec-history/checklists/requirements.md` and `specs/012-spec-history/tasks.md`, and mark `specs/012-spec-history/spec.md` Implemented only after all checks pass.

## Dependencies & Execution Order

- T001 establishes the distributable adapter before static export is verified.
- T002 and T003 precede T004; T004 and T005 establish the optional snapshot contract before any timeline UI.
- T006 through T008 are story tests; T009 through T011 implement User Story 1 after the shared snapshot foundation.
- T012 through T014 precede T015 through T017; comparison work builds on the committed-revision timeline and is verified in both preview and static export.
- T018 and T019 precede T020; graceful states must be verified before closing the empty/error flows.
- T021 follows stable behavior; T022 performs final package, test, fixture, and UI validation.
- Story order: US1 → US2 → US3; each story depends on the shared snapshot foundation.

## Parallel Opportunities

- T002 and T003 touch separate test files and can be prepared in parallel.
- T006, T007, and T008 touch separate test files but should run after the shared schema in T004 is known.
- T012, T013, and T014 test separate layers and can be prepared in parallel after the patch contract is fixed.
- T018 and T019 test separate layers and can be prepared in parallel.
- Tasks touching `app.js`, `tests/app.test.js`, `git-history.js`, or `tests/git-history.test.js` remain sequential within their test/implementation pair.

## Implementation Strategy

1. Make the optional history snapshot safe and backward-compatible.
2. Deliver a specification-only timeline as the MVP, using temporary Git repositories for reproducible history.
3. Add first-parent patches and current-source navigation, including portability to static export.
4. Verify unavailable states, read-only guarantees, full tests, package contents, and the browser walkthrough.

## Notes

- Git commands are read-only and operate on the selected local project; the current SpecLens workspace itself is not a Git repository.
- User-authored commit messages and patch lines are inert text, never commands or Markdown.
- The next-user-page navigation and default Git CLI are not required; history is one snapshot at preview/build startup.
