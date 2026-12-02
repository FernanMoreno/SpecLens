# Data Model: Interactive Traceability Graph

## Graph Scope

| Field | Type | Constraints |
|---|---|---|
| `featureSlug` | string or `"*"` | A loaded feature slug or all loaded features |
| `view` | `"map"` or `"evidence"` | Presentation state only; it does not change graph data |

## Graph Node

| Field | Type | Constraints |
|---|---|---|
| `key` | string | Stable within a project; combines type, feature slug, source path, and line |
| `type` | `"userStory"`, `"task"`, or `"requirement"` | Existing semantic endpoint type |
| `id` | string or absent | Requirement ID or generated story ID; absent for tasks |
| `label` | string | Existing endpoint title or description |
| `feature` | string | Owning feature name, shown when viewing all features |
| `featureSlug` | string | Owning feature folder slug |
| `source` | SourceReference | Existing relative endpoint path and one-based line |
| `unlinked` | boolean | True only for a requirement with no direct edge in scope |
| `x`, `y` | number | Deterministic layout coordinates in the graph canvas |

## Graph Edge

| Field | Type | Constraints |
|---|---|---|
| `key` | string | Existing traceability link ID |
| `from` | GraphNode | Exact source endpoint from the authored relationship |
| `to` | GraphNode | Exact target endpoint from the authored relationship |
| `identifier` | string | Explicit identifier that established the relationship |
| `source` | SourceReference | Evidence path and one-based line; opening the edge opens this location |
| `featureSlug` | string | Same feature as both endpoints |

## Invariants

- Every edge corresponds to exactly one existing explicit `TraceabilityLink`.
- No edge is inferred from node order, text, layout, or a two-edge path.
- Node keys include feature identity and source location, so repeated IDs remain distinct.
- Each duplicate endpoint pair remains represented once per distinct link/evidence source.
- Requirements without an edge in scope appear as isolated nodes; stories and tasks without edges are omitted.
- Layout is deterministic for the same model and feature scope.
