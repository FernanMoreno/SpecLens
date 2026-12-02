# Research: Interactive Data Model Explorer

## Decision 1: Parse a bounded Mermaid ER subset in the shared core

**Decision**: Recognize only Mermaid fenced blocks that contain an `erDiagram` directive in a feature `data-model.md`. Support simple entity declarations, scalar field declarations, and direct relationship declarations with endpoint cardinalities and an optional label. Reject a diagram as unsupported if any non-empty content line in that diagram falls outside the supported grammar.

**Rationale**: The app has no Mermaid runtime dependency. A small deterministic parser keeps the local-first app self-contained and makes its interpretation auditable. Failing closed avoids presenting a partial graph as a complete model.

**Alternatives considered**:
- Add a Mermaid package and render all diagram types: wider capability, but adds a runtime dependency and does not provide entity-level source mapping without additional parsing.
- Infer entities and links from Markdown headings, field tables, or prose: rejected because the source vision requires visualizations to use structured information and distinguishes documented facts from unknown ones.
- Show only the original diagram text: safest but does not deliver a navigable model view.

## Decision 2: Preserve source locations in the model API

**Decision**: Every diagram, entity, attribute, and relationship carries its original project-relative path and one-based source line. The UI uses the existing source reader action.

**Rationale**: This follows the semantic core's source-preserving model and the SpecLens constitution's transparency rule. It avoids a second reader implementation.

**Alternatives considered**:
- Store only document paths and open at the first line: loses the evidence needed to verify each item.
- Copy or normalize Markdown into a second file: creates a competing source of truth.

## Decision 3: Replace illustrative system architecture with source-backed data models

**Decision**: Use the existing Architecture destination for explicitly authored entity models and retain direct links to technical plans as reading context. Do not retain hard-coded Northstar components in views for arbitrary loaded projects.

**Rationale**: The existing sketch presents sample architecture as if it described any loaded project. The feature vision calls for models derived only when sufficient structured input exists.

**Alternatives considered**:
- Keep both the synthetic architecture diagram and the data model: risks implying unsupported facts about the user's project.
- Remove the Architecture navigation item: loses a planned product area.

## Decision 4: Use deterministic native SVG and HTML

**Decision**: Compute a stable three-column node placement from entity source order, draw connectors in SVG, and expose entity / relation source actions as native HTML buttons.

**Rationale**: This fits current architecture, keeps pointer and keyboard interaction reliable, and needs no external renderer. The SVG is decorative; source actions remain normal accessible buttons.

**Alternatives considered**:
- Add a graph framework: unnecessary for the bounded first model view and would expand runtime and bundle requirements.
- Make SVG paths themselves interactive: native browser accessibility support for SVG groups is inconsistent; separate HTML buttons are more robust.
