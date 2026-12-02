# Traceability Explorer

**Feature Branch**: `[004-traceability-explorer]`

**Created**: 2026-12-01

**Status**: Implemented

**Input**: User direction: Continue SpecLens with Visual Intelligence by showing only traceability between requirements, user stories, and tasks that is explicitly present in feature documents.

## User Scenarios & Testing

### User Story 1 - Follow requirement references (Priority: P1)

As a reviewer, I want to see a requirement connected to a user story or task when that document explicitly names the requirement ID so that I can inspect authored traceability without guessing.

**Why this priority**: Direct links help teams understand what a requirement supports and where work for it is recorded.

**Independent Test**: Load a feature with a requirement ID mentioned in a story and in a task. Both links appear with the source lines containing those mentions.

**Acceptance Scenarios**:

1. **Given** a user story body mentions a uniquely defined requirement ID in its feature, **When** SpecLens builds traceability, **Then** it returns a story-to-requirement link with the mention's source line.
2. **Given** a task checklist item mentions a uniquely defined requirement ID in its feature, **When** SpecLens builds traceability, **Then** it returns a task-to-requirement link with the task line as evidence.
3. **Given** the same requirement ID appears in a different feature, **When** a story or task mentions it, **Then** no cross-feature link is created.

---

### User Story 2 - Connect a task to its story (Priority: P1)

As a product owner, I want a task to connect to a user story when its checklist text names that story's ID so that I can follow implementation steps back to an authored journey.

**Why this priority**: A direct task-to-story link makes declared implementation scope easier to review.

**Independent Test**: Load a feature where one task names a user story ID and a second task does not; only the named task is connected to that story.

**Acceptance Scenarios**:

1. **Given** a task mentions a user story identifier that uniquely identifies a story in the same feature, **When** SpecLens builds traceability, **Then** it returns a story-to-task link with the task line as evidence.
2. **Given** a task mentions a story ID that exists only in another feature or does not exist, **When** SpecLens builds traceability, **Then** it creates no story link.
3. **Given** an identifier appears only inside a fenced code example, **When** SpecLens builds traceability, **Then** no link is created from that example.

---

### User Story 3 - Review linked and unlinked requirements (Priority: P2)

As a developer or analyst, I want a visual traceability view that distinguishes documented links from requirements without direct links and lets me open the evidence so that I can review coverage without implied relationships.

**Why this priority**: Links are only trustworthy when their source is visible and missing links are clearly identified.

**Independent Test**: Load a project with explicit links and an unlinked requirement, open Traceability, and verify every link shows its endpoint types and evidence location while the unlinked requirement is shown separately.

**Acceptance Scenarios**:

1. **Given** a project contains explicit links, **When** I open Traceability, **Then** each link shows its feature, endpoint types and labels, reference identifier, and evidence file and line.
2. **Given** a project contains requirements with no direct story or task references, **When** I open Traceability, **Then** each is listed as having no explicit links.
3. **Given** I open an endpoint or evidence location, **When** the source reader opens, **Then** it displays the owning feature document and the reported line.
4. **Given** no explicit links exist, **When** I open Traceability, **Then** SpecLens explains that it found no authored links and does not invent any.

## Edge Cases

- A requirement ID is defined more than once in one feature.
- A requirement reference is unresolved or exists only in another feature.
- A task references a story ID with different letter case, separator, or zero padding.
- The same link is mentioned on multiple source lines.
- A user story or task example appears inside a fenced block.
- A feature has no user stories, no tasks, or no requirements.
- A feature contains no explicit links, or some requirements have no links.

## Requirements

### Functional Requirements

- **FR-001**: SpecLens MUST produce deterministic traceability links from explicit identifier mentions in recognized user story bodies and task checklist items.
- **FR-002**: A user story MUST link to a requirement only when its own authored section mentions a uniquely defined requirement ID in the same feature.
- **FR-003**: A task MUST link to a requirement only when its checklist item mentions a uniquely defined requirement ID in the same feature.
- **FR-004**: A task MUST link to a user story only when its checklist item explicitly mentions that story's identifier in the same feature.
- **FR-005**: Requirement identifiers MUST compare case-insensitively with hyphens and underscores treated as equivalent; story references MUST match a generated story sequence within the same feature regardless of separator and zero padding.
- **FR-006**: SpecLens MUST NOT create links using text similarity, section proximity, requirement order, task completion state, or transitive connections.
- **FR-007**: SpecLens MUST ignore identifier mentions inside fenced code blocks and files outside the supported feature document layout.
- **FR-008**: Every link MUST retain both endpoint identities, the explicitly mentioned identifier, the feature, and the repository-relative source path and one-based line containing the evidence.
- **FR-009**: The Traceability view MUST show explicit links and requirements with no direct story or task links as separate states.
- **FR-010**: Users MUST be able to open the source line for each link endpoint and evidence location.
- **FR-011**: Traceability MUST be processed locally and MUST NOT edit source files.

### Key Entities

- **Traceability endpoint**: A requirement, user story, or task with its feature-local identity, display label, and source location.
- **Explicit link**: A reference relationship between two endpoints, backed by an identifier token authored in a recognized source document and its source location.
- **Unlinked requirement**: A uniquely or multiply defined requirement occurrence with no direct explicit story or task link.
- **Evidence location**: The repository-relative file and one-based line where the identifier mention is authored.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Every explicit requirement mention in a parsed story or task produces a link when and only when it resolves uniquely within that feature.
- **SC-002**: Every task that explicitly names a same-feature story ID produces a task-to-story link, and unmentioned tasks produce none.
- **SC-003**: No cross-feature, similarity-based, proximity-based, transitive, or fenced-code-only relationships appear in the link list.
- **SC-004**: Every displayed link opens its evidence line and both endpoint source locations.
- **SC-005**: Every requirement without direct story or task links appears in the unlinked state, including in projects with zero links.
- **SC-006**: Identical project models produce identical links, and source documents remain unchanged.

## Assumptions

- Requirement definitions follow the supported requirement-item syntax in each feature's `spec.md`.
- User story bodies are the content of each parsed story section in `spec.md`; the story heading itself supplies the generated story key.
- Task references are read from individual checklist items in the feature's `tasks.md`.
- Requirement targets must be uniquely defined. Duplicate definitions are already reported by SpecLens validation and are not linked to arbitrarily.
- Story references accept the generated `US-###` identifier with case-insensitive matching, equivalent hyphen/underscore separators, and insignificant leading zero padding.
- Unresolved references remain visible in validation but do not become traceability links.
- Relationships are feature-local and only direct authored references are displayed.
