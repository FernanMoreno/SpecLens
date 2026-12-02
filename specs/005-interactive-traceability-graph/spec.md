# Interactive Traceability Graph

**Feature Branch**: `[005-interactive-traceability-graph]`

**Created**: 2026-12-01

**Status**: Implemented

**Input**: Product direction from the original SpecLens proposal: Visual Intelligence should include interactive relationship graphs. Continue the existing explicit-only traceability model and make those relationships explorable as a graph.

## User Scenarios & Testing

### User Story 1 - Explore authored relationships as a graph (Priority: P1)

As a developer or analyst, I want to see a feature's requirements, user stories, and tasks as connected nodes so that I can understand the links already written in its specification.

**Why this priority**: A visual map makes declared relationships easier to scan than a list and advances the proposal's Visual Intelligence phase.

**Independent Test**: Load one feature with all three supported link types and confirm every explicit relationship appears between the matching nodes while no additional edge appears.

**Acceptance Scenarios**:

1. **Given** a feature has explicit story-to-requirement, task-to-requirement, and task-to-story references, **When** I open its map, **Then** each source link is shown between its two matching node types.
2. **Given** two features reuse the same local IDs, **When** I view one feature, **Then** its map contains only nodes and links from that feature.
3. **Given** I select all features, **When** the map renders, **Then** repeated IDs remain distinguishable by their owning feature.
4. **Given** a phrase resembles a requirement but contains no recognized ID, **When** I view the map, **Then** no relationship is drawn for that phrase.

---

### User Story 2 - Inspect source from a graph element (Priority: P1)

As a reviewer, I want to open a node or relationship at its source line so that I can verify what the graph represents.

**Why this priority**: A relationship map is trustworthy only when its endpoints and evidence can be checked in the source documents.

**Independent Test**: Open the source of a graph node and an edge and confirm the reader opens the correct document and highlights the respective endpoint or evidence line.

**Acceptance Scenarios**:

1. **Given** I activate a requirement, story, or task node, **When** the source reader opens, **Then** it shows the owning document and the node's one-based source line.
2. **Given** I activate a relationship edge, **When** the source reader opens, **Then** it shows the document and line containing the explicit reference.
3. **Given** I use the graph with a keyboard, **When** I focus and activate a node or edge, **Then** the same source action is available without a pointer.

---

### User Story 3 - Review unlinked requirements and switch to evidence (Priority: P2)

As a product owner, I want requirements without direct story or task references to remain visible as unconnected nodes and to retain the evidence list so that I can inspect coverage without confusing absence with a relationship.

**Why this priority**: Unconnected requirements are useful review signals, while the evidence list provides a detailed alternative to the graph.

**Independent Test**: Load a feature with one linked and one unlinked requirement, confirm the latter appears isolated, and switch between the graph and evidence list.

**Acceptance Scenarios**:

1. **Given** a feature contains a requirement without any direct link, **When** I view its graph, **Then** the requirement appears as an unconnected node with a clear unlinked state.
2. **Given** a feature contains no explicit links, **When** I open its graph, **Then** the page explains that no relationships were authored and does not display invented edges.
3. **Given** I choose the evidence view, **When** it opens, **Then** the existing relationship cards and source actions remain available for the selected feature scope.

## Edge Cases

- Multiple links share the same source and target nodes but have different evidence lines.
- A project has no features, no requirements, no stories, or no tasks.
- Multiple features reuse the same requirement or generated story ID.
- A feature has unlinked requirements but no relationship edges.
- The graph has more nodes than fit in the viewport, including on a narrow screen.
- A source location is absent from the currently loaded feature documents.

## Requirements

### Functional Requirements

- **FR-001**: The graph MUST display only relationships returned by the existing explicit traceability model.
- **FR-002**: The graph MUST identify requirement, user story, and task nodes and show each authored edge between its exact endpoints.
- **FR-003**: The graph MUST keep node identity feature-local and MUST distinguish reused identifiers when viewing multiple features.
- **FR-004**: The user MUST be able to view one feature at a time or all features together.
- **FR-005**: Every graph node MUST open its endpoint document at the endpoint's one-based source line.
- **FR-006**: Every graph edge MUST open the evidence document at the line containing its explicit reference.
- **FR-007**: Requirements with no direct story or task link MUST appear as visibly unconnected nodes; the graph MUST NOT invent edges for them.
- **FR-008**: Users MUST be able to switch between the graph and the existing evidence list without losing the selected feature scope.
- **FR-009**: Graph elements and source actions MUST remain operable and understandable with keyboard navigation and narrow viewports.
- **FR-010**: The graph MUST be local, read-only, deterministic for a given project model, and preserve the source documents.

### Key Entities

- **Graph node**: A feature-local requirement, user story, or task endpoint with display text and its source location.
- **Graph edge**: One explicit traceability link, including the authored reference's evidence location.
- **Graph scope**: One selected feature or all loaded features.
- **Unlinked requirement node**: A requirement with no direct authored relationship, displayed without an edge.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 100% of explicit links in the selected scope appear as graph edges, with no additional edges.
- **SC-002**: Every displayed graph edge can open its exact evidence line, and every node can open its exact endpoint line.
- **SC-003**: Reused local identifiers are distinguishable by feature in all-features scope.
- **SC-004**: All requirements without direct links remain discoverable as unconnected nodes, including when a feature has zero links.
- **SC-005**: Users can reach and activate every visible node and edge using keyboard navigation.
- **SC-006**: The graph remains usable at a 320-pixel viewport width without hiding source actions or node labels.

## Assumptions

- The existing `extractTraceabilityLinks` output is the source of all edges; no parsing or inference rules are added in this increment.
- The graph includes linked stories and tasks plus every requirement in scope. Stories and tasks with no explicit relationship are omitted from this graph to keep it focused on traceability.
- Each duplicate reference remains a distinct edge when its evidence line differs; activating that edge opens its own evidence line.
- The existing evidence list remains available as a second view.
- A feature with no relationships can still show its requirements as isolated nodes.
