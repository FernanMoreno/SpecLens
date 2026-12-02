---
description: "Dependency-ordered tasks for Spec Artifact Map"
---

# Tasks: Spec Artifact Map

**Input**: Design documents from `specs/010-artifact-coverage/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/document-map-ui.md`, `quickstart.md`

**Tests**: Included because the user requested tests earlier in this development thread. View tests are written before implementation and run red/green.

**Organization**: Tasks are grouped by independently verifiable user story.

## Phase 1: Setup

**Purpose**: Reuse the current feature document model, overview, and reader navigation.

- [x] T001 Confirm supported document labels, feature model fields, Overview layout, and document-tab navigation in `sample-data.js`, `packages/core/index.js`, `app.js`, and `tests/app.test.js`.

## Phase 2: Foundational

**Purpose**: No new parser model, persistence, or project setup is required.

## Phase 3: User Story 1 - See the documents in every feature (Priority: P1) 🎯 MVP

**Goal**: Show the six supported document types for every recognized feature, with presence derived from the loaded project model.

**Independent Test**: Render a project with varied document sets and an empty project; verify each feature and each supported type has one presence state.

### Tests for User Story 1

- [x] T002 [P] [US1] Add `renderDocumentMap` tests for supported document types, present/absent states, neutral absence labels, and the empty state in `tests/app.test.js`.
- [x] T003 [US1] Run the focused document-map tests and confirm they fail before implementation.

### Implementation for User Story 1

- [x] T004 [US1] Implement the exported `renderDocumentMap` component in `app.js` from the `FeatureDocumentStatus.documentType`, `FeatureDocumentStatus.featureSlug`, and `FeatureDocumentStatus.present` constraints in `specs/010-artifact-coverage/data-model.md`, then place it below the feature cards on Overview.

**Checkpoint**: Every feature shows its document set without assigning an error or completion score.

## Phase 4: User Story 2 - Open a document from the map (Priority: P1)

**Goal**: Make each present document a keyboard-accessible link to its existing feature reader.

**Independent Test**: Activate present map controls and confirm their `data-feature` and `data-doc` values identify the same source feature and document; confirm absent items have no action.

### Tests for User Story 2

- [x] T005 [P] [US2] Assert present document controls carry the feature slug and document type while absent types expose no navigation attributes in `tests/app.test.js`.

### Implementation for User Story 2

- [x] T006 [US2] Reuse the existing feature/document click delegation for present map buttons and keep absent labels non-interactive in `app.js`.

**Checkpoint**: Present document controls open the existing reader without a new route or copied content.

## Phase 5: User Story 3 - Understand absence without a false quality judgment (Priority: P2)

**Goal**: Explain that optional companion documents may not be present and keep the overview usable on narrow and dark screens.

**Independent Test**: Review the map in dark mode and at 320 pixels, then open a mapped document; absent entries remain neutral, controls remain readable, and neither page has horizontal overflow.

### Implementation for User Story 3

- [x] T007 [US3] Add document-map card, present/absent, dark-theme, focus, and mobile styles in `styles.css`.
- [x] T008 [US3] Document the supported document list and neutral absence labels in `README.md` and complete `specs/010-artifact-coverage/quickstart.md`.

**Checkpoint**: The map shows what is detected without claiming that optional documents are required.

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T009 Run `node --test`, complete the browser walkthrough in `quickstart.md`, mark `spec.md` Implemented, and confirm the requirements checklist and all feature tasks are complete.

## Dependencies & Execution Order

- T001 confirms that this feature can reuse the existing model and reader.
- T002 and T003 precede T004; tests must demonstrate the missing map before implementation.
- T005 precedes T006; the existing delegated handler is reused after its control contract is tested.
- T007 and T008 follow stable markup.
- T009 is the final verification and status checkpoint.
- User story order: US1 -> US2 -> US3.

## Parallel Opportunities

- T002 and the quickstart draft can be prepared independently before implementation; code changes remain sequential because tests and renderer share the same app surface.

## Implementation Strategy

1. Add the source-derived document inventory to the overview.
2. Link present types to the current reader and leave absent types neutral.
3. Validate the map across desktop and dark mode; at 320 pixels verify both Overview and its opened reader have no page-level horizontal overflow.

## Notes

- A present document uses the existing `data-feature` and `data-doc` reader behavior.
- Absence is descriptive only; no document content, error state, or readiness score is inferred.
