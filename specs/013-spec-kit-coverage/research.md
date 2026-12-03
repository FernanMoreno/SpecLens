# Research: Spec Kit Coverage Explorer

## Decisions

### Checklist semantics

- Discover each feature's `checklists/*.md`; scan checkbox items outside fenced code blocks and retain the current heading plus one-based source line.
- Classify `checklists/requirements.md` as the built-in specification-quality checklist. Other names are reviewer-owned checklists. Checked custom items mean a reviewer accepted a requirements-quality criterion; they do not mean implementation is complete.
- The gate is `passed` only when at least one item is present and all discovered items are checked. Any unchecked item means `open`; no files or no items means `not-evaluated`. No files are edited.
- Rationale: this matches the installed Spec Kit 1.4.5 skills' stated implementation gate and marker ownership.

### Artifact discovery and path safety

- Add `quickstart.md` as a first-class feature document.
- Recursively discover `.md`, `.yaml`, `.yml`, `.json`, and `.proto` files under each feature's `contracts/` directory. Do not follow symbolic links. Keep nested paths intact.
- Discover `.md` files under `checklists/` recursively, also without following links.
- Apply the same path/extension allowlist to CLI snapshots and browser directory loading. Existing `api-contract.md` remains a separate document type and parser.
- Rationale: these formats are source-readable without schema validation or a new parser dependency, and their paths can be constrained by the existing snapshot validation boundary.

### Workflow evidence

- Show a fixed current Spec Kit lifecycle in order: constitution, specify, clarify, plan, checklist, tasks, analyze, implement, converge.
- Parse the local `.specify/workflows/**/workflow.yml` or `.yaml` step list as configured gates/commands, displaying source path and line. The parser supports only the declarative subset used by the local workflow schema (step `id`, `command`, `type`, `verdict_input`, and `message`); unsupported/invalid files are not treated as execution evidence.
- Derive artifact stages from present files, checklist state from checkbox markers, and implementation evidence from task checkboxes. Label task checkboxes as file progress, never as proof that `implement` ran.
- `clarify`, `analyze`, `converge`, and configured gate outcomes are `unrecorded` unless an explicit persisted result format is found. The current workflow definition declares gates but does not persist their verdicts.
- Rationale: Spec Kit's analyze is read-only and command output may be ephemeral; the project contains no run-history artifact that could support a truthful completed state.

### UI integration

- Add distinct User Stories, Checklist, Contracts, and Workflow navigation pages. Reuse the current parsed story and acceptance-scenario model.
- Every checklist item and file opens the existing feature reader at its source path and line. For non-Markdown contract files, show escaped plain text in a source-line-aware code block.
- Empty and partially authored features remain useful and state clearly when no evidence is available.

## Alternatives Considered

- Treating every checked box as implementation completion: rejected because custom checklists are reviewer-owned quality reviews and task checkboxes are not command-run logs.
- Parsing or validating OpenAPI/YAML schemas now: rejected because the requirement is artifact coverage; source text remains readable without claiming validation.
- Persisting command runs in a new SpecLens file: rejected because it would create competing project state and alter the read-only local-first model.
