# Feature Specification: Git-backed Specification History

**Feature Branch**: `[012-spec-history]`

**Created**: 2026-12-02

**Status**: Implemented

**Input**: Product vision from the original SpecLens proposal: make specification changes easy to contextualize by showing a visual history of project revisions and their document-level differences.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse specification history (Priority: P1)

As a developer or product teammate, I want to see a timeline of project revisions that changed Spec Kit documents so I can understand when the documented scope evolved.

**Why this priority**: The History view already exists as a placeholder, and the original idea calls out specification evolution as a core product difference. A useful timeline is the entry point for every comparison.

**Independent Test**: Provide a local project with commits that change recognized Spec Kit files and commits that change only code; verify the timeline contains the relevant specification revisions and omits the code-only revisions.

**Acceptance Scenarios**:

1. **Given** a local project with recognized Spec Kit documents and relevant commits, **When** I open History, **Then** I see the latest relevant revisions with their date, author, message, feature, and changed document paths.
2. **Given** a commit changes only source code or unrelated documentation, **When** I browse History, **Then** that commit is not shown as a specification revision.
3. **Given** the timeline contains revisions from several features and document types, **When** I filter by feature or document type, **Then** only matching revisions and document changes remain visible.
4. **Given** the repository has more than the displayed history limit, **When** I open History, **Then** the newest relevant revisions appear first and the view explains that older revisions are not included.

---

### User Story 2 - Compare a specification revision (Priority: P1)

As a reviewer, I want to inspect how a recognized document changed in a selected revision so I can verify what the specification says before and after that change.

**Why this priority**: A list of commits alone does not explain how the documented behavior changed. A readable comparison turns repository history into specification history.

**Independent Test**: Select a revision that adds, edits, deletes, or renames a recognized document; verify the comparison shows the exact changed content against that revision's first parent and identifies the affected paths.

**Acceptance Scenarios**:

1. **Given** I select a revision that modifies a recognized document, **When** I open its comparison, **Then** I can read added and removed lines in context and see the original document path.
2. **Given** a revision adds or deletes a recognized document, **When** I compare it, **Then** the missing side is represented as an empty document and the change is still readable.
3. **Given** a revision renames a recognized document, **When** I compare it, **Then** the previous and current paths are both shown and the content difference remains available.
4. **Given** I open a changed document from the comparison, **When** the current working tree contains that document, **Then** SpecLens can open its current version in the existing source reader without changing it.
5. **Given** local history is available when I build a static portal, **When** I serve that portal without the original checkout, **Then** the same revision timeline and comparisons remain readable.

---

### User Story 3 - Understand when history is unavailable (Priority: P2)

As a user of a project without usable specification history, I want a clear explanation so I can continue using the rest of SpecLens without mistaking missing history for a project error.

**Why this priority**: SpecLens also supports browser-loaded folders and projects with incomplete artifacts. History must explain its limits without blocking current-spec reading.

**Independent Test**: Open a project outside a Git repository, a repository with no committed recognized documents, and a project with only working-tree changes; verify each state has a clear message and the other views remain available.

**Acceptance Scenarios**:

1. **Given** the project is not inside a Git repository or Git history cannot be read, **When** I open History, **Then** I see how to start a local preview with history and the rest of the project remains readable.
2. **Given** the repository has no commits that changed recognized documents, **When** I open History, **Then** I see a specific empty state rather than a failure.
3. **Given** recognized files have uncommitted changes, **When** I browse committed history, **Then** the History view states that it shows committed revisions and does not present the working tree as a commit.
4. **Given** I preview or export history, **When** I inspect the source project afterward, **Then** its documents, index, and references are unchanged and no remote service has been contacted.
5. **Given** a commit message or specification line contains markup-like text or command-like instructions, **When** I browse or compare it, **Then** SpecLens displays it as inert text.

### Edge Cases

