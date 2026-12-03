# Local Spec Reader — Tasks

## Viewer foundation

- [x] Create the local browser application shell and responsive visual system (US-002; NFR-003).
- [x] Add overview, constitution, features, requirements, architecture, and history views (US-001; US-002; US-003; FR-004).
- [x] Add a realistic example Spec Kit project (US-001; FR-001).
- [x] Add a local Node.js server with no third-party runtime dependencies (NFR-001).

## Reading and discovery

- [x] Load Markdown from a user-selected project folder in the browser (US-004; FR-002; NFR-001; NFR-002).
- [x] Discover supported files under `specs/<feature>/` (US-001; US-002; FR-003).
- [x] Render headings, paragraphs, lists, task checkboxes, code blocks, links, and tables (US-002; FR-004; NFR-004).
- [x] Extract requirement IDs and task completion from the source Markdown (US-001; US-003; FR-005; FR-006).
- [x] Add feature document tabs and project-wide local search (US-002; US-003; FR-004; FR-007).
- [x] Add requirement filtering and links back to a source feature (US-003; FR-005; FR-007).
- [x] Add light and dark themes.
- [x] Add Node's built-in tests for extraction, Markdown safety, folder discovery, and the local server.

## Next increments

- [x] Move parsing and semantic types into a reusable core package (US-003; FR-005).
- [x] Preserve source file and line locations for every extracted item (US-003; FR-005).
- [x] Add deterministic validation for duplicate IDs and broken references (US-003; FR-005).
- [x] Add an explicit-only traceability explorer for requirements, stories, and tasks.
- [x] Add a feature-scoped interactive graph for explicit traceability relationships.
- [x] Visualize authored Mermaid ER models with source-backed entities and relationships.
- [x] Add Git-backed history and change comparison.
- [x] Package `speclens` CLI commands for local preview and static export.
