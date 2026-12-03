# Tasks: Spec Kit Coverage Explorer

**Input**: Design documents from `/specs/013-spec-kit-coverage/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: The user requested tests; tasks include regression coverage before implementation.

## Phase 1: Foundational Model and Safe Discovery

**Purpose**: Extend the shared project boundary before rendering new views.

- [x] T001 [P] Add tests for recognized path allowlisting, nested CLI discovery, unsupported extensions, symlink exclusion, and browser selection of supported non-Markdown files in `tests/cli.test.js` and `tests/app.test.js`.
- [x] T002 [P] Add `checklist`, `contract`, and `quickstart` document types plus `Document.type`, `Document.path`, `Document.content`, and `Document.lastModified` from `data-model.md` to `packages/core/index.d.ts`.
- [x] T003 Add accepted checklist, contract, quickstart, and workflow path cases to snapshot validation in `project-data.js`; retain traversal and extension rejection.
- [x] T004 Add recursive, symlink-safe collection for checklist/contract/workflow files and `quickstart.md` in `cli.js`; update CLI help text.
- [x] T005 Apply the shared path allowlist to all browser-selected files so supported contracts and workflow YAML load while unrelated non-Markdown files are ignored in `app.js`.

## Phase 2: User Story 1 - Review Checklists and Gates (Priority: P1)

**Goal**: Show built-in and custom checklists, source-linked items, and truthful aggregate gate state.

**Independent Test**: Parse checklists with checked, unchecked, empty, fenced-example, and nested items; render their semantics and source navigation.

### Tests for User Story 1

- [x] T006 [P] [US1] Add parser tests for checklist item state, headings, fenced blocks, built-in/custom classification, and empty/open/passed gate outcomes in `tests/core.test.js`.
- [x] T007 [P] [US1] Add Checklist page rendering and source-location tests in `tests/app.test.js`.

### Implementation for User Story 1

- [x] T008 [US1] Parse `Checklist.feature`, `Checklist.featureSlug`, `Checklist.kind`, `Checklist.path`, `Checklist.title`, `Checklist.total`, `Checklist.checked`, `Checklist.unchecked`, `Checklist.gate`, `Checklist.items`, and `ChecklistItem.text`, `ChecklistItem.checked`, `ChecklistItem.section`, `ChecklistItem.source` from `data-model.md` in `packages/core/index.js`.
- [x] T009 [US1] Add Checklists navigation, filters, item list, gate explanation, and source-reader routing in `app.js` and `styles.css`.

**Parallel Example**: T006 in `tests/core.test.js` and T007 in `tests/app.test.js` can be implemented together; T008 and T009 follow after both tests.

## Phase 3: User Story 2 - Browse User Stories (Priority: P2)

**Goal**: Give existing story and acceptance-scenario data a direct workspace view.

**Independent Test**: Load multiple features with stories and Given/When/Then scenarios; verify filtering and exact source navigation.

### Tests for User Story 2

- [x] T010 [P] [US2] Add User Stories page tests for feature filtering, authored priority, acceptance scenarios, source links, and empty state in `tests/app.test.js`.

### Implementation for User Story 2

- [x] T011 [US2] Add User Stories navigation and feature filter; display `UserStoryExplorerEntry.featureSlug`, `UserStoryExplorerEntry.title`, `UserStoryExplorerEntry.priority`, `UserStoryExplorerEntry.narrative`, `UserStoryExplorerEntry.acceptanceScenarios`, and `UserStoryExplorerEntry.source` from `data-model.md` using the existing `UserStory` parser in `app.js` and `styles.css`.

**Parallel Example**: This slice has one new test and one UI implementation in the same app surface, so there is no safe parallel pair; complete T010 before T011.

## Phase 4: User Story 3 - Explore Quickstarts and Contracts (Priority: P3)

**Goal**: Make quickstarts and nested contract files independently discoverable and readable.

**Independent Test**: Collect a feature with Markdown quickstart and nested YAML/JSON/Proto contracts; load each file at its source path.

### Tests for User Story 3

- [x] T012 [P] [US3] Test Contracts page listing for quickstart, legacy API contract, nested Markdown/YAML/JSON/Proto files, and source entry actions in `tests/app.test.js`.
- [x] T013 [P] [US3] Test core separation between nested `ContractArtifact` entries and `api-contract.md` operations in `tests/core.test.js`.

### Implementation for User Story 3

- [x] T014 [US3] Recognize quickstart and nested contract documents, populate `ContractArtifact.feature`, `ContractArtifact.featureSlug`, `ContractArtifact.path`, `ContractArtifact.format`, `ContractArtifact.content`, and `ContractArtifact.source` from `data-model.md`, and avoid merging duplicate document types in `packages/core/index.js`.
- [x] T015 [US3] Add Contracts page and source-aware plain-text rendering for non-Markdown formats in `app.js` and `styles.css`.
- [x] T016 [US3] Preserve existing `api-contract.md` operation parsing and document tab behavior in `app.js` and `packages/core/index.js`.

**Parallel Example**: T012 in `tests/app.test.js` and T013 in `tests/core.test.js` can run together; finish both before T014-T016.

## Phase 5: User Story 4 - Understand Workflow Evidence (Priority: P4)

**Goal**: Show the Spec Kit lifecycle, configured local gates, and source-backed or unrecorded evidence.

**Independent Test**: Render an artifact-complete project with an open checklist and configured review gates, but no persisted command result; verify the UI does not claim commands ran.

### Tests for User Story 4

- [x] T017 [P] [US4] Test ordered lifecycle stage derivation, artifact citations, checklist gate state, and unrecorded ephemeral outcomes in `tests/core.test.js`.
- [x] T018 [P] [US4] Test configured workflow gate parsing and Workflow page evidence language in `tests/app.test.js`.

### Implementation for User Story 4

- [x] T019 [US4] Parse `ConfiguredWorkflowStep.id`, `ConfiguredWorkflowStep.kind`, `ConfiguredWorkflowStep.command`, `ConfiguredWorkflowStep.verdictInput`, `ConfiguredWorkflowStep.message`, `ConfiguredWorkflowStep.source`, and `ConfiguredWorkflowStep.outcome` from `data-model.md` in `packages/core/index.js`.
- [x] T020 [US4] Derive `WorkflowStage.id`, `WorkflowStage.label`, `WorkflowStage.kind`, `WorkflowStage.state`, `WorkflowStage.detail`, and `WorkflowStage.sources` from `data-model.md` in `packages/core/index.js`.
- [x] T021 [US4] Add Workflow view showing configured gates, evidence citations, and unrecorded command outcomes in `app.js` and `styles.css`.

**Parallel Example**: T017 in `tests/core.test.js` and T018 in `tests/app.test.js` can be implemented together; T019-T021 follow after their contracts are clear.

## Phase 6: Polish and Regression Validation

**Purpose**: Ensure the added artifacts fit the existing CLI and portal behavior.

- [x] T022 [P] Update `README.md` with user-story, checklist, contract, workflow views, supported paths/formats, and evidence semantics.
- [x] T023 Run `node --test` (the package runner used by `npm test`) and repair regressions; ensure static portal build includes the updated app assets.
- [x] T024 Review all source path references and empty states against `specs/013-spec-kit-coverage/quickstart.md`.

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational**: T001-T005 establish safe file paths and model types; T001 tests precede the collector and picker changes.
- **US1**: T006-T007 before T008-T009.
- **US2**: T010 before T011; it reuses the existing story parser.
- **US3**: T012-T013 before T014-T016; T004/T005 are prerequisites.
- **US4**: T017-T018 before T019-T021; T020 composes US1 checklist and task data.
- **Polish**: T022-T024 after the four stories.

### User Story Dependencies

- **US1 (P1)** can be implemented after the foundational phase.
- **US2 (P2)** can be implemented after the foundational phase and independently of US1.
- **US3 (P3)** can be implemented after the foundational phase and independently of US1/US2.
- **US4 (P4)** uses checklist data from US1 and discovery from the foundational phase.

### Parallel Opportunities

- T001 and T002 may be prepared independently; collector and core changes are separate areas after the path model is agreed.
- Story tests may be written in parallel when they touch separate test files.
- UI and parser work may proceed independently after the model contracts are settled.

## Implementation Strategy

Deliver checklist coverage first, then the user-story workspace view, artifact discovery and reading, and finally the workflow view that composes those sources. Finish with full regression tests and a CLI/static build smoke check.
