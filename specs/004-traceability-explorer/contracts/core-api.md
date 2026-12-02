# Core API Contract: Traceability Explorer

## `extractTraceabilityLinks(project)`

Exported from `packages/core/index.js`.

### Input

The parsed `SpecProject` returned by `parseSpecKitProject({ name, files })`. The function reads feature requirements, user stories, tasks, and raw `spec.md` and `tasks.md` content.

### Output

An ordered array of `TraceabilityLink` values. Each link contains:

- Stable `id`, `relation: "references"`, `explicit: true`, and the authored `identifier` token.
- `feature` and `featureSlug`.
- `from` and `to` nodes, each with a type, label, feature-local identity, and source reference.
- `source`, the one-based location where the identifier mention appears.

### Supported direct links

- A requirement ID in a parsed user story section links that story to one uniquely defined requirement in the same feature.
- A requirement ID in a parsed task checklist item links that task to one uniquely defined requirement in the same feature.
- A generated story ID in a parsed task checklist item links that story to the task in the same feature.

### Behavior

- Requirement matching is case-insensitive with `-` and `_` treated as equivalent.
- Story sequence matching ignores case, separator choice, and leading zero padding.
- Fenced backtick and tilde code blocks are excluded.
- Duplicate or unresolved requirement IDs and missing or cross-feature story IDs produce no link.
- The function is synchronous, local, deterministic, and does not mutate the input.
