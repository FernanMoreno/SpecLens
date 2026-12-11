# Local Spec Reader — Technical Plan

## Technical context

The preview is a local browser application served by a small Node.js HTTP server bound to `127.0.0.1`. The browser owns folder selection and reads selected Markdown through the File API. Mermaid is served from the installed SpecLens package for local rendering; project content is not sent to an external service.

## Structure

- `index.html` supplies the application shell and folder picker.
- `app.js` owns navigation, project parsing, lightweight Markdown rendering, extraction, search, and rendering.
- `document-labels.js` supplies labels for the recognized feature documents.
- `styles.css` contains the responsive visual system and light/dark themes.
- `packages/core/` extracts diagrams and source locations from feature documents.
- `mermaid-assets.mjs` exposes installed Mermaid browser modules to the local preview and static build.
- `server.mjs` serves the static application and local Mermaid modules using Node built-ins.
- `.specify/memory/constitution.md` and `specs/001-local-spec-reader/` document this project using the structure the viewer reads.

## Parsing approach

Treat `specs/<feature>/<document>.md` as the feature boundary. Recognize supported Spec Kit documents, extract requirement identifiers and task checkboxes, and keep document bodies intact. Mermaid code fences in any feature document become individual selectable diagrams with their authored heading and source line. Do not infer diagrams or relationships from prose.

## Risks and follow-up

- Browser directory selection support varies by browser; show an empty state that asks the user to open a project.
- Mermaid syntax support follows the installed Mermaid version; when a diagram cannot render, its original source remains available.
- Markdown parsing is intentionally small and may not cover every extension or custom template.

## Diagram navigation

The following diagrams document the reader flow and the local rendering path implemented by SpecLens.

### Discover and select diagrams

```mermaid
flowchart LR
  Project[Choose project] --> Documents[Read feature files]
  Documents --> Diagrams[Find Mermaid diagrams]
  Diagrams --> Tabs[Select a diagram tab]
  Tabs --> Render[Render locally]
  Render --> Source[Open source line]
```

### Render a selected diagram

```mermaid
sequenceDiagram
  actor Reviewer
  participant UI as SpecLens
  participant Docs as Feature documents
  participant Mermaid as Local Mermaid renderer
  Reviewer->>UI: Open Diagrams
  UI->>Docs: Read authored Mermaid blocks
  Docs-->>UI: Return code and source locations
  UI-->>Reviewer: Show one selectable tab per diagram
  Reviewer->>UI: Select a diagram tab
  UI->>Mermaid: Render the selected code
  Mermaid-->>UI: Return SVG
  UI-->>Reviewer: Show diagram with its source locator
  Reviewer->>UI: Open source
  UI->>Docs: Navigate to the document and line
```
