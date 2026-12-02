# Semantic Specification Model

**Feature Branch**: `[002-semantic-model]`

**Created**: 2026-12-01

**Status**: Implemented

**Input**: User direction: Continue SpecLens development with the next planned increment, a reusable semantic engine that preserves source locations.

## User Scenarios & Testing

### User Story 1 - Read a project as structured knowledge (Priority: P1)

As a teammate exploring a Spec Kit project, I want its features, documents, requirements, user stories, and tasks represented consistently so that every SpecLens view can use the same interpretation of the project.

**Why this priority**: A shared semantic representation is the foundation for the requirements explorer, reader, dashboard, and future CLI.

**Independent Test**: Load the included example project and verify its features, documents, requirements, stories, and tasks appear in a structured project model while existing overview counts remain unchanged.

**Acceptance Scenarios**:

1. **Given** a project with feature documents under `specs/<feature>/`, **When** SpecLens reads the project, **Then** the model contains each discovered feature and its recognized documents.
2. **Given** a feature specification and task list, **When** SpecLens creates the model, **Then** it exposes the requirement IDs, user stories, and checked or unchecked tasks found in those files.

---

### User Story 2 - Trace an item to its source (Priority: P1)

As a reviewer, I want each extracted requirement, story, and task to point to its source file and line so that I can verify the interpretation against the original text.

**Why this priority**: Source traceability keeps the visual layer trustworthy and lets users return to the Git-owned document that authored each item.

**Independent Test**: For a project containing known requirement, story, and task lines, verify every extracted item has a repository-relative path and the correct one-based line number.

**Acceptance Scenarios**:

1. **Given** a requirement on line 12 of a feature specification, **When** it is extracted, **Then** its source reference reports that relative file path and line 12.
2. **Given** a task list with blank lines and mixed checked states, **When** tasks are extracted, **Then** each task retains its actual source line and completion state.

---

### User Story 3 - Keep original meaning available (Priority: P2)

As a spec author, I want incomplete documents, duplicate identifiers, and sections SpecLens does not recognize to remain available in the model so that parsing never hides or rewrites authored content.

**Why this priority**: Teams use different templates and evolve their specs over time; a reader must preserve the source even when semantic extraction is partial.

**Independent Test**: Load documents with an unknown section, an incomplete story, and a duplicate requirement ID; verify raw document text remains intact and every parseable occurrence remains represented with its own location.

**Acceptance Scenarios**:

1. **Given** a document contains an unrecognized heading, **When** SpecLens builds the model, **Then** the full document text remains available unchanged.
2. **Given** two requirements share an identifier, **When** SpecLens builds the model, **Then** both occurrences remain represented with distinct source locations.

## Edge Cases

- A project has a constitution but no feature specifications.
- A feature has a plan or task list but no `spec.md`.
- A Markdown file has a UTF-8 byte order mark or Windows line endings.
- A requirement, story, or task appears more than once or has incomplete metadata.
- A feature folder contains unknown Markdown documents or unknown sections.
- A selected folder has no files in the recognized Spec Kit layout.

## Requirements

### Functional Requirements

- **FR-001**: SpecLens MUST produce one project model containing project metadata, the constitution when present, and every discovered feature.
- **FR-002**: Each feature MUST retain the text and repository-relative path of every recognized source document.
- **FR-003**: The model MUST expose functional and non-functional requirements, user stories, and checked or unchecked tasks found in the source documents.
- **FR-004**: Every extracted requirement, story, and task MUST include its repository-relative source path and one-based source line.
- **FR-005**: Each extracted item MUST preserve the authored identifier and wording; SpecLens MUST NOT invent semantic content for incomplete or unknown sections.
- **FR-006**: Repeated identifiers MUST remain distinct source occurrences in the model rather than being silently deduplicated.
- **FR-007**: Original Markdown text and unrecognized sections MUST remain readable and unchanged in the model.
- **FR-008**: Existing SpecLens views MUST use the shared model without changing the current visible counts or source documents.
- **FR-009**: Project content MUST be processed locally and MUST NOT be sent to a remote service.

### Key Entities

- **Project**: The selected repository name, constitution, feature collection, and derived semantic items.
- **Feature**: A named product capability with its source folder, description, raw documents, and extracted items.
- **Document**: The original Markdown text and repository-relative path for a recognized Spec Kit document.
- **Requirement**: An authored requirement identifier, wording, type, owning feature, and source reference.
- **User story**: An authored story title, priority, body, owning feature, and source reference.
- **Task**: An authored task description, checked state, owning feature, and source reference.
- **Source reference**: A repository-relative file path and one-based line number.

## Success Criteria

### Measurable Outcomes

- **SC-001**: 100% of requirements, stories, and tasks extracted from the example project include a valid source file and line reference.
- **SC-002**: All feature document text, including unknown sections, remains unchanged and available after model construction.
- **SC-003**: The overview and requirement counts remain the same before and after the shared model is connected to the existing portal.
- **SC-004**: Files using LF or CRLF line endings produce the same semantic items and correct one-based locations.
- **SC-005**: Every parseable duplicate identifier remains visible as a separate item with its own source location.

## Assumptions

- GitHub Spec Kit conventions remain the first supported adapter; other SDD formats are future work.
- Source paths are relative to the selected project root, and line numbers start at 1.
- Recognized document names are `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, and `api-contract.md`.
- SpecLens reads source files and does not edit or rewrite them.
- The example fixture represents the expected first release behavior; unknown Markdown remains available as raw text rather than being discarded.
