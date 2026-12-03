# Data Model: Spec Kit Coverage Explorer

## Document

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| type | DocumentType | Existing document types plus `quickstart`, `checklist`, `contract` | Recognized relative path |
| path | string | Normalized relative path; allowlisted; no symlink traversal | Project snapshot |
| content | string | Original decoded source text | Project file |
| lastModified | number? | Non-negative file timestamp when available | Project file metadata |

## Checklist

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| feature | string | Feature name | Feature folder/spec |
| featureSlug | string | Folder name | Source path |
| kind | `builtin` \| `custom` | `builtin` only for `checklists/requirements.md` | Source path |
| path | string | Feature-relative normalized source path | Source path |
| title | string | First heading or filename fallback | Source file |
| total | integer | Non-negative checkbox item count | Parsed source |
| checked | integer | 0 through total | Parsed source |
| unchecked | integer | `total - checked` | Parsed source |
| gate | `passed` \| `open` \| `not-evaluated` | Empty lists are not passed | Parsed source |
| items | ChecklistItem[] | Source order | Parsed source |

## ChecklistItem

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| text | string | Checkbox text retained, including authored ID | Source line |
| checked | boolean | `[x]` or `[X]` only | Source line |
| section | string? | Latest Markdown heading | Source heading |
| source | SourceReference | One-based line and path | Source line |

## ContractArtifact

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| feature | string | Feature name | Feature folder/spec |
| featureSlug | string | Folder name | Source path |
| path | string | Under `specs/<feature>/contracts/`, normalized | Source path |
| format | `markdown` \| `yaml` \| `json` \| `protobuf` | Allowlisted extension mapping | File extension |
| content | string | Original decoded source text | Project file |

## WorkflowStage

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| id | string | Stable Spec Kit stage identifier | Spec Kit lifecycle |
| label | string | Display label | Spec Kit lifecycle |
| kind | `artifact` \| `gate` \| `command` | Descriptive category | Lifecycle/config |
| state | `present` \| `open` \| `not-found` \| `not-evaluated` \| `unrecorded` \| `progress` | Evidence-backed; no command run inferred | Source artifacts |
| detail | string | Concise status and evidence explanation | Derived rule |
| sources | SourceReference[] | Present when a source artifact exists | Project files |

## UserStoryExplorerEntry

This view reuses the existing `UserStory` record from `packages/core/index.js`; it does not create story IDs or requirement links. It exposes the story's feature, authored heading/title, optional priority, narrative, acceptance scenarios, and source references already parsed from `spec.md`.

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| featureSlug | string | Existing feature folder name | Story source path |
| title | string | Authored title | Story heading |
| priority | string? | Authored priority when present | Story heading |
| narrative | string | Authored text | Story source lines |
| acceptanceScenarios | AcceptanceScenario[] | Only complete parsed Given/When/Then scenarios | Story source lines |
| source | SourceReference | One-based line and path | Story heading |

## ConfiguredWorkflowStep

| Field | Type | Constraints | Source |
| --- | --- | --- | --- |
| id | string | Authored workflow step ID | workflow YAML line |
| kind | `command` \| `gate` | Gate when `type: gate`; otherwise command | workflow YAML |
| command | string? | Authored command name | workflow YAML |
| verdictInput | string? | Authored gate input key | workflow YAML |
| message | string? | Authored review prompt | workflow YAML |
| source | SourceReference | One-based line for step ID | workflow YAML |
| outcome | `unrecorded` | No run log in current project | No persisted verdict |
