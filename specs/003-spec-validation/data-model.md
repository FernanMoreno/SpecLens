# Data Model: Spec Validation

## ValidationIssue

Represents one deterministic validator finding.

| Field | Type | Constraints |
|---|---|---|
| `code` | string | `DUPLICATE_REQUIREMENT_ID` or `UNRESOLVED_REQUIREMENT_REFERENCE` |
| `severity` | `"error"` | Required |
| `identifier` | string | Authored identifier spelling from the source |
| `feature` | string | Feature display name |
| `featureSlug` | string | Stable feature folder slug used for navigation |
| `source` | SourceReference | Primary repository-relative source location |
| `sources` | SourceReference[] | All locations for a duplicate; one source for an unresolved reference |
| `message` | string | Human-readable explanation |

## SourceReference

The existing core source-reference value: `path` is relative to the project root and `line` is one-based. Validation issues contain source paths only for recognized feature documents.

## RequirementDefinition

An occurrence matching the existing SpecLens requirement-definition convention in a feature's `spec.md`, excluding fenced code blocks. It retains the identifier exactly as authored and its source reference. Definitions are grouped by normalized ID within one feature.

## RequirementReference

A requirement-like `FR`, `NFR`, or `REQ` token in a recognized feature document outside a fenced code block. It resolves against definitions in the same feature after lowercasing and treating hyphen and underscore as equivalent separators.

## Invariants

- Validation is deterministic for the same model and does not mutate it.
- Different features have independent definition registries.
- One repeated normalized identifier produces one issue containing all its definition locations.
- Each unresolved token occurrence produces one issue at its exact file and line.
- Tokens in fenced code blocks are ignored by both definition and reference scans.
