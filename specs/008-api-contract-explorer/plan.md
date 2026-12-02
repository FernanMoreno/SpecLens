# Implementation Plan: API Contract Explorer

**Branch**: `[008-api-contract-explorer]` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-api-contract-explorer/spec.md`

## Summary

Add a read-only visual representation for explicitly headed API operations in the existing Spec Kit `api-contract.md` document type. Parse supported method/path headings and their source ranges in `packages/core`, replace only those ranges with operation cards in the API contract reader, retain Markdown rendering and one-based source mapping for every body line, and keep all unclassified content visible.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+
**Primary Dependencies**: Existing browser DOM APIs and `packages/core`; no new runtime packages
**Storage**: Local Markdown files read into memory by the browser
**Testing**: `node --test` with the existing Node.js test runner
**Target Platform**: Local-first browser application on desktop and narrow mobile viewports
**Project Type**: Single-project web application with a reusable parser package
**Performance Goals**: Parse each API contract once per project read and render its operations synchronously with the existing document reader
**Constraints**: Deterministic parsing; source lines are one-based; no network access or document writes; fenced examples and unsupported headings are not interpreted; all source content remains readable
**Scale/Scope**: Feature-local `api-contract.md` documents and their explicitly headed API operations

## Constitution Check

- **Read first**: Extends the reader over an existing artifact without adding authoring, workflow control, or code generation.
- **Local first**: Parsing and rendering remain inside the local application with no service or external database.
- **Git stays the source of truth**: The parser derives a view from the existing `api-contract.md`; it creates no competing contract copy.
- **Preserve the source**: Unknown sections and incomplete operation bodies remain available in the original Markdown reader.
- **Make interpretation transparent**: Only explicit supported method/path headings outside fenced code blocks become operations; every card opens its authored source line.
- **Grow through adapters**: The parser output is a small method/path/source model, separate from the UI and existing Spec Kit document adapter.

**Gate**: PASS. No constitution violations, new service, persistence, runtime dependency, or source-of-truth are introduced.

## Project Structure

### Documentation (this feature)

```text
specs/008-api-contract-explorer/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api-operation-card.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/core/index.js       # API operation heading parsing and source ranges
packages/core/index.d.ts     # API operation model types
app.js                       # API contract operation cards and source actions
styles.css                   # Responsive, keyboard focus, and dark theme
sample-data.js               # API contract example for the built-in project
tests/core.test.js           # Parser and source mapping tests
tests/app.test.js            # Card render and source navigation tests
README.md                    # Supported operation heading and fallback behavior
```

**Structure Decision**: Extend the existing single project. Keep semantic parsing in `packages/core` and view rendering in `app.js`; keep API contracts as existing feature documents and do not introduce new packages or an alternative contract source.

## Complexity Tracking

No constitution violations or added architectural complexity.
