# Research: Semantic Specification Model

## Decision 1 — Add a package boundary without changing the app stack

**Decision**: Put the pure parser in `packages/core` as an ES module with a `.d.ts` contract. Keep the existing browser application in vanilla JavaScript.

**Rationale**: The dashboard and future CLI can consume the same logic. No build step or runtime dependency is needed, and the module can be tested directly with Node.

**Alternatives considered**:

- Keep parsing in `app.js`: simplest in the short term, but the future CLI would need to duplicate or import browser code.
- Convert the whole app to TypeScript or a monorepo build: useful later, but adds a toolchain before the core API has stabilized.

## Decision 2 — Preserve source text and repeated occurrences

**Decision**: Keep each recognized document's exact JavaScript string, and represent every parseable occurrence even if another item has the same identifier.

**Rationale**: Silent normalization or deduplication can hide what a team actually authored and conflicts with the constitution's source-preservation rule.

**Alternatives considered**:

- Deduplicate requirements by ID: keeps the existing table concise but loses evidence when IDs collide.
- Rewrite or normalize Markdown during parsing: simplifies rendering but risks changing the source representation.

## Decision 3 — Use repository-relative one-based locations

**Decision**: Each extracted requirement, story, and task receives a `source` object containing a project-relative path and a one-based line number. Scan CRLF, LF, and CR line endings without changing the stored raw text. Ignore a UTF-8 BOM only for matching the first line.

**Rationale**: Relative paths work in the browser and in a checked-out repository; line numbers match editors and code review conventions.

**Alternatives considered**:

- Zero-based offsets: natural for JavaScript arrays but less usable for people opening a document.
- Byte offsets: require encoding-aware accounting and do not improve the first reader experience.

## Decision 4 — Keep IDs honest

**Decision**: Requirement IDs are authored source values. Stories expose their source heading and sequence; a convenience `US-###` identifier is marked `idOrigin: "generated"` because Spec Kit headings often provide only an ordinal.

**Rationale**: The UI may show a compact key without suggesting that it was written in the spec.

**Alternatives considered**:

- Treat generated story IDs as authored IDs: misleading when specs use different heading conventions.
- Do not provide a story key: less convenient for navigation and future references.

## Decision 5 — Keep file access outside the core

**Decision**: `parseSpecKitProject` accepts `{ name, files: [{ path, content, lastModified? }] }`. The UI adapter reads browser `File` objects and supplies strings; the core performs no I/O.

**Rationale**: The same API works with browser uploads, CLI filesystem reads, fixtures, and test inputs.

**Alternatives considered**:

- Pass browser `File` objects directly: couples the package to a browser API and makes Node use awkward.
- Read files inside core: couples a reusable parser to a particular runtime.
