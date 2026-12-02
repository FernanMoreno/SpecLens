# Tasks: Semantic Specification Model

**Input**: Design documents from `/specs/002-semantic-model/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/core-api.md`

**Tests**: Include tests first for each story because the user requested tests and the specification requires source traceability.

**Organization**: Tasks are grouped by user story and map to the stories in `spec.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Independent work in different files with no dependency on unfinished tasks.
- **[Story]**: User-story reference; setup and shared work omit this label.
- All task descriptions name the files to change.

## Phase 1: Setup

**Purpose**: Establish a small workspace package boundary without adding runtime dependencies.

- [x] T001 Configure the root package workspace and `@speclens/core` package metadata in `package.json`, `pnpm-workspace.yaml`, and `packages/core/package.json`.
- [x] T002 [P] Add representative source files for a Spec Kit project in `tests/fixtures/spec-kit-project.js`.

## Phase 2: Foundational

**Purpose**: No additional blocking infrastructure is required; Node's built-in test runner and Spec Kit project scaffolding are already present.

## Phase 3: User Story 1 — Read a project as structured knowledge (Priority: P1)

**Goal**: Build a shared project model that retains recognized documents and their feature metadata.

**Independent Test**: Parse the fixture and assert its project, constitution, feature names, document paths, and raw content.

### Tests for User Story 1

- [x] T003 [US1] Write failing tests for project, constitution, feature, and raw document discovery in `tests/core.test.js`.

### Implementation for User Story 1

- [x] T004 [US1] Implement the pure `parseSpecKitProject` discovery and project model in `packages/core/index.js`.
- [x] T005 [US1] Add public model declarations and matching JSDoc types in `packages/core/index.d.ts` and `packages/core/index.js`.
- [x] T006 [US1] Route the example project and selected browser folder through the shared parser in `app.js`.
- [x] T007 [US1] Update regression assertions for unchanged overview counts and available feature documents in `tests/app.test.js`.

**Checkpoint**: The included example and a selected Spec Kit folder produce the same model shape, and the overview retains its current counts.

## Phase 4: User Story 2 — Trace an item to its source (Priority: P1)

**Goal**: Extract requirements, stories, and tasks with exact project-relative paths and one-based source lines.

**Independent Test**: Parse known source lines with LF and CRLF input, then assert each item points to its authored line and owning feature.

### Tests for User Story 2

- [x] T008 [US2] Write failing requirement, user story, and task extraction tests with source path and line assertions in `tests/core.test.js`.

### Implementation for User Story 2

- [x] T009 [US2] Extract functional and non-functional requirements with occurrence-level source locations in `packages/core/index.js`.
- [x] T010 [US2] Extract user stories, priorities, and checkbox tasks with source locations in `packages/core/index.js`.
- [x] T011 [US2] Read overview and requirement views from semantic collections while preserving UI behavior in `app.js`.

**Checkpoint**: Every item in the requirements view and task totals can be traced to a source file and line.

## Phase 5: User Story 3 — Keep original meaning available (Priority: P2)

**Goal**: Preserve documents and repeated item occurrences when sections or metadata are incomplete or unfamiliar.

**Independent Test**: Parse a fixture with unknown sections, a missing `spec.md`, incomplete story headings, and duplicate requirement IDs; compare the returned raw strings and source occurrences.

### Tests for User Story 3

- [x] T012 [US3] Add regression tests for duplicate IDs, incomplete stories, unknown sections, BOM, and mixed line endings in `tests/core.test.js`.

### Implementation for User Story 3

- [x] T013 [US3] Keep raw document text unchanged, retain every duplicate occurrence, and make scanning tolerant of BOM and line-ending variants in `packages/core/index.js`.
- [x] T014 [US3] Verify folders with partial recognized documents remain readable through the portal in `app.js` and `tests/app.test.js`.

**Checkpoint**: No authored content or duplicate occurrence is silently removed by semantic extraction.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the reusable package contract and document how to run it.

- [x] T015 Update the core API and semantic model documentation in `specs/002-semantic-model/contracts/core-api.md` and `specs/002-semantic-model/data-model.md` to match the shipped exports.
- [x] T016 Add package and test instructions for the shared core to `README.md` and `specs/002-semantic-model/quickstart.md`.
- [x] T017 Run `node --test` for `packages/core/index.js`, `tests/core.test.js`, and `tests/app.test.js`; validate the commands in `specs/002-semantic-model/quickstart.md` from the repository root.

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependency; creates the package boundary and reusable test fixture.
- **Foundational (Phase 2)**: No separate work; the current Node test runner and Spec Kit layout already satisfy the prerequisite.
- **User Stories (Phase 3+)**: Execute in priority order because each later story adds semantics to the shared model created by US1.
- **Polish (Phase 6)**: Depends on all three stories.

### User Story Dependencies

- **US1 (P1)**: Depends on Setup; establishes the project and feature model.
- **US2 (P1)**: Depends on US1; adds extracted semantic items and source references.
- **US3 (P2)**: Depends on US1 and US2; preserves edge cases and repeated occurrences in the complete model.

### Parallel Opportunities

- T002 can run alongside T001 because the fixture and package manifests are separate files.
- The tests in each story should be written before that story's implementation tasks.
- Stories are sequential because they extend the same model and `packages/core/index.js`.

## Implementation Strategy

1. Establish the package boundary and fixture.
2. Deliver US1 as the first usable increment and keep the portal counts stable.
3. Add source-aware extraction in US2.
4. Add tolerant, source-preserving behavior in US3.
5. Run the full suite and quickstart after the final model integration.
