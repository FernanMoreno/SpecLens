# Implementation Plan: Visual User Story Cards

**Branch**: `[007-visual-user-stories]` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/007-visual-user-stories/spec.md`

## Summary

Add a read-only visual representation of the user stories already authored in Spec Kit `spec.md` files. Extend the shared parser with story bounds, narrative and complete acceptance scenarios with source mapping. Replace each recognized story block in the spec reader with a card that presents its existing content, explicit requirement links, and source actions. Keep original files and all non-story documents unchanged.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+
**Primary Dependencies**: Existing browser DOM APIs and `packages/core`; no new runtime packages
**Storage**: Local Markdown files read into memory by the browser
**Testing**: `node --test` with the existing Node.js test runner
**Target Platform**: Local-first browser application on desktop and narrow mobile viewports
**Project Type**: Single-project web application with a reusable parser package
**Performance Goals**: Render story cards synchronously during the existing document render; avoid extra project scans per story
**Constraints**: Deterministic parsing; source line numbers are one-based; no network access; no document writes; unrecognized content remains readable
**Scale/Scope**: Feature-local `spec.md` documents and their user-story sections

## Constitution Check

- **Read First**: The visual cards improve reading and preserve the original reader.
- **Zero Configuration**: Existing Spec Kit headings and acceptance section labels are detected automatically.
- **Local First**: Parsing and rendering stay in the local browser/core package.
- **Git Native**: Source Markdown is not modified; IDs shown by SpecLens remain generated convenience labels.
- **Extensible**: Parser data remains separate from the UI so later views can reuse story semantics.

**Gate**: PASS. No new service, persistence, dependency, or source-of-truth is introduced.

## Project Structure

### Documentation (this feature)

```text
specs/007-visual-user-stories/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/story-card-ui.md
└── tasks.md
```

### Source Code (repository root)

```text
packages/core/index.js       # Spec Kit story and scenario parsing
packages/core/index.d.ts     # Story and scenario model types
app.js                       # Markdown reader story cards and source actions
styles.css                   # Responsive, keyboard focus, and dark theme
sample-data.js               # Existing Spec Kit sample scenarios
README.md                    # Supported story and scenario reader behavior
tests/core.test.js           # Parser and source mapping tests
tests/app.test.js            # Card render and source action tests
```

**Structure Decision**: Extend the existing single project. Keep semantic parsing in `packages/core` and view rendering in `app.js`; do not introduce new packages or an alternative spec source.

## Complexity Tracking

No constitution violations or added architectural complexity.