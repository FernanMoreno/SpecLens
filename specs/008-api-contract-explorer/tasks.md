---
description: "Dependency-ordered tasks for API Contract Explorer"
---

# Tasks: API Contract Explorer

**Input**: Design documents from `specs/008-api-contract-explorer/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/api-operation-card.md`, `quickstart.md`

**Tests**: Included because the user requested tests earlier in this development thread. The initial operation tests and the root-level boundary regression were run red/green against their corresponding implementation changes.

**Organization**: Tasks are grouped by independently verifiable user story.

## Phase 1: Setup

**Purpose**: Reuse the existing `api-contract` document recognition, project reader, and test runner; no dependency or project initialization is needed.

- [x] T001 Confirm the existing `api-contract.md` document type and feature document fixture conventions in `packages/core/index.js` and `tests/fixtures/spec-kit-project.js`.

## Phase 2: Foundational

**Purpose**: No blocking infrastructure changes are required; API operation records are derived from existing project feature documents.

## Phase 3: User Story 1 - Scan documented API operations (Priority: P1) 🎯 MVP

**Goal**: Render each explicitly headed API operation as an accessible card with its authored method, path, title, Markdown body, and exact source action.

**Independent Test**: Parse and render a contract with multiple supported headings; verify each card's method/path/title, source order, full body, and one-based source mapping.

### Tests for User Story 1

- [x] T002 [P] [US1] Add parser tests for supported methods, exact paths, optional title, source order, body, and inclusive source bounds in `tests/core.test.js`.
- [x] T003 [P] [US1] Add app tests for operation card content, escaping, source buttons, Markdown body line mapping, and unchanged documents without operations in `tests/app.test.js`.
- [x] T004 [US1] Run the focused API operation tests in `tests/core.test.js` and `tests/app.test.js` and verify the missing parser/card behavior fails before implementation.

### Implementation for User Story 1

- [x] T005 [US1] Add `ApiOperation` records and `extractApiOperations(project)` parsing for feature `api-contract` documents in `packages/core/index.js` and `packages/core/index.d.ts`.
- [x] T006 [US1] Render API operation cards from API contract headings and pass operations only for the active `api-contract` document in `app.js`.
- [x] T007 [US1] Add delegated pointer and keyboard source actions that open the original operation heading line in `app.js`.

**Checkpoint**: A recognized operation renders once with its complete authored body; all displayed source actions open the heading's exact line.

## Phase 4: User Story 2 - Preserve unclassified contract content (Priority: P1)

**Goal**: Keep text outside operation ranges readable and avoid interpreting prose, fenced examples, unsupported methods, or custom headings as operations.

**Independent Test**: Render a contract containing a preamble, recognized operations, a custom heading, and method/path examples in fenced code; verify the Markdown remains in source order and no unsupported card is created.

### Tests for User Story 2

- [x] T008 [P] [US2] Add parser tests for fenced heading exclusion, unsupported methods, peer/ancestor boundary rules, nested headings, BOM, and CRLF in `tests/core.test.js`.
- [x] T009 [P] [US2] Add app tests for preserved content before/between/after cards, no-operation fallback, and card substitution limited to `api-contract` in `tests/app.test.js`.
- [x] T010 [US2] Run the fallback and boundary tests in `tests/core.test.js` and `tests/app.test.js`, reproducing the root-heading boundary failure before its fix.

### Implementation for User Story 2

- [x] T011 [US2] Bound operation ranges at the next recognized operation or a non-operation heading at the same or shallower level while preserving deeper subsections and code fences in `packages/core/index.js`.
- [x] T012 [US2] Replace only recognized source ranges and pass exact Markdown body line offsets through the existing generic Markdown renderer in `app.js`.

**Checkpoint**: Only explicit supported headings become cards; unclassified contract Markdown remains readable and ordered.

## Phase 5: User Story 3 - Read operations comfortably in the existing project view (Priority: P2)

**Goal**: Demonstrate the API contract view in the sample project and keep it consistent with existing dark, keyboard, and narrow-screen reader behavior.

**Independent Test**: Open the Payments API contract, navigate by keyboard to an operation source action, and inspect its cards in dark mode and at 320 pixels wide.

### Tests for User Story 3

- [x] T013 [US3] Add a sample Payments `api-contract.md` fixture in `sample-data.js` with `POST /payments` and `GET /payments/{paymentId}` request/response content, and cover parsed operations in `tests/core.test.js` and `tests/app.test.js`.
- [x] T014 [US3] Add responsive, dark-theme, and visible keyboard-focus styles for API operation cards in `styles.css`.

### Implementation for User Story 3

- [x] T015 [US3] Document supported API headings, visual representation, source navigation, and Markdown fallback in `README.md` and complete the reader walkthrough in `specs/008-api-contract-explorer/quickstart.md`.

**Checkpoint**: The sample demonstrates the feature and the operations remain readable and source navigable across supported themes and viewport sizes.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the complete feature against its spec and existing reader behavior.

- [x] T016 Run `node --test`, complete `specs/008-api-contract-explorer/quickstart.md`, review the browser at dark mode and 320-pixel width, and mark this task complete only after all checks pass.
- [x] T017 Mark `specs/008-api-contract-explorer/spec.md` Implemented and confirm the requirements checklist and all feature tasks are complete.

## Dependencies & Execution Order

- T001 confirms that the implementation uses existing API contract document support.
- T002 and T003 precede T005 through T007; T004 confirms the red state.
- T008 and T009 precede T011 and T012; T010 confirms the red state.
- T013 and T014 follow stable operation markup and parser behavior; T015 documents the completed UX.
- T016 is the full verification checkpoint; T017 is last.
- User story order: US1 -> US2 -> US3. US2 depends on the operation card renderer from US1; US3 depends on stable parsing and rendering.

## Parallel Opportunities

- T002 and T003 can be authored in parallel because they touch different test files.
- T008 and T009 can be authored in parallel because they touch different test files.
- T013 and T014 touch sample/test files and styles respectively after the card markup stabilizes.

## Implementation Strategy

1. Deliver the operation-card MVP for explicit supported headings, body Markdown, and source navigation.
2. Verify code-fence exclusion, heading boundaries, and preservation of all unclassified source content.
3. Add a representative Payments contract, responsive styling, and README walkthrough.
4. Run the full suite and the local browser walkthrough; do not modify original project contract files beyond adding the sample fixture.

## Notes

- API method/path heading syntax is a SpecLens reading convention; this feature does not claim that Spec Kit mandates it.
- No task generates an API schema or writes a derived card or identifier into an existing source document.
