# Feature Specification: Spec Kit Coverage Explorer

**Feature Branch**: `013-spec-kit-coverage`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "Implement the three missing Spec Kit areas previously identified: checklists and their gates, feature contracts/ and quickstart.md artifacts, and the visible Spec Kit workflow progression with evidence-backed status."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Review checklists and gates (Priority: P1)

As a Spec Kit user, I want to see every built-in and custom checklist for a feature, its checked and unchecked items, and its gate state, so I can tell what must be reviewed before implementation continues.

**Why this priority**: Spec Kit reads checklist markers as a pre-implementation gate, and SpecLens currently does not collect these files.

**Independent Test**: Load a project with built-in and custom checklist files and verify their items, counts, ownership meaning, gate state, and source locations.

**Acceptance Scenarios**:

1. **Given** a feature with `checklists/requirements.md` and one or more custom checklist Markdown files, **When** the user opens Checklists, **Then** SpecLens lists each checklist and its items with original checked state and source line.
2. **Given** one or more checklist items remain unchecked, **When** the user reviews the feature gate, **Then** the gate is shown as open with the unchecked count and no checklist markers are changed.
3. **Given** all items in all discovered checklist files are checked, **When** the user reviews the feature gate, **Then** it is shown as passed while explaining that checked custom items represent reviewed requirement quality, not completed implementation.
4. **Given** a feature contains no checklist files, **When** the user opens Checklists, **Then** SpecLens reports that no checklist evidence was found instead of reporting a passing gate.

### User Story 2 - Browse user stories (Priority: P2)

As a Spec Kit user, I want a dedicated place to browse the user stories already parsed from feature specifications, so I can read their narratives and acceptance scenarios without first finding each `spec.md`.

**Why this priority**: Stories are already understood by SpecLens, but they are tucked inside the spec reader and lack a direct workspace view.

**Independent Test**: Load multiple features with stories and acceptance scenarios; verify filtering, source links, and empty states in a dedicated User Stories view.

**Acceptance Scenarios**:

1. **Given** features contain parsed user stories, **When** the user opens User Stories, **Then** SpecLens lists each story with its feature, authored title, and priority when present.
2. **Given** a story contains Given/When/Then acceptance scenarios, **When** the user opens the story, **Then** its narrative and scenarios are shown with links to their source lines.
3. **Given** the user selects a feature filter, **When** the list updates, **Then** only stories from that feature are shown.
4. **Given** no stories were detected, **When** the user opens the view, **Then** SpecLens explains that no story headings were found and links users to the feature specs.

### User Story 3 - Explore quickstarts and contracts (Priority: P3)

As a reader, I want `quickstart.md` and files under a feature's `contracts/` folder to appear beside the other Spec Kit artifacts, so I can inspect the integration guidance and technical contracts from the same feature view.

**Why this priority**: These are outputs of the Spec Kit planning flow and are currently absent from SpecLens discovery.

**Independent Test**: Load a feature with a quickstart and nested Markdown, YAML, JSON, or Protocol Buffer contract files; verify that each is listed and opens at its original source path and line.

**Acceptance Scenarios**:

1. **Given** a feature includes `quickstart.md`, **When** the user opens its artifact list, **Then** it is listed and can be read with source line navigation.
2. **Given** a feature contains supported text files under `contracts/`, including nested files, **When** the project is loaded, **Then** every supported file is listed under the correct feature and can be opened as source text.
3. **Given** a path is outside the recognized contract/checklist locations, has an unsupported extension, or is reached only through a symbolic link, **When** the CLI scans the project, **Then** it is excluded from the snapshot.
4. **Given** a feature has both the existing root `api-contract.md` convention and files in `contracts/`, **When** the user explores contracts, **Then** both sources remain independently visible and are not merged or overwritten.

### User Story 4 - Understand workflow evidence (Priority: P4)

As a project reader, I want to see the Spec Kit stages and the repository evidence available for each stage, so I can understand what the project records without confusing a present artifact with proof that a command ran.

**Why this priority**: Spec Kit commands such as analyze and converge can report results without persisting them, so a visual workflow needs honest evidence states rather than guessed completion.

**Independent Test**: Load a project with some artifacts, incomplete checklist markers, and no saved command report; verify stage evidence and that ephemeral results are shown as unrecorded.

**Acceptance Scenarios**:

