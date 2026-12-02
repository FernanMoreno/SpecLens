# Implementation Plan: Spec Kit Task Explorer

**Branch**: `[009-task-explorer]` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/009-task-explorer/spec.md`

## Summary

Extend the existing task parser with explicitly authored phase, story, and optional task metadata, then add a global read-only Tasks page. Group parsed tasks by feature, phase, and story context; show the source checkbox status and description; provide feature/completion filters and exact source navigation. Preserve flat task files in an ungrouped group and keep Markdown as the source of truth.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+
**Primary Dependencies**: Existing browser DOM APIs and `packages/core`; no new runtime packages
**Storage**: Existing project model in memory from local Markdown files
**Testing**: `node --test` with the existing Node.js test runner
**Target Platform**: Local-first browser application on desktop and narrow mobile viewports
**Project Type**: Single-project web application with a reusable parser package
**Performance Goals**: Derive task groups in one pass over existing task records and render filters synchronously
**Constraints**: Deterministic parsing; source lines are one-based; no network access or document writes; fenced checklist examples are ignored; unrecognized content stays available in the generic Markdown reader
**Scale/Scope**: Feature-local `tasks.md` documents and their explicitly authored checklist, phase, and story labels

## Constitution Check

- **Read first**: Adds a project-wide view for reading existing tasks without introducing task management or authoring workflows.
- **Local first**: Parsing and filtering stay in the local browser/core package.
- **Git stays the source of truth**: The Tasks page derives from current `tasks.md` documents and creates no parallel task store.
- **Preserve the source**: Original descriptions, unchecked tasks, flat lists, and the Markdown reader remain available.
- **Make interpretation transparent**: Phase and story groups come from authored headings/labels; no missing story relation or task ID is fabricated; each task links to its source line.
- **Grow through adapters**: Task metadata remains a small shared semantic record separate from the page renderer.

**Gate**: PASS. No constitution violations, new service, persistence, runtime dependency, or source-of-truth are introduced.

## Project Structure

### Documentation (this feature)

```text
specs/009-task-explorer/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/task-explorer-ui.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/core/index.js       # Task phase/story metadata and source mapping
packages/core/index.d.ts     # Optional task semantic fields
app.js                       # Tasks page, groups, filters, and source actions
styles.css                   # Responsive, keyboard focus, and dark theme
sample-data.js               # Payments task headings for a representative view
tests/core.test.js           # Task metadata and line mapping tests
tests/app.test.js            # Task view, filters, source actions, and empty states
README.md                    # Task Explorer behavior and explicit metadata rules
```

**Structure Decision**: Extend the existing single project. Enrich `Task` records parsed from `tasks.md` and render the global view in `app.js`; do not add a persistence layer, task-editing workflow, or dependency.

## Complexity Tracking

No constitution violations or added architectural complexity.
