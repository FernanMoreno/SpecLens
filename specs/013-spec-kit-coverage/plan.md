# Implementation Plan: Spec Kit Coverage Explorer

**Branch**: `013-spec-kit-coverage` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

## Summary

Extend the local Spec Kit reader to provide a direct user-story explorer, discover and display checklists, feature `quickstart.md`, supported files under `contracts/`, and the repository's configured workflow gates. Add a read-only workflow page whose lifecycle statuses cite detected files and markers; stages whose results are not persisted remain explicitly unrecorded. Preserve the existing `api-contract.md` parser and all current views.

## Technical Context

**Language/Version**: JavaScript, Node.js >=20, browser ES modules

**Primary Dependencies**: None added; existing Node built-ins and browser APIs

**Storage**: Existing repository files and in-memory/static project snapshots; no new persistence

**Testing**: `node --test` (existing Node test runner)

**Target Platform**: Local Node CLI and static browser portal

**Project Type**: Local-first JavaScript CLI and static web application

**Performance Goals**: Load recognized text artifacts for a typical feature set in the existing single project scan; no additional network or service calls

**Constraints**: Safe allowlist for recognized repository paths and extensions; never follow symbolic links; retain forward-slash relative source paths; preserve source text and one-based source lines; do not infer command execution from artifacts

**Scale/Scope**: Existing project snapshot and UI, shared model, CLI collection, file-picker validation, tests, and documentation

## Constitution Check

- **Read first**: new views are read-only navigation and do not execute workflow commands.
- **Local first**: all new input is read from the selected local project; no service or account is added.
- **Git stays the source of truth**: no copies or generated workflow state are written into the project.
- **Preserve the source**: raw files remain individually available, including unrecognized sections in supported documents.
- **Make interpretation transparent**: checklist items and gates cite source paths and lines; workflow stages report observed evidence and explicitly mark missing command results as unrecorded.
- **Grow through adapters**: parsing and derived workflow state stay in the shared Spec Kit core model; rendering remains in the app.

**Gate**: PASS. No constitution exception is required.

## Project Structure

### Documentation (this feature)

```text
specs/013-spec-kit-coverage/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── artifact-snapshot.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
cli.js                 # recognize safe feature artifacts and workflow YAML
project-data.js        # snapshot path allowlist
packages/core/index.js # source-aware checklist and workflow model
packages/core/index.d.ts
app.js                 # Stories, Checklist, Contracts, Workflow views and reader navigation
styles.css             # responsive and dark-mode styles for the new views
tests/cli.test.js
tests/core.test.js
tests/app.test.js
```

**Structure Decision**: Keep the existing single-project layout. Put discovery and semantics in the existing CLI/core boundary; add only app renderers and tests for new behavior.

## Constitution Check (Post-Design)

PASS. The design reads only a bounded set of local text paths, keeps content in source files, and derives statuses with visible provenance. No write operation or command-run inference is introduced.

## Complexity Tracking

No constitution violations.
