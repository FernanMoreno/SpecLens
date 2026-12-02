# Spec Validation

**Feature Branch**: `[003-spec-validation]`

**Created**: 2026-12-01

**Status**: Implemented

**Input**: User direction: Continue SpecLens development with deterministic validation for duplicate requirement identifiers and broken requirement references.

## User Scenarios & Testing

### User Story 1 - Find duplicate requirement IDs (Priority: P1)

As a tech lead, I want to find requirement identifiers that are defined more than once in the same feature so that I can correct ambiguous traceability.

**Why this priority**: A repeated ID makes it unclear which authored requirement other documents intend to reference.

**Independent Test**: Load one feature with a repeated ID and a second feature that independently uses the same ID; only the repeated definition within the first feature is reported.

**Acceptance Scenarios**:

1. **Given** a feature defines the same requirement identifier on two lines, **When** SpecLens validates the project, **Then** it reports one duplicate issue containing the source locations of both definitions.
2. **Given** two separate features each define `FR-001`, **When** SpecLens validates the project, **Then** that reuse alone produces no duplicate issue.

---

### User Story 2 - Find unresolved requirement references (Priority: P1)

As a reviewer, I want to find references to requirements that are not defined in their feature so that I can repair stale or mistyped links.

**Why this priority**: A reference that points nowhere breaks requirement traceability even when the surrounding Markdown is readable.

**Independent Test**: Add a defined and an undefined requirement token to recognized documents in one feature; verify only the undefined token produces an issue at its exact file and line.

**Acceptance Scenarios**:

1. **Given** a recognized document refers to an identifier defined in that feature's `spec.md`, **When** validation runs, **Then** that reference is resolved.
2. **Given** a recognized document refers to an identifier absent from that feature's `spec.md`, **When** validation runs, **Then** SpecLens reports the unresolved reference with its source location.
3. **Given** a Markdown code fence contains an unknown requirement token, **When** validation runs, **Then** the example token is ignored.

---

### User Story 3 - Review and open a validation issue (Priority: P2)

As a product owner or developer, I want to review validation issues in the Requirements Explorer and open their source document so that I can fix the authored specification.

**Why this priority**: The findings are useful only if people can see where they came from and return to the source.

**Independent Test**: Load a project with one duplicate and one unresolved reference, open the Requirements view, and open each listed source document from its issue row.

**Acceptance Scenarios**:

1. **Given** a project has validation issues, **When** I open Requirements, **Then** I see each issue's kind, identifier, feature, file, and line.
2. **Given** I select an issue, **When** I choose to open its source, **Then** SpecLens opens the owning feature and source document and displays the reported line.
3. **Given** a project has no validation issues, **When** I open Requirements, **Then** the page shows a clear clean state.

## Edge Cases

- The same identifier appears more than twice in a feature.
- A repeated identifier is also referenced from another document in the same feature.
- A reference exists in one feature but only has a definition in a different feature.
- A feature has references but no `spec.md` definitions.
- Requirement tokens use lowercase family letters or an underscore separator.
- A code fence begins and ends with backticks or tildes.
- A recognized document contains several requirement tokens on one line.
- A token appears in an unrecognized file or section.

## Requirements

### Functional Requirements

- **FR-001**: Validation MUST return deterministic, source-located issues without mutating the project model or original documents.
- **FR-002**: Validation MUST detect repeated requirement identifiers within one feature and report their source locations together.
- **FR-003**: Validation MUST treat identifier reuse across different features as valid by itself.
- **FR-004**: Validation MUST inspect requirement references in recognized documents and resolve them only against definitions in the same feature.
- **FR-005**: Validation MUST ignore requirement-like tokens inside fenced code blocks.
- **FR-006**: Identifier comparison MUST be case-insensitive and treat `_` and `-` as equivalent separators while preserving authored IDs in displayed source.
- **FR-007**: Each issue MUST include a stable issue code, identifier, severity, feature, and repository-relative source path and line.
- **FR-008**: The Requirements Explorer MUST show all validation issues and provide an action that opens the reported source document and line.
- **FR-009**: The Requirements Explorer MUST show a clean state when validation returns no issues.
- **FR-010**: Validation MUST process project content locally and MUST NOT edit source files.

### Key Entities

- **Validation issue**: A deterministic finding with a code, severity, identifier, feature, source reference, and related source references when applicable.
- **Requirement definition**: An authored requirement occurrence within one feature's specification.
- **Requirement reference**: A requirement-like identifier token found in a recognized document outside a fenced code block.
- **Feature scope**: The set of recognized documents and requirement definitions belonging to one feature folder.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Every repeated requirement identifier within a feature yields one issue that lists all source definitions.
- **SC-002**: Every unresolved requirement reference outside fenced code yields an issue with the correct file and one-based line.
- **SC-003**: Requirement identifiers reused across features do not create duplicate issues or resolve references across feature boundaries.
- **SC-004**: Every issue shown in the portal opens its source feature document and displays its reported line.
- **SC-005**: Validation leaves the original source text unchanged and produces identical results for identical project models.

## Assumptions

- Requirement IDs are feature-local because separate feature specs can start numbering from `FR-001`.
- A definition is a recognized requirement item extracted from that feature's `spec.md`.
- A reference is a matching ID token found in any recognized feature document outside a fenced code block.
- Recognized document types are `spec`, `plan`, `tasks`, `research`, `data-model`, and `api-contract`.
- IDs compare case-insensitively; underscores and hyphens are equivalent for comparison, but issue output retains the authored spelling.
- This increment adds validation to the semantic core and the Requirements Explorer; CLI commands and automatic source rewriting remain out of scope.
