---
description: "Dependency-ordered tasks for Visual User Story Cards"
---

# Tasks: Visual User Story Cards

**Input**: Design documents from `specs/007-visual-user-stories/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/story-card-ui.md`, `quickstart.md`

**Tests**: Included because the user requested tests earlier in this development thread. Tests must be added first and shown to fail before implementation.

**Organization**: Tasks are grouped by independently verifiable user story.

## Phase 1: Setup

**Purpose**: No dependencies or project initialization are required.

## Phase 2: Foundational

**Purpose**: Extend existing parser and reader components; no blocking infrastructure changes are needed.

## Phase 3: User Story 1 - Read a feature through its stories (Priority: P1) 🎯 MVP

**Goal**: Render each existing Spec Kit user story as a card with its generated convenience ID, authored title, priority, and narrative.

**Independent Test**: Parse and render a sample spec with multiple recognized story headings; verify one card per story in source order, preserving title, narrative, priority, and exact source range.

### Tests for User Story 1

- [x] T001 [P] [US1] Add parser tests for story narrative, generated ID, and inclusive source bounds in `tests/core.test.js`.
- [x] T002 [P] [US1] Add reader tests for story card markup, escaped content, order, and unchanged Markdown when no stories are supplied in `tests/app.test.js`.
- [x] T003 [US1] Run the new focused tests and verify they fail for the missing story fields and card rendering.

### Implementation for User Story 1

- [x] T004 [US1] Add story end-line and narrative metadata while preserving raw description in `packages/core/index.js` and `packages/core/index.d.ts`.
- [x] T005 [US1] Replace parsed story source ranges with accessible visual cards only in the spec reader in `app.js`.

**Checkpoint**: A recognized story renders once as a card and non-story Markdown remains readable.

## Phase 4: User Story 2 - Understand acceptance scenarios and verify their source (Priority: P1)

**Goal**: Structure complete Given/When/Then scenarios inside explicit acceptance sections, expose exact source navigation, and link only explicit resolvable requirements.

**Independent Test**: View a story with one inline and one multiline complete scenario, click/keyboard activate every step and requirement link, and confirm the exact source line opens.

### Tests for User Story 2

- [x] T006 [P] [US2] Add parser tests for explicit acceptance section parsing, inline and multiline Given/When/Then steps, one-based source mapping, and code-fence exclusion in `tests/core.test.js`.
- [x] T007 [P] [US2] Add app tests for scenario layout, native source buttons, explicit requirement links, and exact source actions in `tests/app.test.js`.
- [x] T008 [US2] Run the new focused tests and verify they fail before implementation.

### Implementation for User Story 2

- [x] T009 [US2] Parse complete acceptance scenarios and retain unconsumed source lines as notes in `packages/core/index.js` and `packages/core/index.d.ts`.
- [x] T010 [US2] Render scenario step cards and explicit traceability requirement links with source navigation in `app.js`.
- [x] T011 [US2] Add delegated story source actions that open the referenced feature document and line in `app.js`.

**Checkpoint**: Every displayed scenario is complete and authored; its steps and requirement links open exact source lines.

## Phase 5: User Story 3 - Keep unrecognized story content readable (Priority: P2)

**Goal**: Keep incomplete or unfamiliar acceptance content visible without constructing partial or inferred scenarios.

**Independent Test**: Render stories with absent acceptance sections, incomplete steps, code samples, and custom acceptance notes; verify readable fallback content and zero fabricated scenario steps.

### Tests for User Story 3

- [x] T012 [P] [US3] Add tests for incomplete steps, non-scenario acceptance notes, missing acceptance sections, no stories, and Markdown documents other than `spec.md` in `tests/core.test.js` and `tests/app.test.js`.
- [x] T013 [US3] Run the new fallback tests and verify they fail for missing preservation behavior.

### Implementation for User Story 3

- [x] T014 [US3] Render raw acceptance notes and a clear no-structured-scenarios state while preserving all unmatched content in `app.js`.
- [x] T015 [US3] Restrict card substitution to the active feature `spec.md` and preserve generic rendering for other documents in `app.js`.

**Checkpoint**: Incomplete and custom content remains readable and does not create semantic scenario output.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Make story cards responsive, accessible, and documented.

- [x] T016 [P] Add responsive, dark-theme, and visible keyboard-focus styles for story cards and steps in `styles.css`.
- [x] T017 [P] Document story cards, supported acceptance headings, fallback behavior, and source navigation in `README.md`.
- [x] T018 Run `node --test` and complete `specs/007-visual-user-stories/quickstart.md`; mark this task complete only after all checks pass.

## Dependencies & Execution Order

- T001 and T002 precede T004 and T005; T003 confirms the red state.
- T006 and T007 precede T009 through T011; T008 confirms the red state.
- T012 precedes T014 and T015; T013 confirms the red state.
- T016 and T017 follow stable card markup; T018 is last.
- The user stories are sequential in this implementation because later stories build on the card renderer from US1.

## Parallel Opportunities

- T001 and T002 can be authored in parallel because they touch different test files.
- T006 and T007 can be authored in parallel because they touch different test files.
- T012 can add parser and app cases together before the fallback implementation.
- T016 and T017 touch different files and can proceed independently after markup stabilizes.

## Implementation Strategy

1. Deliver the story-card MVP with source bounds and existing narrative/priority.
2. Add explicit acceptance scenarios, source line actions, and already-defined requirement links.
3. Preserve incomplete and custom acceptance text as readable notes.
4. Polish responsive and keyboard behavior, document it, and verify the full suite and quickstart.

## Notes

- Card labels such as `US-001` are convenience identifiers generated from the source heading sequence.
- Never infer missing acceptance steps, story-to-requirement links, or authored content.
- No task creates or modifies a `spec.md` feature document.