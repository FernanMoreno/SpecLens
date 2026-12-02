# Local Spec Reader — Technical Plan

## Technical context

The preview is a dependency-free browser application served by a small Node.js HTTP server bound to `127.0.0.1`. The browser owns folder selection and reads selected Markdown through the File API. There is no write path or network call for project content.

## Structure

- `index.html` supplies the application shell and folder picker.
- `app.js` owns navigation, project parsing, lightweight Markdown rendering, extraction, search, and rendering.
- `sample-data.js` supplies a realistic example Spec Kit project.
- `styles.css` contains the responsive visual system and light/dark themes.
- `server.mjs` serves the static application using Node built-ins.
- `.specify/memory/constitution.md` and `specs/001-local-spec-reader/` document this project using the structure the viewer reads.

## Parsing approach

Treat `specs/<feature>/<document>.md` as the feature boundary. Recognize `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, and `api-contract.md`. Extract requirement identifiers from list lines in `spec.md` and count task checkboxes in `tasks.md`. Keep document bodies intact for reading and do not attempt to infer undocumented relationships.

## Risks and follow-up

- Browser directory selection support varies by browser; show the example project as the fallback experience.
- Markdown parsing is intentionally small and may not cover every extension or custom template.
- Exact source line mapping, Git history, CLI commands, and generated static exports require a future local Node core and CLI.
- The architecture view is illustrative until relationships can be extracted from source documents.