- The repository has an initial commit with no parent.
- The selected revision is a merge commit; its comparison uses the first parent and says so.
- A recognized file is added, deleted, renamed, or moved outside the recognized layout.
- A commit changes both recognized documents and unrelated files; only recognized document changes appear in the comparison.
- The selected document does not exist in the current working tree.
- The repository has no recognized documents, is shallow, or has fewer revisions than the display limit.
- Git is unavailable, the current folder is not in a repository, or history cannot be read.
- A browser-loaded project has no local Git context, while CLI preview or static export does.
- Commit messages or file content contain markup-like text and unusual Unicode characters.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: History MUST show a newest-first timeline of local repository revisions that changed recognized Spec Kit documents.
- **FR-002**: The timeline MUST show each revision's short identifier, author, date, message, and the recognized document paths changed by that revision.
- **FR-003**: History MUST omit revisions that change only code or files outside the supported Spec Kit document layout.
- **FR-004**: A user MUST be able to filter the timeline by feature and supported document type.
- **FR-005**: The timeline MUST limit its initial result to the 50 newest relevant revisions and state when older history is outside the displayed window.
- **FR-006**: A user MUST be able to inspect a selected revision's recognized-document changes against its first parent.
- **FR-007**: A comparison MUST identify added, removed, and changed lines in readable context and preserve the before/after paths for additions, deletions, and renames.
- **FR-008**: A comparison MUST include only recognized Spec Kit documents, even when the same revision also changes code or unrelated files.
- **FR-009**: An initial commit MUST compare against an empty document; a merge commit MUST identify that its first parent is the comparison baseline.
- **FR-010**: Where the changed document exists in the current project snapshot, users MUST be able to open that current file in the existing source reader.
- **FR-011**: History MUST distinguish committed revisions from staged and unstaged working-tree changes; it MUST NOT label uncommitted content as a commit.
- **FR-012**: When Git history is absent or unavailable, History MUST show an actionable, non-blocking empty state and keep all other project views usable.
- **FR-013**: History MUST treat commit messages and specification content as data, and MUST NOT execute authored markup or commands.
- **FR-014**: Reading history MUST NOT write to the source repository, change its index or refs, or contact a remote service.
- **FR-015**: The History view MUST explain when history is available only through the local CLI and is absent from browser-loaded projects.
- **FR-016**: Static exports built with available local history MUST retain the timeline and comparisons without requiring the original checkout or a backend service.

### Key Entities *(include if feature involves data)*

- **Specification revision**: A committed project state that changes one or more recognized Spec Kit documents; includes commit metadata and supported file changes.
- **Document change**: The before/after path, status, and text delta for a recognized document in one revision.
- **History window**: The bounded newest-first set of specification revisions available to the History view.
- **Project snapshot**: The current recognized documents used by existing SpecLens views and by links from a comparison to current source.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a repository with relevant history, a user can identify the latest change to a selected feature's specification in under 30 seconds.
- **SC-002**: All displayed revisions correspond to at least one recognized Spec Kit document change; code-only revisions never appear.
- **SC-003**: Every displayed document change can be opened as a before/after comparison with paths and added/removed content visible.
- **SC-004**: Users can distinguish a repository with no relevant committed history from a project that failed to load, while current Overview, Features, and reader views remain usable.
- **SC-005**: Preview and static export show the same available local history without modifying repository content or requiring an external service.

## Assumptions

- History follows commits reachable from the repository's current `HEAD`; it does not search remote repositories or every local branch.
- A commit is compared with its first parent; the initial commit is compared with an empty state.
- The displayed history window contains at most the 50 newest revisions that affect recognized documents.
- Recognized documents are the SpecLens-supported constitution and feature artifacts already listed in its project reader.
- Git history is collected by local CLI preview or static export. A browser folder selection alone cannot provide repository history.
- Uncommitted working-tree content remains visible in the ordinary project reader but is not included in committed comparisons.
- Older history can be added to a later page of work if users need a larger browsing window.
