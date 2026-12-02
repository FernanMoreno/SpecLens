# Data Model: Git-backed Specification History

All paths are project-relative and use `/` separators. Git history is optional and is captured once for the CLI invocation. It does not replace the current `ProjectSnapshot.files` used by normal readers.

## HistorySnapshot

| Field | Type | Constraints |
|---|---|---|
| `status` | `"available" \| "empty" \| "unavailable"` | Required; `available` requires at least one revision. |
| `reason` | `string \| null` | Human-readable and inert; required for `unavailable`, null otherwise. |
| `limit` | `number` | Exactly the configured maximum of 50 revisions. |
| `hasMore` | `boolean` | True when a 51st relevant revision exists beyond the returned window. |
| `revisions` | `SpecificationRevision[]` | Newest first; empty unless status is `available`; at most `limit` entries. |

## SpecificationRevision

| Field | Type | Constraints |
|---|---|---|
| `hash` | `string` | Full lowercase hexadecimal commit object ID. |
| `shortHash` | `string` | Non-empty display form of the same ID. |
| `parentHash` | `string \| null` | First parent ID; null for an initial commit. |
| `author` | `string` | Commit author name displayed as inert text. |
| `authoredAt` | `string` | Valid ISO-8601 timestamp from commit metadata. |
| `subject` | `string` | First commit-message line, displayed as inert text. |
| `isMerge` | `boolean` | True when the commit has more than one parent. |
| `changes` | `DocumentChange[]` | At least one recognized path per returned revision. |

## DocumentChange

| Field | Type | Constraints |
|---|---|---|
| `status` | `"added" \| "deleted" \| "modified" \| "renamed"` | Required; unsupported/copy statuses are omitted or represented by their add/delete paths. |
| `previousPath` | `string \| null` | Recognized path in the first parent; null for additions and renames into the supported layout. |
| `currentPath` | `string \| null` | Recognized path in the selected commit; null for deletions and renames out of the supported layout. |
| `patch` | `string` | Unified diff text for this document only, limited to supported Spec Kit paths and rendered as inert text. |

## ProjectSnapshot extension

`ProjectSnapshot.history` is optional and contains a `HistorySnapshot`. It is absent for ordinary browser folder loading and sample mode. The snapshot serializer rejects malformed metadata, unknown paths in changes, duplicates, unsupported statuses, and non-string patches. Every non-null path must pass the same supported-document path rules as a project file. A rename from a recognized document to an unsupported path is represented as a deletion of the recognized path; a rename from an unsupported path into the recognized layout is represented as an addition. The unsupported side is never included in the snapshot.

## State transitions

- No Git executable, no repository, or unreadable history → `unavailable`, reason set, no revisions.
- Readable repository with no committed recognized-document changes → `empty`, no revisions, no reason.
- Readable repository with relevant commits → `available`, one to fifty newest revisions, `hasMore` reflects the next relevant revision.
- Selecting a revision changes only History view state; it does not update the repository or current project snapshot.
