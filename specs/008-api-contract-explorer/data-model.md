# Data Model: API Contract Explorer

## API Operation

A read-only semantic record derived from one explicitly recognized heading in an `api-contract.md` document.

| Field | Type | Constraints | Meaning |
| --- | --- | --- | --- |
| id | string | Deterministic within the project; includes feature slug, source path, and one-based source line | Stable key for rendering and tests |
| feature | string | Existing feature title | Feature containing the contract |
| featureSlug | string | Existing feature folder slug | Navigation target for source actions |
| method | string | One of GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS, TRACE; normalized to uppercase | Explicit HTTP method authored in the heading |
| path | string | Non-empty path beginning with `/`; preserved as authored | Explicit endpoint path |
| title | string | Empty when the heading has no title | Optional authored heading suffix after the method/path |
| headingLevel | number | Integer from 2 through 6 | Markdown heading level used for operation boundary rules |
| body | string | May be empty; source content excluding the operation heading line | Authored Markdown between this heading and its exclusive boundary |
| bodyStartLine | number | One-based; heading line + 1 | Original line for the first body line |
| endLine | number | One-based inclusive; at least the heading line | Last source line owned by this operation |
| source | SourceReference | Project-relative path and one-based line | Original operation heading location |

## Source Reference

| Field | Type | Constraints | Meaning |
| --- | --- | --- | --- |
| path | string | Project-relative normalized path | Original `api-contract.md` path |
| line | number | One-based positive integer | Source line within the original document |

## Relationships and parsing rules

- An API operation belongs to exactly one existing Spec Kit feature and one `api-contract.md` document.
- Operations are returned in source order. IDs are derived, never written into source.
- A recognized operation heading ends the preceding operation regardless of heading depth.
- A non-operation heading ends the current operation only when its level is equal to or shallower than the operation heading level. Deeper headings remain part of the current operation body.
- Fenced code blocks do not contribute operation headings or heading boundaries.
- Unknown or unclassified source lines remain available through the original Markdown document.
