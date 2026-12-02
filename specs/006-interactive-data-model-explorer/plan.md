# Implementation Plan: Interactive Data Model Explorer

**Branch**: `[006-interactive-data-model-explorer]` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-interactive-data-model-explorer/spec.md`

## Summary

Replace the illustrative Architecture canvas with a source-backed data model explorer. Add a pure core parser for the explicitly declared Mermaid `erDiagram` subset in feature `data-model.md` documents, then render the resulting entities, attributes, and relationships with exact source navigation. Unsupported or absent input remains visible as a clearly described state; no structure is inferred from prose.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+ for local tooling and tests

**Primary Dependencies**: None at runtime; existing browser APIs, inline SVG, and Node.js built-in `node:test`

**Storage**: Existing in-memory `SpecProject` model; no persistence

**Testing**: `node --test` with pure parser and app rendering tests

**Target Platform**: Modern desktop and mobile browsers, served locally by `server.mjs`

**Project Type**: Static browser application and reusable core package

**Performance Goals**: Render ordinary feature models in one frame; retain deterministic output for a given source document

**Constraints**: Local-first, source-preserving, read-only, no inferred entities or relations, keyboard-accessible source actions, narrow-screen scrolling

**Scale/Scope**: Mermaid ER diagrams inside feature `data-model.md` files; one feature or all loaded features

## Constitution Check

- **Read first**: Pass. The visual model helps people understand existing product knowledge.
- **Local first**: Pass. Parsing is synchronous and in memory; no network or hosted service is added.
- **Git stays the source of truth**: Pass. The Markdown diagram remains authoritative and unchanged.
- **Preserve the source**: Pass. Entities and relations retain their document and one-based source line; unsupported input stays readable in the reader.
- **Make interpretation transparent**: Pass. The parser recognizes a bounded syntax subset, rejects unsupported ER contents, and derives nothing from prose.
- **Grow through adapters**: Pass. The parser is part of the shared core and the UI consumes its neutral model.

**Gate result**: Pass. No constitution exception or runtime dependency is needed.

## Design

### Core parser

Export `extractDataModelDiagrams(project)` from `packages/core/index.js` with types in `packages/core/index.d.ts`. Visit each feature's `data-model` document and inspect only fenced blocks whose language is Mermaid and whose directive is `erDiagram`. Return one diagram per block, including feature identity, source path, directive line, ordered entities, declared attributes, and direct relationship declarations with their cardinalities, connector style, optional label, and source line.

The supported subset includes simple entity names, entity attribute blocks with scalar types and optional `PK`, `FK`, or `UK` markers and quoted descriptions, and Mermaid relationship declarations using standard endpoint markers and `--` or `..` connectors. Blank lines and Mermaid comments are allowed. Any other non-empty line inside an ER diagram makes that diagram unsupported; do not return a partial graph. Entity names that occur only in relationship declarations are still authored and appear as entities with no attributes, anchored to their first occurrence.

### UI and layout

- Replace the fixed Northstar system sketch in `architecturePage()` with a feature-scoped / all-features model view.
- Place entities in a deterministic three-column layout ordered by source appearance. Cards show entity name and all declared attributes.
- Draw direct SVG connectors only for parsed relationships and keep their Mermaid endpoint cardinalities and optional labels visible.
- Provide focusable, named source actions on every entity card and every relationship detail; SVG remains decorative.
- Reuse `openSourceLocation()` to open the existing source reader at exact lines.
- Show a distinct no-model empty state and an unsupported-diagram state, each with a document action where possible.
- Start the included sample with a source-authored `erDiagram` for Authentication so the experience has a representative first-party model.
- Preserve existing plan-document links below the model view as supporting context, but do not represent plan prose as diagram nodes.

### Testing

- Core tests cover fence selection, syntax parsing, attributes, cardinality, exact line mapping, deterministic ordering, multi-feature identity, and fail-closed unsupported syntax.
- App tests cover feature scope, model markup, keyboard-operable source actions, empty and unsupported states, and existing source navigation.
- Run `node --test` and follow this feature's quickstart in the browser.

## Project Structure

```text
packages/core/index.js                                        # Mermaid ER subset parser
packages/core/index.d.ts                                      # Public model types and parser contract
tests/core.test.js                                            # Parser behavior and source mapping
app.js                                                        # Architecture scope, model layout, and source navigation
styles.css                                                    # Model canvas, entity cards, edges, accessibility, responsive behavior
sample-data.js                                                # Authored example ER diagram
tests/app.test.js                                             # Model view rendering and interactions
specs/006-interactive-data-model-explorer/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/data-model-ui.md
├── quickstart.md
└── tasks.md
```

**Structure Decision**: Keep diagram interpretation in the reusable core package and add presentation to the existing Architecture page. No browser-only parsing logic or runtime packages are introduced.

## Complexity Tracking

No constitution gates were violated.
