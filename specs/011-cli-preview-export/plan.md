# Implementation Plan: Local CLI Preview and Static Export

**Branch**: `[011-cli-preview-export]` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-cli-preview-export/spec.md`

## Summary

Add a local `speclens` command that reads the current Spec Kit project once, passes a safe snapshot to the existing visual reader, and either serves it on loopback or writes a static portal. Keep filesystem discovery in the CLI layer so `packages/core` remains a pure parser. Reuse the current app, renderer, and semantic model.

## Technical Context

**Language/Version**: JavaScript, Node.js 20+

**Primary Dependencies**: Node.js built-in modules; existing `packages/core` parser

**Storage**: None; preview holds a snapshot in memory, build writes a selected output directory

**Testing**: `node --test` with Node's built-in test runner

**Target Platform**: Windows, macOS, and Linux terminals; local browser preview and static web hosting

**Project Type**: Local-first browser application with a command-line entry point

**Performance Goals**: Load only recognized Markdown documents; normal project preview and build should complete without a visible wait

**Constraints**: Preview binds to `127.0.0.1`; no third-party runtime dependencies; no project source writes; static output refuses non-empty destinations; no file watch or browser auto-launch in this increment

**Scale/Scope**: One project snapshot per invocation; six supported feature document types and the recognized constitution

## Constitution Check

- **Read first**: PASS — the CLI starts the existing read-focused portal and does not add project management or authoring.
- **Local first**: PASS — preview uses loopback only; parsing and export require no remote service.
- **Git stays the source of truth**: PASS — preview reads files and build creates a separate output; source Markdown remains untouched.
- **Preserve the source**: PASS — the raw recognized documents remain in the portal and unsupported content stays readable.
- **Make interpretation transparent**: PASS — the existing parser keeps source-relative paths and line references; the CLI collects only supported paths.
- **Grow through adapters**: PASS — filesystem discovery stays outside the reusable core parser.

**Gate result**: PASS. No constitution violations or exceptions are required.

## Project Structure

### Documentation (this feature)

```text
specs/011-cli-preview-export/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/cli-contract.md
└── tasks.md
```

### Source Code

```text
cli.js                 # Command parsing, project discovery, preview/build orchestration
project-data.js         # Safe project snapshot embedding shared by preview and build
server.mjs              # Importable local preview/static file server
index.html              # Stable marker for an embedded project snapshot
app.js                  # Loads an embedded project before rendering the example project
packages/core/index.js  # Existing deterministic Spec Kit parser, unchanged in responsibility
tests/cli.test.js       # CLI discovery, preview, output safety, and build tests
tests/app.test.js       # Embedded snapshot initialization tests
```

**Structure Decision**: Keep the user-facing command at the workspace root with the existing app assets. Add a shared snapshot-embedding helper so the preview server and static exporter produce the same initial reader state. The static asset allowlist includes `project-data.js`. Do not create a separate framework or dependency package in this increment.

## Complexity Tracking

No constitution violations.
