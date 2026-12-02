# Feature Specification: Spec Artifact Map

**Feature Branch**: `[010-artifact-coverage]`

**Created**: 2026-12-02

**Status**: Implemented

**Input**: Product direction from the original SpecLens idea: show which specifications and supporting documents exist for each feature, while respecting that optional artifacts vary between projects.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the documents in every feature (Priority: P1)

As a project reader, I want one overview of the Spec Kit document types detected in each feature so I can find where the project's knowledge is recorded.

**Why this priority**: The project overview already summarizes features and counts documents, but does not show which documents those counts represent across the project.

**Independent Test**: Open a project with several features and different supported Markdown files; confirm the map shows one row per feature and the detected document types for each.

**Acceptance Scenarios**:

1. **Given** features have different combinations of supported documents, **When** I view the document map, **Then** each feature shows the same present and absent types as the project model.
2. **Given** a feature has a recognized document such as `research.md` or `api-contract.md`, **When** I inspect that feature, **Then** the corresponding artifact is visibly marked as present.

---

### User Story 2 - Open a document from the map (Priority: P1)

As a developer or stakeholder, I want to open a detected document from its feature row so I can move from the overview to the original specification.

**Why this priority**: A document inventory is useful only if it provides a direct path into the source-backed reader already present in SpecLens.

**Independent Test**: Activate each present document control in a multi-feature fixture and confirm the reader opens the matching feature and document.

**Acceptance Scenarios**:

1. **Given** a document is present in a feature, **When** I activate its control, **Then** the feature reader opens that document.
2. **Given** an artifact type is absent, **When** I inspect its status, **Then** it is non-interactive and does not navigate to a fabricated document.

---

### User Story 3 - Understand absence without a false quality judgment (Priority: P2)

As a project reader, I want absent artifacts to be shown neutrally so I can distinguish what the workspace contains without being told that optional documents are errors.

**Why this priority**: Spec Kit projects choose which supporting documents they keep. Treating every absent type as a defect would misrepresent the source.

**Independent Test**: Open a feature with only `spec.md`; verify supporting document types are described as not detected, with no error state, completion score, or claim that the feature is incomplete.

**Acceptance Scenarios**:

1. **Given** a feature lacks optional document types, **When** I view the map, **Then** absence uses neutral wording and no failure or completeness score is shown.
2. **Given** a project has no recognized feature documents, **When** I view the overview, **Then** the map shows a clear empty state.

### Edge Cases

- A recognized feature has only one supported document type.
- Some document types are absent from every feature in the project.
- The project contains no recognized features.
- A project has many features and the viewport is narrow.
- A supported document name has no corresponding source reader tab because the model lacks that file.
- A feature has no authored `spec.md` but has another recognized artifact.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The overview MUST show one document inventory entry for each recognized feature.
- **FR-002**: The map MUST distinguish the currently supported SpecLens document types: specification, technical plan, tasks, research, data model, and API contract.
- **FR-003**: A present artifact MUST be represented by an accessible control that opens that feature's matching document in the existing reader.
- **FR-004**: An absent artifact MUST be shown with neutral wording and MUST NOT be represented as an error, a failed requirement, or an incomplete-feature score.
- **FR-005**: An absent artifact MUST NOT expose a navigation control or fabricated source location.
- **FR-006**: The map MUST show a clear empty state when no recognized features are loaded.
- **FR-007**: The map MUST remain readable in dark mode and usable with keyboard navigation at 320 pixels without page-level horizontal overflow, including after opening a mapped document.
- **FR-008**: The inventory MUST be derived from recognized feature documents already present in the project model; it MUST NOT modify, copy, or infer document contents.
- **FR-009**: The map MUST explain that absence of a supported artifact does not imply a Spec Kit error.

### Key Entities *(include if feature involves data)*

- **Feature document status**: A supported document type and the feature for which the project model either contains or does not contain that source document.
- **Document map**: A read-only overview of those statuses across the recognized features in the current project.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every recognized feature appears once and shows the presence status of each supported document type.
- **SC-002**: Every present artifact control opens the matching feature and document; no absent artifact has an active control.
- **SC-003**: Readers see neutral wording for absent optional artifacts, with no inferred error or completeness judgment.
- **SC-004**: At a 320-pixel viewport width, the overview and an opened feature reader have no page-level horizontal overflow, and each artifact label remains understandable.
- **SC-005**: A project with no recognized features produces an explicit empty state rather than a blank section.

## Assumptions

- The document map lives on Project Overview and supplements the existing feature and document readers.
- The supported document list matches the document types SpecLens currently recognizes; this view does not claim to inventory arbitrary Markdown files.
- `spec.md` is displayed with the same neutral presence/absence treatment as the supported companion documents; the map does not score a feature's readiness.
- Clicking an available artifact uses the existing feature reader and preserves Markdown as the source of truth.
