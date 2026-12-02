# Research: Visual User Story Cards

## Decision: Reuse the existing Spec Kit story parser and Markdown reader

The project already recognizes `### User Story N - ... (Priority: Pn)` headings, assigns a generated convenience ID, retains full source text and extracts explicit requirement references for traceability. The document reader already renders Markdown with one-based source-line attributes and navigable feature source locations.

**Rationale**: Adding story fields to the shared model and letting the existing reader replace recognized story ranges avoids a second parser or a duplicate source of truth. Existing explicit traceability links can supply requirement chips without inferring relationships.

**Alternatives considered**:
- A separate user-story page: rejected because the product vision centers on the specification reader and context would be split from the source document.
- Generate stories or scenarios when source sections are absent: rejected because SpecLens is a visual layer over Spec Kit, not a specification authoring tool.
- Add a Markdown or diagram dependency: rejected because the supported format is narrow and the application already has a safe renderer and test harness.

## Decision: Structure only explicit complete Given/When/Then groups

Recognize `Acceptance Scenarios` and `Acceptance Criteria` headings inside a recognized story. Pair explicitly authored Given, When, and Then steps in order, preserving each step's source line. Keep incomplete groups and unrelated lines as readable raw notes.

**Rationale**: The source spec remains authoritative and incomplete/custom content must not acquire invented meaning.

**Alternatives considered**:
- Parse Given/When/Then anywhere in a story: rejected because ordinary prose, code samples, or unrelated sections could be misclassified.
- Render partially matched scenarios: rejected because it can imply completeness that the source does not provide.

## Decision: Preserve existing reader behavior outside story cards

Only story ranges in a `spec.md` passed to the reader are replaced. Other documents keep the current Markdown path.

**Rationale**: It limits the change to the requested Spec Kit content and keeps custom sections visible.