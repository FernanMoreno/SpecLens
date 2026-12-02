# Data Model: Local CLI Preview and Static Export

## ProjectSnapshot

A read-only, one-run view of a selected Spec Kit project.

| Field | Type | Constraints |
|---|---|---|
| `name` | string | Required; trimmed and non-empty; derived from the project directory name. |
| `files` | `ProjectFile[]` | Required and non-empty; contains only recognized documents; order is stable by normalized relative path. A constitution-only project has one file and zero features. |

## ProjectFile

One recognized Markdown file in the project snapshot.

| Field | Type | Constraints |
|---|---|---|
| `path` | string | Required; normalized to `/`; relative to the project root; cannot start with `/` or contain a `..` path segment; must match a supported constitution or feature document path. |
| `content` | string | Required; exact decoded Markdown text; remains inert data and is never executed as HTML or script. |
| `lastModified` | number | Optional; finite non-negative millisecond timestamp from the source file. |

## CLIInvocation

| Field | Type | Constraints |
|---|---|---|
| `command` | `preview \| build \| help \| version` | Required after default-command resolution; unknown values are usage errors. |
| `projectPath` | absolute path | Required after resolving `--project`; defaults to the invocation working directory and must name a readable directory. |
| `port` | integer | Preview only; `0` through `65535`; default `4400`; `0` lets the operating system choose a free port. |
| `outputPath` | absolute path | Build only; defaults to `speclens-site` under the invocation working directory. |

## PreviewSession

| Field | Type | Constraints |
|---|---|---|
| `host` | literal address | Always `127.0.0.1`; never a network-wide bind. |
| `port` | integer | Actual bound port; may differ from the request only when the request was `0`. |
| `snapshot` | `ProjectSnapshot` | Captured once before listening; preview does not write to the source project. |

## StaticPortal

| Field | Type | Constraints |
|---|---|---|
| `outputPath` | absolute path | Created if missing or empty; a non-empty existing directory is rejected. |
| `snapshot` | `ProjectSnapshot` | Embedded in the generated index as escaped JSON. |
| `assets` | allowlisted relative paths | Only the app HTML, JavaScript/CSS, embedded-data helper, sample module, and core parser required by the reader. |

## Supported ProjectFile Paths

- `.specify/memory/constitution.md`
- `constitution.md` when supported by the existing parser
- `specs/<feature>/spec.md`
- `specs/<feature>/plan.md`
- `specs/<feature>/tasks.md`
- `specs/<feature>/research.md`
- `specs/<feature>/data-model.md`
- `specs/<feature>/api-contract.md`

## State and Error Rules

- A project is loadable when at least one supported ProjectFile is present.
- A constitution-only project is valid and produces the existing no-feature empty states.
- A project with no supported ProjectFile cannot start preview or build.
- Read and parse failures stop the invocation before the server starts or output files are written.
- A build never deletes or replaces a non-empty output directory.
