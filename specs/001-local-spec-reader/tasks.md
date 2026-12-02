# Local Spec Reader — Tasks

## Viewer foundation

- [x] Create the local browser application shell and responsive visual system.
- [x] Add overview, constitution, features, requirements, architecture, and history views.
- [x] Add a realistic example Spec Kit project.
- [x] Add a local Node.js server with no third-party runtime dependencies.

## Reading and discovery

- [x] Load Markdown from a user-selected project folder in the browser.
- [x] Discover supported files under `specs/<feature>/`.
- [x] Render headings, paragraphs, lists, task checkboxes, code blocks, links, and tables.
- [x] Extract requirement IDs and task completion from the source Markdown.
- [x] Add feature document tabs and project-wide local search.
- [x] Add requirement filtering and links back to a source feature.
- [x] Add light and dark themes.
- [x] Add Node's built-in tests for extraction, Markdown safety, folder discovery, and the local server.

## Next increments

- [x] Move parsing and semantic types into a reusable core package.
- [x] Preserve source file and line locations for every extracted item.
- [x] Add deterministic validation for duplicate IDs and broken references.
- [x] Add an explicit-only traceability explorer for requirements, stories, and tasks.
- [x] Add a feature-scoped interactive graph for explicit traceability relationships.
- [x] Visualize authored Mermaid ER models with source-backed entities and relationships.
- [x] Add Git-backed history and change comparison.
- [x] Package `speclens` CLI commands for local preview and static export.
