# Contract: Task Explorer

## Inputs

- Existing `project.tasks` records parsed from recognized feature `tasks.md` documents.
- The selected feature scope and completion-state filter.
- Existing feature names and source-navigation state.

## Grouping

- Group tasks by feature in project order.
- Group by an explicitly authored `## Phase N: ...` heading when one is present.
- Within a phase, group under an explicitly authored `User Story N` context when present; retain an explicit `[USn]` task label on the row.
- If a task has no phase or story context, display it under a named ungrouped group. Do not infer a missing story association.
- A task ID or parallel marker is shown only when authored in the checkbox text.

## Filters and counts

- Feature scope options are `All features` plus each discovered feature.
- Completion filter options are `All tasks`, `Open`, and `Complete`.
- Visible total and completion counts reflect the active filters; the unfiltered project total remains available in the header.
- Empty projects and filter results show a clear empty state.

## Task row and source action

- Show a checked/unchecked icon, exact authored description, optional explicit task ID/story/parallel metadata, and source line action.
- Source action is a native keyboard-accessible button that opens the feature `tasks.md` at the item's one-based source line.
- No interaction checks or unchecks a task or edits a source file.

## Preservation and accessibility

- The original `tasks.md` reader remains available from each feature.
- Flat task documents remain visible under an ungrouped state.
- Checklist-looking examples in fenced code blocks are excluded by the core parser.
- The Tasks page remains usable in dark mode and on narrow screens without horizontal page overflow.
