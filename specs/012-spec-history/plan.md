# Implementation Plan: Git-backed Specification History

**Branch**: `[012-spec-history]` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/012-spec-history/spec.md`

## Summary

Turn the existing History placeholder into a source-backed timeline of commits that change recognized Spec Kit documents. The local CLI will collect a bounded history bundle and unified patches from the current repository; preview and static export will pass the same bundle to the existing reader. The History view will filter revisions, display exact commit metadata and document changes, and render escaped line diffs against each commit's first parent. Projects without usable Git history continue to work and receive a non-blocking explanation.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+
**Primary Dependencies**: Node built-ins; installed Git executable for optional local history; existing `packages/core` Spec Kit parser
**Storage**: In-memory snapshot for preview; history metadata and patches embedded in the static portal
**Testing**: `node --test`; temporary repositories created by Git for integration fixtures
**Target Platform**: Windows, macOS, and Linux terminals; local browser and static web hosting
**Project Type**: Local-first browser application with a command-line entry point
**Performance Goals**: History collection returns at most 50 relevant revisions and normally completes alongside existing preview discovery without perceptible delay
**Constraints**: Git access is read-only and local; no shell command construction, remote access, index/ref changes, hooks, external diff, or text conversion; code-only commits are excluded; browser folder selection cannot provide history; history snapshot must remain portable to static hosting
**Scale/Scope**: One repository snapshot per CLI invocation; at most 50 newest relevant revisions; recognized constitution and six supported feature-document types

## Constitution Check

- **Read first**: PASS — history is an optional reading view that explains changes; it does not add project management or authoring.
- **Local first**: PASS — Git is read locally through the CLI; no account, remote, backend, or external database is needed.
- **Git stays the source of truth**: PASS — commits are read-only; the history bundle is derived and is not written back to the repository.
- **Preserve the source**: PASS — diff lines remain available with paths; current document actions return to the ordinary reader.
- **Make interpretation transparent**: PASS — commit identity, parent baseline, changed paths, and line additions/removals are explicit; no inferred semantic changes are labeled as facts.
- **Grow through adapters**: PASS — Git collection stays outside `packages/core`; parser responsibility remains unchanged.

**Gate result**: PASS. No constitution violations or exceptions are required.

## Project Structure

### Documentation (this feature)

```text
specs/012-spec-history/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/history-ui.md
├── quickstart.md
└── tasks.md
```

### Source Code

```text
git-history.js          # Local Git discovery and bounded read-only history collection
project-data.js         # Validate and safely embed optional history snapshots
cli.js                  # Include history in preview and static build snapshots
app.js                  # Render the Git-backed History view and filter/diff interactions
styles.css              # Timeline, controls, diff lines, and empty states
package.json            # Add git-history.js to the distributable allowlist
tests/git-history.test.js # Git repository fixtures and safe collection behavior
tests/cli.test.js       # History inclusion for preview/build snapshots
tests/app.test.js       # History filters, diff rendering, and unavailable states
README.md               # Document CLI-backed history and its local-only limits
```

**Structure Decision**: Keep repository interaction in a new root-level `git-history.js` adapter called from the existing CLI. Extend the shared project snapshot with an optional, validated history payload. Reuse the History navigation page and existing source reader; do not make `packages/core` invoke Git or add a runtime dependency.

## Complexity Tracking

No constitution violations.
