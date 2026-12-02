# Data Model: Interactive Data Model Explorer

## Source diagram

### DataModelDiagram

- `id`: stable diagram identifier derived from feature slug, source path, and block opening line.
- `title`: optional nearby heading; otherwise a generated display label such as `Data model 1`.
- `feature`: owning feature title.
- `featureSlug`: owning feature directory.
- `source`: project-relative path and one-based `erDiagram` directive line.
- `supported`: whether all non-empty diagram lines fit the supported grammar.
- `unsupportedLines`: one-based source lines that prevented full interpretation.
- `entities`: ordered unique entities appearing in declarations or relationships.
- `relationships`: ordered direct relationship declarations.

### ModelEntity

- `name`: authored ER entity name.
- `featureSlug`: owning feature directory, preventing cross-feature merging.
- `source`: entity block line, or first relationship occurrence if no block exists.
- `attributes`: ordered declared attributes.

### ModelAttribute

- `type`: authored scalar type token (including a simple numeric size when present).
- `name`: authored attribute name.
- `key`: optional `PK`, `FK`, or `UK` marker.
- `description`: optional quoted Mermaid description.
- `source`: one-based attribute line.

### ModelRelationship

- `fromEntity`: authored source entity name.
- `fromCardinality`: authored Mermaid endpoint marker.
- `connector`: `--` for solid or `..` for dashed relationship lines.
- `toCardinality`: authored target endpoint marker.
- `toEntity`: authored destination entity name.
- `label`: optional authored relationship label.
- `source`: one-based relationship line.

## Parser invariants

- Only a `mermaid` fenced block containing an `erDiagram` directive is considered.
- No entity, attribute, or relationship is inferred from surrounding prose or tables.
- A diagram with an unsupported content line has `supported: false` and exposes no partial entity/relationship graph.
- Entity identity is `(featureSlug, diagram id, entity name)`.
- Relationship identity is `(diagram id, source line)`; duplicate authored declarations remain distinct.
- All source line numbers are one-based relative to the original document.

## UI state

- `architectureFeature`: a feature slug or `*` for all features.
- Each diagram is laid out independently; entity order follows first occurrence in the document.
- Scope changes and project reloads select a valid feature or all-features state without changing the source documents.
