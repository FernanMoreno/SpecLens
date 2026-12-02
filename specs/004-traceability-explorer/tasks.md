---
description: "Dependency-ordered tasks for Traceability Explorer"
---

# Tasks: Traceability Explorer

**Input**: Design documents from `specs/004-traceability-explorer/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/core-api.md`, `quickstart.md`

**Tests**: Tests are included because the user previously requested tests for SpecLens development. Add each test before the implementation and verify the expected failure.

**Organization**: Tasks are grouped by user story and preserve the test-first order for the core and UI.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it changes a separate file and has no incomplete dependency.
- **[Story]**: User-story traceability label.
- Every task names the file it changes or validates.

## Phase 1: Setup

**Purpose**: No new project setup is required; the browser application, shared core package, and Node test runner are already configured.

## Phase 2: Foundational

**Purpose**: No shared blocking infrastructure is required. The graph uses the existing feature-local semantic model and source references.

## Phase 3: User Story 1 - Follow requirement references (Priority: P1) 🎯 MVP

**Goal**: Connect a parsed user story or task to a uniquely defined requirement only when its own authored text contains that requirement ID.

**Independent Test**: A feature with a requirement mentioned in a story and task returns two feature-local links with exact evidence lines; duplicates, cross-feature definitions, and fenced examples return no link.

### Tests for User Story 1

- [x] T001 [US1] Add failing tests for story-to-requirement and task-to-requirement links, unique resolution, line evidence, code-fence exclusion, and non-mutation in `tests/core.test.js`.

### Implementation for User Story 1

- [x] T002 [US1] Exclude fenced code examples from requirements, user stories, and task extraction, and implement deterministic explicit requirement links in `packages/core/index.js`.
- [x] T003 [US1] Define traceability node and link types plus `extractTraceabilityLinks` in `packages/core/index.d.ts`.

**Checkpoint**: Requirement links come only from explicit same-feature tokens with unique targets and exact source evidence.

## Phase 4: User Story 2 - Connect a task to its story (Priority: P1)

**Goal**: Connect a task to a user story only when its checklist item names that story's generated ID.

**Independent Test**: A task with a recognized `US` token links to that same-feature story; a task without a token, with a missing ID, or with a cross-feature ID remains unlinked.

### Tests for User Story 2

- [x] T004 [US2] Add failing tests for story ID case, separator and zero-padding normalization, direct task-to-story links, and missing or cross-feature story IDs in `tests/core.test.js`.

### Implementation for User Story 2

- [x] T005 [US2] Add explicit task-to-story link extraction and stable ordering in `packages/core/index.js`.

**Checkpoint**: Story-to-task links are present only when a task line directly names a matching story key.

## Phase 5: User Story 3 - Review linked and unlinked requirements (Priority: P2)

**Goal**: Provide a visual Traceability page that shows explicit links, unlinked requirements, and navigable endpoint and evidence locations.

**Independent Test**: Render a project with explicit links and one unlinked requirement; verify the page separates them, states that no relationships are inferred, and opens source documents at the requested lines.

### Tests for User Story 3

- [x] T006 [US3] Add failing tests for the Traceability page's explicit link details, unlinked requirement state, no-link clean state, and source-location actions in `tests/app.test.js`.

### Implementation for User Story 3

- [x] T007 [US3] Add Traceability sidebar navigation, relationship cards, unlinked requirement list, and endpoint/evidence source actions in `app.js`.
- [x] T008 [P] [US3] Add responsive styling for explicit links, endpoint cards, evidence locations, and unlinked requirements in `styles.css`.
- [x] T009 [P] [US3] Add explicit story and task ID references to the example project's sample documents without changing its feature, requirement, story, or task totals in `sample-data.js`.

**Checkpoint**: Users can distinguish authored relationships from missing links and open every displayed source location.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Align project documentation with the delivered behavior.

- [x] T010 [P] Document explicit reference syntax, feature-local matching, and the Traceability view in `README.md`.
- [x] T011 Run `node --test` and follow `specs/004-traceability-explorer/quickstart.md`; mark this task complete in `specs/004-traceability-explorer/tasks.md` only after all checks pass.

## Dependencies & Execution Order

### Phase Dependencies

- Setup and Foundational are satisfied by the current project.
- US1 follows the test-first order T001 → T002 → T003.
- US2 follows the test-first order T004 → T005 after the public core API exists.
- US3 follows both core stories with the test-first order T006 → T007; T008 and T009 can run after markup and core behaviors are defined.
- Polish follows all three stories; T010 is independent of test execution and T011 is last.

### User Story Dependencies

- **US1 (P1)**: Independently provides direct requirement links from stories and tasks.
- **US2 (P1)**: Extends the core links with task-to-story references after US1's node model exists.
- **US3 (P2)**: Displays all link kinds and the unlinked state from US1 and US2.

### Parallel Opportunities

- T008 (`styles.css`) and T009 (`sample-data.js`) can proceed after T007 establishes the page markup and core link behavior.
- T010 (`README.md`) can proceed after the public conventions are established by T005 and T007.
- Core tasks T002 and T005 remain sequential because both change `packages/core/index.js`.

## Implementation Strategy

1. Deliver direct requirement links with source evidence as the MVP.
2. Extend the graph with explicit task-to-story references.
3. Add a visual page with source navigation and a clear unlinked state.
4. Update examples and documentation, then run the full suite and quickstart.

## Notes

- [P] tasks change separate files and have no dependency on unfinished work.
- IDs resolve only within a feature.
- No link is inferred from wording, adjacency, task completion, or a transitive path.
