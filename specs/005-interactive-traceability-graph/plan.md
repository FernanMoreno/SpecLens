# Implementation Plan: Interactive Traceability Graph

**Branch**: `[005-interactive-traceability-graph]` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-interactive-traceability-graph/spec.md`

## Summary

Add an interactive graph view to the existing Traceability page. It will consume only the feature-local relationships already extracted by `extractTraceabilityLinks`, display linked requirements, stories, and tasks as source-backed nodes, show unlinked requirements without edges, and retain the evidence list as an alternate view.

## Technical Context

**Language/Version**: JavaScript ES modules, Node.js 20+ for local tooling and tests

**Primary Dependencies**: None at runtime; existing browser APIs, inline SVG, and Node.js built-in `node:test`

**Storage**: Existing in-memory `SpecProject` and local UI state; no persisted data

**Testing**: `node --test` with pure graph-layout and app-rendering tests

**Target Platform**: Modern desktop and mobile browsers, served locally by `server.mjs`

**Project Type**: Static browser application and reusable core package

**Performance Goals**: Render an ordinary project graph in one frame after feature scope changes; preserve source navigation responsiveness

**Constraints**: Local-first, source-preserving, read-only, deterministic layout, explicit edges only, keyboard-accessible node and edge actions, narrow-view scrolling

**Scale/Scope**: Graph the current feature or all loaded features. Nodes are linked stories/tasks and all requirements in scope. Unlinked stories and tasks remain outside this focused traceability view.

## Constitution Check

- **Read first**: Pass. The map helps users inspect authored product intent without adding editing or workflow features.
- **Local first**: Pass. It uses the project already loaded in memory and makes no network requests.
- **Git stays the source of truth**: Pass. No source files or repository state are changed by the feature.
- **Preserve the source**: Pass. Every node and edge retains its existing relative path and one-based source line.
- **Make interpretation transparent**: Pass. Only existing explicit links become edges; isolated requirements are labeled as unlinked.
- **Grow through adapters**: Pass. The visualizer consumes the shared semantic model and existing core link contract without Spec Kit parsing in UI code.

**Gate result**: Pass. No new runtime dependency or constitution exception is required.

## Design

### Graph data and layout

1. Filter `extractTraceabilityLinks(project)` to the chosen feature slug, or retain all links for the all-features scope.
2. Deduplicate nodes by endpoint type, owning feature slug, source path, and source line. This distinguishes repeated local IDs across features and preserves task identity.
3. Add every requirement in the selected scope as a node, including requirements without a direct edge. Include stories and tasks only when they participate in an explicit link.
4. Preserve each link as a separate edge, even when two edges have the same endpoints but different evidence lines.
5. Lay nodes out in three labeled columns: user stories, tasks, requirements. The order supports the project's direct story-to-task and story/task-to-requirement link kinds; paths follow the `from` and `to` endpoints rather than inventing a chain.
6. Make node buttons open the endpoint source, and make each focusable edge open its own evidence source.

### Presentation and state

- Keep Traceability as the navigation destination and add a Map / Evidence view switch.
- Add a scope selector for one feature or all features. Preserve this selection while switching views.
- Map all edges from the existing traceability link array; present unlinked requirements as isolated requirement nodes.
- Keep the graph wider than small viewports and allow horizontal scrolling so labels and source actions remain intact.
- Keep semantic node buttons and focusable edge actions for keyboard use.

### Testing

- Test deterministic node identity, feature scope, per-link edge preservation, and unlinked requirement nodes.
- Test graph rendering, empty state, view switching markup, and node/edge source attributes.
- Run the existing full `node --test` suite and the feature quickstart.

## Project Structure

```text
app.js                                                  # Scope/view state, graph model, SVG and node rendering, source actions
styles.css                                              # Graph columns, edges, states, and narrow-screen scrolling
tests/app.test.js                                       # Graph scoping, render output, and navigation contract
specs/005-interactive-traceability-graph/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/traceability-graph-ui.md
├── quickstart.md
└── tasks.md
```

**Structure Decision**: Extend the existing single browser application and reuse the pure `packages/core` traceability contract. No core parser change is needed for this visualization.

## Complexity Tracking

No constitution gates were violated.
