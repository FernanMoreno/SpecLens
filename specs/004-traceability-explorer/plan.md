# Implementation Plan: Traceability Explorer

**Branch**: `[004-traceability-explorer]` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-traceability-explorer/spec.md`

## Summary

Add a pure core function that extracts feature-local relationships from requirement IDs mentioned in user story sections and task items, and story IDs mentioned in task items. The new Traceability page will render only those direct authored links, list requirements without a direct link, and open the source line for each endpoint and reference.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+ for local tooling and tests

**Primary Dependencies**: None at runtime; Node.js built-in `node:test` for tests

**Storage**: Local in-memory project model built from Markdown files

**Testing**: `node --test`

**Target Platform**: Modern desktop browsers and the local Node.js development environment

**Project Type**: Static browser application and reusable core package

**Performance Goals**: One linear scan of relevant feature documents; interactive for ordinary Spec Kit projects

**Constraints**: Local-first, source-preserving, one-based relative source locations, explicit links only, feature-local resolution

**Scale/Scope**: Requirement, user story, and task endpoints for the supported Spec Kit feature documents; no automatic graph inference

## Constitution Check

- **Read first**: Pass. The Traceability page is a read-only view over existing specifications.
- **Local first**: Pass. Relationships are extracted from the in-memory local project model.
- **Git stays the source of truth**: Pass. The feature adds no source-writing behavior.
- **Preserve the source**: Pass. Link endpoints and evidence retain their authored document locations.
- **Make interpretation transparent**: Pass. Only literal identifiers create links; each relation shows its evidence line.
- **Grow through adapters**: Pass. The core API consumes the shared SpecProject model and remains UI-independent.

**Gate result**: Pass. No constitution violations or runtime dependencies are introduced.

## Design

### Link extraction

1. Index requirement definitions within each feature by normalized identifier. Only identifiers with one definition are valid targets; duplicate IDs remain unlinked until corrected.
2. Scan each parsed user story section outside fenced code blocks for requirement tokens. Each unique, same-feature target produces a story-to-requirement link with its evidence line.
3. Scan parsed task checklist items outside fenced code blocks for requirement tokens and generated story IDs. Each unique, same-feature target produces a task-to-requirement or story-to-task link.
4. Do not use prose similarity, folder order, adjacency, checked state, or transitive connections to create links.
5. Return stable link records with endpoint identities, endpoint source references, authored token, and evidence source reference.

### Presentation

Add a Traceability item in the sidebar. The page shows explicit links as connected endpoint cards with the evidence location, a count of requirements that have no direct relationship, and a separate list of those requirements. Endpoint and evidence actions open the existing reader at the correct feature document and highlighted line. The sample project will include a small set of explicit reference IDs to demonstrate each link type.

## Project Structure

```text
app.js                                      # Traceability navigation, page, and source actions
styles.css                                 # Relationship cards and unlinked requirement styles
sample-data.js                             # Demonstration references in sample stories and tasks
packages/core/index.js                     # Pure traceability link extraction
packages/core/index.d.ts                   # Public traceability types and signature
tests/core.test.js                         # Explicit, scoped, deterministic link coverage
tests/app.test.js                          # Traceability page and source navigation coverage
README.md                                  # Traceability behavior and reference conventions
specs/004-traceability-explorer/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/core-api.md
└── tasks.md
```

**Structure Decision**: Extend the existing single browser application and `packages/core` ESM package. Use the existing Markdown source reader for navigation and Node's built-in test runner for verification.

## Complexity Tracking

No constitution gates were violated. No additional application boundary or runtime dependency is needed.
