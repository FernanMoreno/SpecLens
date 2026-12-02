---
description: "Dependency-ordered tasks for Interactive Data Model Explorer"
---

# Tasks: Interactive Data Model Explorer

**Input**: Design documents from `specs/006-interactive-data-model-explorer/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/data-model-ui.md`, `quickstart.md`

**Tests**: Tests are included because the user previously requested tests for SpecLens development. Add each test before its implementation and verify the expected failure.

## Phase 1: Setup

**Purpose**: No packages or project setup are needed.

## Phase 2: Foundational

**Purpose**: Extend the existing shared core model parser; no additional infrastructure is required.

## Phase 3: User Story 1 - Explore a documented data model (Priority: P1) 🎯 MVP

**Goal**: Show explicit ER entities, attributes, and relations from a selected feature or all loaded features.

**Independent Test**: Parse a project with an ER diagram and verify deterministic feature-local models contain every authored entity, attribute, and direct relation with exact source lines.

### Tests for User Story 1

- [x] T001 [US1] Add core parser tests for Mermaid ER fences, entity fields, direct relationships, cardinalities, source lines, ordering, and feature-local identity in `tests/core.test.js`.
- [x] T002 [US1] Add Architecture view tests for model scope, entities, attributes, relationships, and deterministic layout in `tests/app.test.js`.

### Implementation for User Story 1

- [x] T003 [US1] Implement `extractDataModelDiagrams(project)` and exported model types in `packages/core/index.js` and `packages/core/index.d.ts`.
- [x] T004 [US1] Replace the illustrative Architecture canvas with feature-scoped / all-features model rendering in `app.js`.
- [x] T005 [US1] Add an explicit Mermaid `erDiagram` to the Authentication data model example in `sample-data.js`.

**Checkpoint**: Every supported diagram entity, field, and relationship is visible and belongs to the correct feature.

## Phase 4: User Story 2 - Verify model details in the source (Priority: P1)

**Goal**: Let reviewers open the exact declaration line for every visual entity or relation by pointer or keyboard.

**Independent Test**: Activate an entity and relationship action and verify the source reader opens `data-model.md` at each authored one-based line.

### Tests for User Story 2

- [x] T006 [US2] Add tests for source attributes, accessible entity and relationship actions, and opening their exact source lines in `tests/app.test.js`.

### Implementation for User Story 2

- [x] T007 [US2] Add focusable source-backed entity and relationship actions using `openSourceLocation()` in `app.js`.

**Checkpoint**: Every model element can be inspected in its original source with pointer or keyboard.

## Phase 5: User Story 3 - Understand missing or unsupported models (Priority: P2)

**Goal**: Make missing and unsupported model input explicit while preserving access to source documents.

**Independent Test**: Compare a feature with no model, a model with no ER diagram, and an ER diagram with an unsupported line; verify clear differentiated messages and no partial graph for unsupported content.

### Tests for User Story 3

- [x] T008 [US3] Add core and app tests for unsupported ER syntax, no partial parsing, missing diagrams, and source-document actions in `tests/core.test.js` and `tests/app.test.js`.

### Implementation for User Story 3

- [x] T009 [US3] Render distinct empty and unsupported model states with source-reader actions in `app.js`.

**Checkpoint**: The user can distinguish an absent model from a model whose diagram syntax is unsupported.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Make model diagrams readable across themes and viewport sizes, and document the supported subset.

- [x] T010 [P] Add model canvas, entity card, relationship, focus, dark-theme, and narrow-screen styles in `styles.css`.
- [x] T011 [P] Document supported Mermaid ER input and Architecture model navigation in `README.md`.
- [x] T012 Run `node --test` and follow `specs/006-interactive-data-model-explorer/quickstart.md`; mark this task complete only after all checks pass.

## Dependencies & Execution Order

- T001 → T003 implement the shared model parser and source mapping.
- T002 follows T003's model contract and precedes Architecture rendering in T004.
- T005 adds the sample model after parser and view support exist.
- T006 → T007 add source actions after model elements render.
- T008 → T009 cover incomplete inputs and source-preserving fallbacks.
- T010 and T011 may proceed after the visible markup and scope are stable; T012 is last.

## Implementation Strategy

1. Complete User Story 1 as the MVP: render documented models from the core model without inference.
2. Complete User Story 2 so every model element can be verified in the source.
3. Complete User Story 3 so unsupported and absent input is obvious and non-destructive.
4. Polish, document, and validate the full quickstart.

## Notes

- Only a supported Mermaid `erDiagram` in `data-model.md` is visualized in this increment.
- Any unsupported non-empty line inside an ER diagram disables the diagram's model output; never display a partial graph.
- Model entity and relationship buttons are the accessible source actions; SVG connectors are decorative.
- No models are inferred from plan prose, Markdown tables, or data-model paragraphs.
