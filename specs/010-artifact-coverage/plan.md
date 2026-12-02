# Implementation Plan: Spec Artifact Map

**Branch**: `[010-artifact-coverage]` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/010-artifact-coverage/spec.md`

## Summary

Add a read-only document map to Project Overview. For each recognized feature, show whether each of SpecLens's six supported Spec Kit document types is present. Present entries reuse existing feature/document reader navigation; absent entries are neutral and non-interactive. The map does not score readiness or change source files.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+
**Primary Dependencies**: Existing browser DOM APIs and `packages/core`; no new runtime packages
**Storage**: Existing in-memory Spec Kit project model
**Testing**: `node --test` with the existing Node.js test runner
**Target Platform**: Local-first browser application on desktop and narrow mobile viewports
**Project Type**: Single-project web application with a reusable parser package
**Performance Goals**: Render the six document states per feature synchronously from the existing project model
**Constraints**: Deterministic output; local-only; no writes to project documents; optional documents are not treated as required
**Scale/Scope**: Supported feature documents already recognized by the SpecLens core package

## Constitution Check

- **Read first**: The map helps readers find documents and does not add authoring or project-management workflows.
- **Local first**: It reads the already loaded local project model and needs no account or service.
- **Git stays the source of truth**: No specification content is copied to a new store.
- **Preserve the source**: Present document entries open the existing Markdown reader.
- **Make interpretation transparent**: Presence is derived from existing documents; absence is neutral and never scored as an error.
- **Grow through adapters**: The view consumes the current supported document labels without changing Spec Kit parsing.

**Gate**: PASS. No constitution violations, new persistence, runtime dependency, or source-of-truth are introduced.

## Project Structure

### Documentation (this feature)

```text
specs/010-artifact-coverage/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/document-map-ui.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
app.js                 # Overview document map and existing reader navigation
styles.css             # Feature cards, artifact states, responsive and dark styles
tests/app.test.js      # Present/absent artifacts, links, and empty state
README.md              # Explain the supported types and neutral absence labels
```

**Structure Decision**: Extend the existing single project. Render the overview map from `feature.documents` or `feature.docs` and reuse `data-feature` / `data-doc` navigation; do not introduce a new parser model, page, or dependency.

## Complexity Tracking

No constitution violations or added architectural complexity.
