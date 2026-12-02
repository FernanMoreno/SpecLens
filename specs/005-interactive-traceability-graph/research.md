# Research: Interactive Traceability Graph

## Decision: Reuse authored links as the graph's complete edge set

**Decision**: The map consumes the existing `extractTraceabilityLinks(project)` output and does not add its own relationship rules.

**Rationale**: This preserves the agreed boundary between authored facts and unknown relationships and keeps list and graph views consistent.

**Alternatives considered**: Re-parsing IDs in the UI would duplicate core semantics; adding proximity or similarity edges would overstate what the specs say.

## Decision: Use a three-column, source-backed map

**Decision**: Show linked stories, linked tasks, and requirements in separate labeled columns, with each link's actual endpoints connected directly.

**Rationale**: The direct edge types already form a compact visual model. Fixed columns make the graph predictable without a physics simulation and maintain visible reading order.

**Alternatives considered**: Force-directed placement could move nodes between renders and obscure the authored scope. A full workflow diagram would suggest order or dependency not encoded by the links.

## Decision: Preserve every evidence edge and endpoint action

**Decision**: Do not merge parallel links. Each edge remains independently focusable and opens its own evidence line; each node opens its endpoint location.

**Rationale**: Distinct mentions may document different evidence even when their endpoint nodes match.

**Alternatives considered**: Collapsing parallel edges would hide source occurrences or need a separate selection panel.

## Decision: Keep the evidence list as an alternate view

**Decision**: Add a Map / Evidence switch and retain the current detailed relationship list.

**Rationale**: The graph supports spatial scanning; the existing list is useful for reading long labels and reviewing file-line evidence.

**Alternatives considered**: Replacing the list would remove a useful source-oriented view; showing both in one long page would duplicate information and increase scrolling.

## Decision: Use browser-native SVG and buttons

**Decision**: Draw connecting paths in SVG and render source-backed nodes as HTML buttons, with focusable SVG edge actions.

**Rationale**: The current app has no framework or runtime dependencies, and browser-native elements support the project's local-first footprint.

**Alternatives considered**: Adding a graph library would increase the dependency surface for a small, static layered layout.
