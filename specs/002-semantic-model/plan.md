# Implementation Plan: Semantic Specification Model

**Branch**: `[002-semantic-model]` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-semantic-model/spec.md`

## Summary

Create a dependency-free `@speclens/core` package that turns Spec Kit Markdown files into a shared project model. Preserve raw document content and attach repository-relative one-based source locations to extracted requirements, user stories, and tasks. Route the current browser portal through the core model without changing its visible counts.

## Technical Context

**Language/Version**: JavaScript ES modules; Node.js 20+ and a modern browser.

**Primary Dependencies**: Node.js built-ins only; no runtime dependencies.

**Storage**: In-memory semantic model. The selected Markdown remains the source of truth.

**Testing**: Node's built-in `node:test` runner, invoked with `node --test`.

**Target Platform**: Local browser preview and Node.js consumers.

**Project Type**: Reusable package plus browser application.

**Performance Goals**: Parsing work grows linearly with total Markdown size; avoid repeated document scans.

**Constraints**: The core performs no filesystem, browser DOM, or network I/O. Inputs use project-relative paths. Source lines start at 1. Parsing may normalize line endings only while scanning; raw document strings remain unchanged.

**Scale/Scope**: Initial support for typical Spec Kit repositories with up to 100 feature folders and about 10,000 Markdown lines per loaded project.

## Constitution Check

- **I. Read first — PASS**: Core extracts information for reading and navigation; it does not edit specs or manage work.
- **II. Local first — PASS**: The parser is a pure function over strings and does not upload project content.
- **III. Git stays the source of truth — PASS**: The model retains the source path and original Markdown.
- **IV. Preserve the source — PASS**: Unknown sections and incomplete documents stay available as raw text.
- **V. Make interpretation transparent — PASS**: Every extracted item carries its source file and line; generated story IDs are marked as generated.
- **VI. Grow through adapters — PASS**: The public project model is format-neutral; this increment adds only a Spec Kit parser.

## Research Summary

Decisions and alternatives are recorded in [research.md](research.md). The design keeps file reading in the browser adapter, puts deterministic parsing in `packages/core`, preserves duplicate occurrences, and exposes a typed ESM package contract without adding dependencies.

## Project Structure

### Documentation (this feature)

```text
specs/002-semantic-model/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/core-api.md
└── tasks.md
```

### Source Code

```text
packages/core/
├── index.js       # Pure project parser and semantic extraction
├── index.d.ts     # Public TypeScript declarations
└── package.json   # @speclens/core package metadata

app.js             # Browser File API adapter and view integration
sample-data.js     # Existing example source content
tests/
├── app.test.js    # Existing view and sample behavior tests
├── core.test.js   # Semantic model contract and parser tests
└── server.test.js # Existing local server smoke test
```

**Structure Decision**: Add a small standalone package under `packages/core` and declare it as a root workspace. The browser remains the only layer that reads selected files; both the example fixture and imported project flow through the same parser. Keep tests in the existing root `tests/` suite.

## Implementation Phases

1. Define the shared model and pure parser with source-aware requirement, story, and task extraction.
2. Connect example and folder loading to the parser, then render the existing UI from model collections.
3. Add type declarations, regression tests for source locations and edge cases, and document the run path.

## Complexity Tracking

No constitution violations or additional runtime dependencies are introduced.
