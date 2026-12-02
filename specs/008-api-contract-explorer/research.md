# Research: API Contract Explorer

## Decision 1: Recognize explicit method/path headings

**Decision**: The first reader format is an ATX Markdown heading from level 2 through 6 whose text begins with one of `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`, or `TRACE`, followed by a whitespace-separated `/path`. An optional title may follow a Markdown dash separator. Recognition is case-insensitive for the method and excludes fenced code blocks.

**Rationale**: The project already recognizes `api-contract.md` as a document type, but there is no shared API contract grammar or fixture in the repository. Explicit headings give the viewer a deterministic, authored signal without implying that Spec Kit mandates a specific OpenAPI-like format.

**Alternatives considered**:
- Infer endpoints from prose or fenced request examples: rejected because the result would not be an explicit authored operation boundary.
- Parse a fixed OpenAPI YAML/JSON schema: rejected because existing documents are Markdown and the user wants a visual layer over Spec Kit artifacts already in the project.
- Make every heading a card: rejected because custom section headings do not necessarily describe operations.

## Decision 2: Preserve full Markdown bodies and non-operation content

**Decision**: An operation body includes its heading's authored Markdown until the next recognized operation heading or a non-operation Markdown heading at the same or shallower heading level. Deeper nested headings stay in the current body. Text outside recognized operation ranges continues through the generic Markdown renderer.

**Rationale**: This preserves the content structure and makes operation boundaries easy to understand while allowing common nested sections such as Parameters, Request, and Responses to remain in a card.

**Alternatives considered**:
- Extract only known Request/Response headings: rejected because contract section labels vary and unknown details must remain readable.
- Consume the entire document after the first operation: rejected because preamble, appendices, and custom sections must remain visible.

## Decision 3: Keep source mapping line-based and local

**Decision**: Each operation includes its project-relative document path, one-based heading line, inclusive end line, and body start line. The UI renders the retained Markdown with the existing safe Markdown renderer and its line offset support.

**Rationale**: This matches the reader's existing source-navigation behavior and keeps the contract as the only source of truth.

**Alternatives considered**:
- Store a normalized or separately editable contract copy: rejected by the constitution's source-preservation principle.
- Add a third-party OpenAPI dependency: rejected because no schema parser is needed for an explicit Markdown heading view.
