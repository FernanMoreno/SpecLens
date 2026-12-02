---
description: "Dependency-ordered tasks for Spec Validation"
---

# Tasks: Spec Validation

**Input**: Design documents from `specs/003-spec-validation/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/core-api.md`, `quickstart.md`

**Tests**: Tests are included because the user explicitly requested tests for this development work. Add tests first and verify each new test fails before implementing its behavior.

**Organization**: Tasks are grouped by user story so validation logic and the explorer can be delivered in independently verifiable increments.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because it changes a separate file and has no incomplete dependency.
- **[Story]**: User-story traceability label.
- Every task names the file it changes or validates.

## Phase 1: Setup

**Purpose**: No new project setup is required; the ESM package and Node test runner are already configured.

## Phase 2: Foundational

**Purpose**: No shared blocking infrastructure is required. Each story builds on the current parsed project model and its raw recognized documents.

## Phase 3: User Story 1 - Find duplicate requirement IDs (Priority: P1) 🎯 MVP

**Goal**: Detect each repeated normalized requirement ID once within its feature, listing all definition locations while allowing reuse in separate features.

**Independent Test**: Validate a model with a repeated ID in one feature and the same ID in another feature; only one duplicate issue is returned, with all locations.

### Tests for User Story 1

- [x] T001 [US1] Add failing duplicate grouping, feature-scope, authored-ID, and no-mutation tests in `tests/core.test.js`.

### Implementation for User Story 1

- [x] T002 [US1] Implement source-preserving requirement-definition extraction, normalized grouping, and deterministic duplicate issues in `packages/core/index.js`.
- [x] T003 [US1] Define `ValidationIssue`, `ValidationIssueCode`, and `validateSpecKitProject` declarations in `packages/core/index.d.ts`.

**Checkpoint**: Duplicate IDs produce one stable issue per feature-local normalized ID, with each definition location available.

## Phase 4: User Story 2 - Find unresolved requirement references (Priority: P1)

**Goal**: Find each undefined requirement token in recognized feature documents, respecting code fences and feature-local resolution.

**Independent Test**: Validate recognized documents containing defined and undefined tokens, including tokens in backtick and tilde code fences; only undefined tokens outside fences are reported at their exact lines.

### Tests for User Story 2

- [x] T004 [US2] Add failing tests for unresolved references, same-feature resolution, separator/case equivalence, unrecognized files, code-fence variants, and stable ordering in `tests/core.test.js`.

### Implementation for User Story 2

- [x] T005 [US2] Scan all recognized raw documents outside matching backtick and tilde fences, resolve tokens within each feature, and return source-located issues in deterministic order in `packages/core/index.js`.

**Checkpoint**: All unresolved token occurrences outside code blocks have one-based locations and cross-feature definitions never resolve them.

## Phase 5: User Story 3 - Review and open a validation issue (Priority: P2)

**Goal**: Show every validation issue and open each reported source line from Requirements.

**Independent Test**: Load a project with duplicate and unresolved issues, verify the Requirements view presents each kind, ID, feature, file, and line, then open a source location and confirm the selected document and line are exposed to the reader. A clean project displays an explicit clean state.

### Tests for User Story 3

- [x] T006 [US3] Add failing tests for validation issue access, source-location navigation state, and rendered one-based Markdown line anchors in `tests/app.test.js`.

### Implementation for User Story 3

- [x] T007 [US3] Add the validation panel, per-location Open line actions, clean state, and exported source-navigation helper in `app.js`.
- [x] T008 [US3] Render Markdown line markers, focus the selected line, and support matching backtick and tilde fences in `app.js`.
- [x] T009 [P] [US3] Style validation issue rows, source actions, clean state, and focused source line in `styles.css`.

**Checkpoint**: Every issue is reviewable and opens its exact feature document and highlighted line without changing the source.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Keep product guidance aligned with the delivered behavior.

- [x] T010 [P] Update validation behavior and source navigation guidance in `README.md`.
- [x] T011 Run `node --test` and verify the clean-state Requirements screen at `http://localhost:4400` following `specs/003-spec-validation/quickstart.md`.

## Dependencies & Execution Order

### Phase Dependencies

- Setup and Foundational are already satisfied by the current project structure.
- US1 follows the test-first order T001 → T002 → T003.
- US2 follows US1 and its test-first order T004 → T005.
- US3 follows the core validator and its test-first order T006 → T007 → T008. T009 can run after T007 establishes the class names.
- Polish follows all three stories; T010 can be done independently of UI styling, and T011 is last.

### User Story Dependencies

- **US1 (P1)**: Independent duplicate detection MVP; no other story dependency.
- **US2 (P1)**: Extends the public validator created in US1.
- **US3 (P2)**: Displays validator output and relies on US1 and US2.

### Parallel Opportunities

- T009 (`styles.css`) can proceed after T007 defines the markup and class names.
- T010 (`README.md`) can proceed after the public behavior is fixed by T005 and T007.
- No core implementation tasks are marked parallel because they update the same module and API contract.

## Implementation Strategy

1. Deliver duplicate diagnostics as the first independently verifiable increment.
2. Extend the same API with feature-local unresolved-reference diagnostics.
3. Add the explorer issue panel and highlighted source navigation.
4. Update usage guidance and run the complete test suite plus the local quickstart.

## Notes

- All issue locations are repository-relative and one-based.
- Requirement ID normalization is for comparison only; output retains authored spelling.
- Validation is read-only and local.
