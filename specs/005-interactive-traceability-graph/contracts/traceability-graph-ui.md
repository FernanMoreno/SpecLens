# UI Contract: Interactive Traceability Graph

## Scope selector

- **Control**: `select` labeled `Feature scope`.
- **Values**: `*` for all features and each loaded feature slug.
- **Behavior**: Re-render both map and evidence list for the selected scope. Changing the view does not change scope.

## View switch

- **Controls**: `Map` and `Evidence` buttons with selected state conveyed accessibly.
- **Map behavior**: Show story, task, and requirement columns; draw only explicit edges from the selected scope; include unlinked requirements as isolated nodes.
- **Evidence behavior**: Show the existing relationship cards and unlinked requirement list scoped to the same selection.

## Graph nodes

- Node label identifies its type and authored/generated ID when available, feature name in all-features scope, and short title/description.
- Activating a node opens its endpoint source path and one-based line in the existing source reader.
- Nodes are native keyboard-focusable buttons.

## Graph edges

- Every edge represents one `TraceabilityLink`; parallel edges with different evidence locations remain separate.
- The visible edge presents the referenced identifier and relationship kind in its accessible name.
- Activating or keyboard-activating an edge opens its evidence source path and one-based line.

## Responsive and empty states

- The map can scroll horizontally when columns do not fit; node labels and source actions are not clipped.
- A feature with unlinked requirements shows those nodes without edges and states that no explicit relationships were authored.
- A project with no features or requirements shows a concise no-data message.
