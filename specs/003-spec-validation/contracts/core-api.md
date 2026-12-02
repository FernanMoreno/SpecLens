# Core API Contract: Spec Validation

## `validateSpecKitProject(project)`

Exported from `packages/core/index.js`.

### Input

The parsed `SpecProject` returned by `parseSpecKitProject({ name, files })`. The validator reads `features`, feature `slug` and `name`, and raw recognized `documents` records.

### Output

An array of `ValidationIssue` values. Each value contains:

- `code`: `DUPLICATE_REQUIREMENT_ID` or `UNRESOLVED_REQUIREMENT_REFERENCE`.
- `severity`: `error`.
- `identifier`, `feature`, `featureSlug`, `source`, `sources`, and `message`.
- `source.path` and every `sources[].path` are repository-relative; line numbers start at 1.

Duplicate issues have one result per normalized duplicated ID and include all definition locations. Unresolved-reference issues have one result per unmatched token occurrence. Result order is stable.

### Behavior

- Definitions are recognized in `spec.md`; references are scanned in `spec`, `plan`, `tasks`, `research`, `data-model`, and `api-contract` documents.
- Identifiers resolve only within their feature. Matching is case-insensitive; `_` and `-` are equivalent.
- Backtick and tilde fenced code blocks are excluded.
- The function is synchronous, local, and does not mutate its input.
