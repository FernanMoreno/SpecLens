---
description: "Dependency-ordered tasks for Spec Kit Task Explorer"
---

# Tasks: Spec Kit Task Explorer

**Input**: Design documents from `specs/009-task-explorer/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/task-explorer-ui.md`, `quickstart.md`

**Tests**: Included because the user requested tests earlier in this development thread. Parser and view tests must be added before their implementation changes and run red/green.

**Organization**: Tasks are grouped by independently verifiable user story.

## Phase 1: Setup

**Purpose**: Reuse the existing task parser, project totals, source reader, and test runner; no dependency or project initialization is needed.

- [x] T001 Confirm existing checkbox parsing, source references, task totals, and feature navigation in `packages/core/index.js`, `app.js`, and `tests/app.test.js`.

## Phase 2: Foundational

**Purpose**: Enrich the shared task model before the project-wide page consumes it.

## Phase 3: User Story 1 - Understand implementation work by feature and phase (Priority: P1) 🎯 MVP

**Goal**: Show the tasks already present in all feature task documents, grouped by feature and authored phase/story, with their original declared status and metadata.

**Independent Test**: Parse several task documents with phase headings, user-story headings, optional IDs/parallel markers, flat lists, and fenced examples; verify every recognized checkbox retains its text, status, group, and source line.

### Tests for User Story 1

- [x] T002 [P] [US1] Add parser tests for phase headings, story context, task IDs, `[P]` and `[USn]` metadata, checkbox status, one-based source lines, and code-fence exclusion in `tests/core.test.js`.
- [x] T003 [P] [US1] Add Tasks page tests for feature grouping, phase/story labels, task rows, checked state, source controls, and empty task projects in `tests/app.test.js`.
- [x] T004 [US1] Run the focused parser and page tests and confirm phase/story metadata and the Tasks page fail before implementation.

### Implementation for User Story 1

- [x] T005 [US1] Extend `parseTasks` to retain explicit phase, nested heading, story, task ID, and `[P]` metadata while preserving existing descriptions and source references in `packages/core/index.js` and `packages/core/index.d.ts`.
- [x] T006 [US1] Add the global Tasks page and navigation entry, grouping task rows by feature, phase, and explicit story context in `app.js`.
- [x] T007 [US1] Add native source buttons and delegated navigation from each task row to its original `tasks.md` line in `app.js`.

**Checkpoint**: Every parsed checkbox appears once in its authored feature/phase/story context with its source-declared status and exact source location.

## Phase 4: User Story 2 - Verify a task in its source (Priority: P1)

**Goal**: Keep task wording and status source-backed, and support pointer and keyboard navigation to each original checklist item.

**Independent Test**: Activate a source action from several feature groups by pointer and keyboard; verify the existing source reader opens the matching path and one-based task line.

### Tests for User Story 2

- [x] T008 [P] [US2] Add tests for source buttons with feature/path/line attributes and `openSourceLocation` behavior in `tests/app.test.js`.
- [x] T009 [US2] Run the source-navigation test and verify the missing task action fails before implementation.

### Implementation for User Story 2

- [x] T010 [US2] Add `data-task-open` delegation that opens the matching task feature, document, and exact line in `app.js`.

**Checkpoint**: Each task source action opens the original `tasks.md` at its authored checkbox line.

## Phase 5: User Story 3 - Focus on the work that matters (Priority: P2)

**Goal**: Filter the global list by feature and checked/unchecked state while keeping ungrouped tasks visible and counts accurate.

**Independent Test**: Filter a multi-feature task project by feature and completion state; verify visible rows and counts match the active filters and flat tasks remain in an ungrouped group.

### Tests for User Story 3

- [x] T011 [P] [US3] Add tests for feature filters, all/open/complete status filters, ungrouped tasks, visible counts, and no-match states in `tests/app.test.js`.
- [x] T012 [US3] Run the new filter/fallback tests and verify they fail before implementation.

### Implementation for User Story 3

- [x] T013 [US3] Add accessible feature and completion filters, accurate filtered totals, and explicit empty states in `app.js`.
- [x] T014 [US3] Add Payments task phase/story headings to `sample-data.js` while keeping the existing checkboxes and task descriptions intact.
- [x] T015 [US3] Add responsive, dark-theme, and visible keyboard-focus styles for task filters and rows in `styles.css`.
- [x] T016 [US3] Document task grouping, metadata, filtering, and read-only source navigation in `README.md` and complete `specs/009-task-explorer/quickstart.md`.

**Checkpoint**: Feature/status filters show only matching source tasks, counts match the visible list, and flat files remain available in an ungrouped group.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete feature against its spec and existing task totals/traceability.

- [x] T017 Run `node --test`, complete `specs/009-task-explorer/quickstart.md`, review the browser in dark mode and at 320 pixels, and mark this task complete only after all checks pass.
- [x] T018 Mark `specs/009-task-explorer/spec.md` Implemented and confirm the requirement checklist and all feature tasks are complete.

## Dependencies & Execution Order

- T001 confirms that the implementation extends current parsing and navigation.
- T002 and T003 precede T005 through T007; T004 confirms the red state.
- T008 precedes T010; T009 confirms the red state.
- T011 precedes T013; T012 confirms the red state.
- T014 and T015 follow stable task markup; T016 documents the completed UX.
- T017 is the full verification checkpoint; T018 is last.
- User story order: US1 -> US2 -> US3. US2 uses the task source path/line fields from US1; US3 filters the stable grouped task records from US1.

## Parallel Opportunities

- T002 and T003 can be authored in parallel because they touch different test files.
- T008 can be authored independently of core parser metadata tests.
- T014 and T015 touch sample data and styles after the task row markup stabilizes.

## Implementation Strategy

1. Deliver a read-only task list grouped by existing feature and authored phase/story.
2. Add exact source navigation for each task.
3. Add feature and completion filters, plus honest ungrouped handling for flat task files.
4. Demonstrate the view with Payments tasks, then run the full suite and browser walkthrough.

## Notes

- Task IDs and story tags are optional source metadata; do not generate or infer them.
- The task checkbox remains the only source of task completion state.
- No task changes task checkboxes, task text, or the user's feature documents.
