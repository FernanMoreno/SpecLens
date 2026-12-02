# Implementation Plan: Spec Validation

**Branch**: `[003-spec-validation]` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-spec-validation/spec.md`

## Summary

Add a pure validator to the shared Spec Kit core. It groups requirement definitions per feature, scans recognized Markdown documents for unresolved requirement references outside fenced code, and returns deterministic issues with source locations. The Requirements Explorer will list those issues and open the relevant feature document with the reported line highlighted.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+ for local tooling and tests

**Primary Dependencies**: None at runtime; Node.js built-in `node:test` for tests

**Storage**: Local Markdown files read by the browser folder picker; validation stores no data

**Testing**: `node --test`

**Target Platform**: Modern desktop browsers; local Node.js development environment

**Project Type**: Static browser application and reusable core package

**Performance Goals**: One linear scan of each recognized document; suitable for normal Spec Kit repositories without network access

**Constraints**: Preserve authored source text, remain local-first, return repository-relative one-based locations, do not mutate the parsed model

**Scale/Scope**: Six recognized feature document types and requirement tokens in the `FR`, `NFR`, and `REQ` families

## Constitution Check

- **Read first**: Pass. Validation findings appear in the existing read-only Requirements view.
- **Local first**: Pass. The validator uses only the in-memory model loaded from local files.
- **Git stays the source of truth**: Pass. Source Markdown is not rewritten.
- **Preserve the source**: Pass. Every issue links to its original path and line; unknown Markdown remains intact.
- **Make interpretation transparent**: Pass. Stable codes, IDs, feature scope, severity, and locations are returned and displayed.
- **Grow through adapters**: Pass. The validator consumes the shared semantic project model rather than reading browser files directly.

**Gate result**: Pass. No constitution violations or external dependencies are introduced.

## Design

### Validation flow

1. For each feature, read its raw `spec.md` and collect requirement-definition lines outside fenced code blocks.
2. Normalize each identifier for comparison by lowercasing and removing `_` and `-`; retain the authored token for display.
3. Emit one duplicate issue for each normalized identifier defined multiple times in that feature. The primary source is the first location, and `sources` contains all definition locations.
4. Scan every recognized document for identifier tokens outside backtick and tilde fenced blocks. Resolve tokens only against definitions in the same feature and emit an unresolved-reference issue for each unmatched occurrence.
5. Sort issues deterministically by feature, source path, line, code, and identifier. Do not modify the project or documents.

### UI navigation

The Requirements Explorer will include a validation panel above the existing requirements table. Each issue lists its type, ID, feature, and all affected source locations. Opening a location selects its feature and document, adds one-based line markers to rendered Markdown, scrolls the target into view, and highlights it. An explicit clean state appears when there are no findings.

## Project Structure

```text
app.js                                  # Requirements panel and source-line navigation
styles.css                              # Validation issue and focused-line styles
packages/core/index.js                  # Pure deterministic validator
packages/core/index.d.ts                # Public validation types and signature
tests/core.test.js                      # Validator unit coverage
tests/app.test.js                       # Explorer helper and line-anchor coverage
README.md                               # Document validation and navigation
specs/003-spec-validation/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/core-api.md
└── tasks.md
```

**Structure Decision**: Extend the existing single browser application and the existing `packages/core` ESM package. Use the built-in Node test runner and keep the validator independent from DOM and filesystem APIs.

## Complexity Tracking

No constitution gates were violated. No additional project boundary or runtime dependency is needed.
