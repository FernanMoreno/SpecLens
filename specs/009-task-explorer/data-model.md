# Data Model: Spec Kit Task Explorer

## Task

A read-only record derived from one recognized Markdown checklist item in a feature `tasks.md`.

| Field | Type | Constraints | Meaning |
| --- | --- | --- | --- |
| description | string | Non-empty authored text after the checkbox | Task text as written in the source |
| completed | boolean | `true` only for `[x]` or `[X]`; `false` for `[ ]` | Source-declared completion state |
| feature | string | Existing feature title | Feature containing the task |
| featureSlug | string | Existing feature folder slug | Feature navigation target |
| source | SourceReference | Project-relative path and one-based line | Original checklist item location |
| taskId | string | Optional; only when a leading `Tn`/`Tnnn` token is authored | Authored task ID |
| parallelizable | boolean | Optional; present only when `[P]` is authored | Authored parallel-task marker |
| storyId | string | Optional; exact `USn`, `US-n`, or `US_n` token from a `[USn]` task label | Explicit task-level story label |
| phaseNumber | number | Optional; positive integer from an authored `## Phase N: ...` heading | Phase sequence number |
| phaseTitle | string | Optional; authored phase title after the `Phase N:` prefix | Current phase context |
| phaseStoryNumber | number | Optional; authored `User Story N` phrase inside the phase heading | Story context supplied by the phase heading |
| phaseStoryTitle | string | Optional; text after the story number, excluding priority suffix | Authored phase story title, when available |
| phasePriority | string | Optional; authored `Priority: Pn` suffix | Authored story priority, when present in the phase heading |
| sectionTitle | string | Optional; latest deeper Markdown heading after the phase heading | Subsection such as Tests or Implementation |

## Relationships and parsing rules

- A task belongs to one feature and one `tasks.md` document.
- Task records preserve document order and are shared by project totals and the Tasks page.
- Only checklist items outside fenced code blocks become tasks.
- A recognized phase heading sets context for following tasks until another phase heading or a same-level/ancestor heading closes it.
- Deeper headings update the optional subsection context and remain part of the task document.
- `storyId` comes from an explicit task label. `phaseStoryNumber`, title, and priority come from the explicit phase heading. Neither creates a requirement or story relationship.
- Missing phase or story metadata remains optional and is displayed in a clearly ungrouped group.
