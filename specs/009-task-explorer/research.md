# Research: Spec Kit Task Explorer

## Decision 1: Enrich the existing parsed task records

**Decision**: Extend `parseTasks` to retain phase context, explicit story labels, optional task IDs and `[P]` markers, and nested task subsection headings alongside the existing description, completion state, feature, and source reference.

**Rationale**: The project already derives progress from parsed task checkboxes and uses task source references for traceability. Enriching this model avoids a second parser and keeps overview counts consistent with the task page.

**Alternatives considered**:
- Parse `tasks.md` a second time in the UI: rejected because duplicate parsing rules could disagree about checked states, code fences, and source lines.
- Create task IDs or story links when absent: rejected because the viewer must present only authored metadata.

## Decision 2: Treat phase and story headings as grouping context

**Decision**: Recognize explicitly authored headings of the form `## Phase N: ...`; when the phase text contains `User Story N`, retain the story number, optional title, and optional priority as phase context. A `[USn]` label written in the task text is retained separately as an explicit task label. Other checklist items remain visible under an ungrouped phase/story state.

**Rationale**: Spec Kit task plans are organized into phases and user-story sections. The explicit heading structure provides a low-risk grouping signal while supporting flat and customized task files.

**Alternatives considered**:
- Infer phase/story membership from task wording or order: rejected because it would present guesses as authored facts.
- Hide tasks that do not match phase conventions: rejected because custom task lists must remain readable.

## Decision 3: Keep the view global, read-only, and source navigable

**Decision**: Add a top-level Tasks page with feature and completion filters. Every row links to the original task line through the existing source reader; filtering changes only the visible subset.

**Rationale**: This directly addresses the idea's project-wide progress view without creating another task-management system or changing files.

**Alternatives considered**:
- Add controls that update checkboxes: rejected because `tasks.md` remains the source of truth and this increment is a reader.
- Add task analytics or inferred dependencies: rejected because the current scope is to visualize declared work and declared completion only.
