---
description: "Dependency-ordered tasks for Interactive Traceability Graph"
---

# Tasks: Interactive Traceability Graph

**Input**: Design documents from `specs/005-interactive-traceability-graph/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/traceability-graph-ui.md`, `quickstart.md`

**Tests**: Tests are included because the user previously requested tests for SpecLens development. Add each test before its implementation and verify the expected failure.

## Phase 1: Setup

**Purpose**: No new packages or project setup are needed.

## Phase 2: Foundational

**Purpose**: Reuse the current semantic model and explicit traceability link extractor.

## Phase 3: User Story 1 - Explore authored relationships as a graph (Priority: P1) 🎯 MVP

**Goal**: Render a feature-scoped or project-wide graph from existing explicit links only.

**Independent Test**: Build a project with the three direct link types, repeated IDs across features, repeated evidence for one endpoint pair, and an unlinked requirement. Verify node identity and feature scope, one edge per explicit link, no inferred edges, and deterministic layout.

### Tests for User Story 1

- [x] T001 [US1] Add tests for graph node identity, scope filtering, unlinked requirements, per-evidence edges, and deterministic coordinates in `tests/app.test.js`.
- [x] T002 [US1] Add tests for map markup, feature scope control, visible edge identifiers, and explicit-only messaging in `tests/app.test.js`.

### Implementation for User Story 1

- [x] T003 [US1] Implement `getTraceabilityGraph(project, featureSlug)` with deduplicated nodes and stable three-column positions in `app.js`.
- [x] T004 [US1] Render the interactive map, feature scope selector, and map view in `app.js` using only existing traceability links.

**Checkpoint**: Map edges exactly match authored links; every requirement in scope appears, with unlinked requirements isolated.

## Phase 4: User Story 2 - Inspect source from a graph element (Priority: P1)

**Goal**: Open the source location for an endpoint node or relationship evidence using pointer or keyboard.

**Independent Test**: Activate a requirement node and an edge by pointer and keyboard; each opens its correct document and highlighted one-based line.

### Tests for User Story 2

- [x] T005 [US2] Add tests for endpoint and evidence source attributes, accessible graph actions, and source navigation in `tests/app.test.js`.

### Implementation for User Story 2

- [x] T006 [US2] Add keyboard activation and source navigation for graph nodes and SVG edges in `app.js`.

**Checkpoint**: Every graph node and edge can open its own source location.

## Phase 5: User Story 3 - Review unlinked requirements and switch to evidence (Priority: P2)

**Goal**: Keep unlinked requirements clear and provide the current detailed evidence list in the same scope.

**Independent Test**: Select a feature with an unlinked requirement, switch from Map to Evidence and back, and confirm the scope and unlinked state persist; verify the zero-link state.

### Tests for User Story 3

- [x] T007 [US3] Add tests for evidence-view scope persistence, isolated unlinked requirement nodes, and zero-link messaging in `tests/app.test.js`.

### Implementation for User Story 3

- [x] T008 [US3] Add the accessible Map/Evidence view switch and scope the existing evidence list to the selected feature in `app.js`.

**Checkpoint**: The map and evidence list present the same selected scope without inventing relationships.

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Make the graph responsive and update product documentation.

- [x] T009 [P] Add graph column, edge focus, unlinked-node, dark-mode, and narrow-screen scrolling styles in `styles.css`.
- [x] T010 [P] Document Map/Evidence navigation and explicit-only graph behavior in `README.md`.
- [x] T011 Run `node --test` and follow `specs/005-interactive-traceability-graph/quickstart.md`; mark this task complete in `specs/005-interactive-traceability-graph/tasks.md` only after all checks pass.

## Dependencies & Execution Order

- T001 → T002 → T003 → T004 establish and display the graph model.
- T005 → T006 add source navigation after graph actions exist.
- T007 → T008 provide the evidence view and scope persistence.
- T009 may proceed after the graph markup in T004 is stable; T010 may proceed after the visible labels are established; T011 is last.
- All stories depend on the existing explicit link API; no core parser changes are expected.

## Implementation Strategy

1. Complete User Story 1 as the MVP: an accurate graph scoped to one or all features.
2. Complete User Story 2 so every visual element can be verified in the source.
3. Complete User Story 3 to preserve the detailed evidence list and make disconnected requirements clear.
4. Polish, document, and validate the full quickstart.

## Notes

- The graph must not infer relations from wording, position, or paths through multiple edges.
- Each edge retains its original link ID and evidence source.
- Story/task nodes without an explicit relationship are intentionally omitted.
