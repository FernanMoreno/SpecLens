# Data Model: Traceability Explorer

## TraceabilityNode

An endpoint participating in an explicit relationship.

| Field | Type | Constraints |
|---|---|---|
| `type` | `"requirement" \| "userStory" \| "task"` | Required |
| `id` | string | Authored requirement ID or generated story key; absent for tasks without authored IDs |
| `idOrigin` | `"authored" \| "generated"` | Present when `id` is present |
| `label` | string | Requirement description, story title, or task description |
| `feature` | string | Owning feature name |
| `featureSlug` | string | Owning feature folder slug |
| `source` | SourceReference | Repository-relative endpoint path and one-based line |

## TraceabilityLink

One direct, authored relationship between two endpoints.

| Field | Type | Constraints |
|---|---|---|
| `id` | string | Stable key derived from feature, endpoints, and evidence location |
| `relation` | `"references"` | Required; does not claim implementation completion |
| `explicit` | `true` | Every returned relationship is directly supported by an identifier token |
| `identifier` | string | Authored ID token that created the relationship |
| `feature` | string | Owning feature name |
| `featureSlug` | string | Owning feature folder slug |
| `from` | TraceabilityNode | Story or task source endpoint |
| `to` | TraceabilityNode | Requirement or story target endpoint |
| `source` | SourceReference | Repository-relative path and one-based line containing the mention |

## Matching rules

- Requirements use the existing `FR`, `NFR`, and `REQ` definition syntax. Comparison is case-insensitive; hyphen and underscore are equivalent.
- A requirement mention resolves only if exactly one definition has that normalized ID in the same feature.
- Story mentions use the generated `US-###` sequence key, ignoring case, hyphen/underscore choice, and leading zero padding.
- Story-to-requirement mentions are searched only in that story's `spec.md` section.
- Task-to-requirement and story-to-task mentions are searched only in each task checklist item's `tasks.md` line.
- Backtick and tilde fenced blocks are excluded.
- Similar wording, document order, completion state, and transitive paths do not create links.

## TraceabilityLink invariants

- Both endpoints and the evidence source belong to the same feature.
- Every endpoint source and evidence source is repository-relative and one-based.
- Identical project models produce identical ordered links.
- Extraction does not mutate the input model or source documents.