1. **Given** a project with constitution, spec, plan, checklist, and task files, **When** the user opens Workflow, **Then** SpecLens shows the Spec Kit stages in order and identifies the repository evidence associated with each stage.
2. **Given** a checklist has unchecked items, **When** the workflow gate is shown, **Then** it is marked open and links to the checklist evidence.
3. **Given** no explicit saved result exists for a command whose output is not persisted by Spec Kit, **When** the user opens Workflow, **Then** SpecLens says no result is recorded and does not infer a pass or a command run from neighboring files.
4. **Given** task checkbox markers are present, **When** the implementation stage is shown, **Then** SpecLens describes them as task-file progress evidence and does not claim that the implement command executed.

### Edge Cases

- Checklist files with no checkbox items have no evaluable gate and must not be reported as passed.
- Checklist markers in fenced code examples are not checklist items.
- A project can contain several checklists per feature; a single unchecked item keeps the aggregate gate open.
- Contract paths can be nested and may use either slash style on disk, but emitted source paths use normalized forward slashes.
- A feature can contain a contract or quickstart without a `spec.md`; the artifact must remain discoverable.
- No workflow command-run record is assumed to exist unless an explicit persisted evidence format is later defined.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST discover Markdown checklist files at any depth under each feature's `checklists/` directory, including the built-in `requirements.md` and custom checklists.
- **FR-002**: System MUST extract checklist heading context, checkbox text, checked state, source path, and one-based source line while ignoring fenced code blocks.
- **FR-003**: System MUST calculate per-checklist item totals and an aggregate feature gate; no checklists or zero-item checklists MUST be reported as unevaluated, and any unchecked item MUST keep the gate open.
- **FR-004**: System MUST preserve the distinction between the built-in requirements checklist and reviewer-owned custom checklist semantics, and MUST never change source markers.
- **FR-005**: System MUST discover a feature's `quickstart.md` and supported text files under `contracts/`, including nested files, while excluding unsupported extensions; the CLI MUST not follow symbolic links during discovery.
- **FR-006**: System MUST display quickstart and contract artifacts by feature and allow each artifact to open in a source-aware reader without merging its content with another document.
- **FR-007**: System MUST retain the existing `api-contract.md` document and API operation behavior independently of files in `contracts/`.
- **FR-008**: System MUST present the Spec Kit workflow stages in order with states derived only from detected artifact and checklist evidence.
- **FR-009**: System MUST label command results without a persisted source as unrecorded and MUST NOT infer command execution or successful outcomes from artifact presence or task checkbox state.
- **FR-010**: System MUST provide source paths and line references for interpreted checklist items and opened artifacts.
- **FR-011**: System MUST make checklist, quickstart, contract, and workflow views usable when artifacts are absent or partially authored.
- **FR-012**: System MUST provide a dedicated user-story view that lists parsed stories by feature and exposes source-linked narratives and acceptance scenarios.

### Key Entities *(include if feature involves data)*

- **Checklist**: A built-in or custom checklist file belonging to a feature, with its source and item counts.
- **Checklist item**: A checked or unchecked line in a checklist, with category context and source location.
- **Contract artifact**: A supported text file in a feature's contracts tree, identified by its normalized path and format.
- **Workflow stage**: A Spec Kit lifecycle step whose displayed status and evidence explain what the repository records.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every supported checklist item in a loaded feature appears exactly once with the same checked state and one-based source line.
- **SC-002**: Every supported quickstart and contracts file within the recognized feature path scope appears exactly once and opens with the correct source content.
- **SC-003**: The aggregate checklist gate is open whenever at least one discovered item is unchecked, and is never passed when no checklist item exists.
- **SC-004**: Workflow stages with no persisted result are displayed as unrecorded in every project snapshot, independent of neighboring artifact presence.
- **SC-005**: The full test suite passes, including collection/path-safety, parser, source-navigation, and rendering coverage for the new artifacts.
- **SC-006**: Every parsed user story can be reached from one workspace view, filtered by feature, and opened at its source scenario.

## Assumptions

- The supported `contracts/` text formats for this release are Markdown, YAML, JSON, and Protocol Buffer (`.proto`). Their contents remain source text; SpecLens does not validate their schemas.
- Checklist item semantics follow the installed Spec Kit 1.4.5 skills: `checklists/requirements.md` is the built-in specification-quality checklist, while other checklists are reviewer-owned quality reviews; checked markers are not implementation completion.
- Workflow progress is a read-only summary of local artifacts and explicit saved evidence. This release does not add a command-run log or execute Spec Kit commands.
- Story content is already parsed by SpecLens; the new view surfaces this model without altering story requirements or inventing links.
- The current Spec Kit lifecycle presented is constitution, specify, clarify, plan, checklist, tasks, analyze, implement, converge; stage evidence can be partial or unrecorded.
