# Feature Specification: Spec Kit Task Explorer

**Feature Branch**: `[009-task-explorer]`

**Created**: 2026-12-02

**Status**: Implemented

**Input**: User direction: Continue SpecLens by presenting the implementation tasks already documented by Spec Kit as a visual, navigable project view.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand implementation work by feature and phase (Priority: P1)

As a developer, product owner, or reviewer, I want to inspect tasks from all feature `tasks.md` files in one visual view so that I can understand what the project plans to implement and what its task files say is complete.

**Why this priority**: Task checkboxes already contribute to the project's progress summary, but readers still have to inspect each Markdown document separately to understand the planned work. This directly fulfills SpecLens's goal of visualizing progress already declared in the repository.

**Independent Test**: Open a project with several feature task documents containing phase headings, user-story phases, checked and unchecked tasks, and a flat task list; verify every task appears once in its feature and authored phase/story grouping with its declared completion state.

**Acceptance Scenarios**:

1. **Given** a feature has a `tasks.md` with recognized phase headings and checklist items, **When** I open Tasks, **Then** I see the feature's authored phases and their tasks grouped in source order.
2. **Given** a phase explicitly names a user story or a task explicitly carries a `[USn]` label, **When** I inspect the task group, **Then** the authored story association is visible without inventing relationships for unlabeled tasks.
3. **Given** a task is checked or unchecked in `tasks.md`, **When** I view it, **Then** the same declared status is shown and included in project and feature task totals.
4. **Given** a task has no phase heading or story label, **When** I view it, **Then** it remains visible under an explicit ungrouped state.

---

### User Story 2 - Verify a task in its source (Priority: P1)

As a reviewer, I want to open the original task line from its visual row so that I can verify the exact wording and context in the source document.

**Why this priority**: The task view must remain a visual layer over the existing Spec Kit artifact, with every displayed status traceable to the file that authored it.

**Independent Test**: Activate several task source controls by pointer and keyboard; verify each opens the correct feature's `tasks.md` at the task's one-based line.

**Acceptance Scenarios**:

1. **Given** a task appears in the explorer, **When** I activate its source action by pointer or keyboard, **Then** the feature reader opens that original `tasks.md` line.
2. **Given** task descriptions include IDs, requirement references, story labels, or parallel markers, **When** I inspect a task, **Then** authored metadata is shown only when explicitly present and the original description remains available.

---

### User Story 3 - Focus on the work that matters (Priority: P2)

As a project reader, I want to narrow the task view by feature and completion state so that I can review a manageable slice of the existing plan.

**Why this priority**: A project may contain many feature task files; local filters make the global task view useful without adding another task-management workflow.

**Independent Test**: Filter a multi-feature project to one feature and then to checked or unchecked tasks; verify only matching source tasks remain and each task total reflects the visible filter.

**Acceptance Scenarios**:

1. **Given** multiple features contain tasks, **When** I select one feature, **Then** only tasks from that feature are shown.
2. **Given** checked and unchecked tasks are visible, **When** I choose a completion filter, **Then** the view shows only tasks with the selected authored status.
3. **Given** dark mode or a narrow viewport is active, **When** I navigate and filter tasks by keyboard, **Then** the task text and source controls remain readable and usable without horizontal page overflow.

### Edge Cases

- A project has no recognized feature `tasks.md` documents or has an empty task document.
- A task document has checklist items but no phase headings, task IDs, or user-story labels.
- Phase headings are custom or use a phase number but do not describe a user story.
- A `[USn]` label is written on the task but no corresponding story exists in `spec.md`.
- Checklist-looking text occurs inside a fenced code block.
- A task has no explicit ID or parallel marker.
- A document uses CRLF line endings or a UTF-8 byte order mark.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Tasks view MUST show every checklist task parsed from recognized feature `tasks.md` documents exactly once.
- **FR-002**: The view MUST group tasks by their feature and explicitly authored phase; it MUST expose task story associations only when written in a phase heading or task label.
- **FR-003**: The view MUST display each task's original description and checked/unchecked state without changing the source document.
- **FR-004**: The parser MUST preserve one-based source path and line references for every task shown.
- **FR-005**: Users MUST be able to open the exact task source line with a pointer- and keyboard-accessible control.
- **FR-006**: Explicit task IDs, `[P]` parallel markers, and `[USn]` labels MAY be shown as metadata; SpecLens MUST NOT generate or imply authored task metadata when it is absent.
- **FR-007**: Tasks without an explicit phase or story association MUST remain visible in an ungrouped section.
- **FR-008**: Users MUST be able to filter tasks by feature and by checked/unchecked status; visible counts MUST reflect the active filters.
- **FR-009**: The task view MUST remain read-only, local-first, deterministic, and preserve the original Markdown as the source of truth.
- **FR-010**: Task Explorer MUST remain usable in dark mode and on narrow screens.
- **FR-011**: Task checkboxes inside fenced code blocks MUST NOT be interpreted as authored tasks.

### Key Entities *(include if feature involves data)*

- **Task item**: A checkbox line from a feature `tasks.md`, including its authored description, completion state, optional explicitly authored task metadata, and source reference.
- **Task phase**: An explicitly headed phase in a `tasks.md`; tasks without a phase remain ungrouped.
- **Story association**: A user-story reference explicitly written in a task label or phase heading; it is descriptive and is not required to resolve to a story record.
- **Task filter**: The selected feature scope and completion-state scope used to limit the displayed task rows.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every supported checklist item outside fenced code blocks appears exactly once in the Tasks view with the same checked/unchecked state as its source.
- **SC-002**: Every task with an explicit phase or story association is shown under that authored grouping; tasks without those fields remain visible in an ungrouped state.
- **SC-003**: Every task source action opens the original feature `tasks.md` at the exact one-based line.
- **SC-004**: Feature and completion filters exclude all nonmatching tasks and report counts that match the visible list.
- **SC-005**: The task view remains usable at a 320-pixel viewport width with no horizontal page overflow.

## Assumptions

- Spec Kit or the project author maintains the `tasks.md` checklist; SpecLens visualizes its declared task state and does not check or uncheck tasks.
- Phase groups use the project's authored Markdown headings; user-story associations come from a `User Story N` phase heading or an explicit `[USn]` task label.
- Task IDs and `[P]` markers are optional authored metadata. Documents without them remain fully readable.
- Projects may use flat or customized task lists, so unrecognized grouping text stays available in the source reader and its tasks remain in the ungrouped view.
