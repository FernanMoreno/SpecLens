# Research: Git-backed Specification History

## Decision 1: Collect history only through the local CLI

**Decision**: The CLI gathers optional Git history for both preview and static export. Browser folder selection and the sample-only server show a clear unavailable state because the browser cannot safely inspect a local repository's object database.

**Rationale**: This preserves the current browser permission model, keeps history local, and gives preview and static hosting the same snapshot source.

**Alternatives considered**:
- Ask the browser to select `.git`: rejected because browsers cannot read hidden/internal repository objects consistently and repository data must not depend on broad file selection.
- Require a Git server or hosted provider: rejected because the proposal is local-first and Git is already the source of truth.

## Decision 2: Filter by the existing Spec Kit document allowlist

**Decision**: A revision is relevant only when it changes the recognized constitution or an immediate child document under `specs/<feature>/` whose basename is one of `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, or `api-contract.md`. Exclude code-only and unrelated-document commits.

**Rationale**: The History view should describe changes to the specification knowledge SpecLens already understands. Reusing the same allowlist prevents the History view from claiming support for arbitrary Markdown.

**Alternatives considered**:
- Show every Git commit: rejected because most code-only changes do not explain specification evolution.
- Treat every Markdown file as a specification: rejected because it disagrees with SpecLens's reader contract and would include unrelated project documentation.

## Decision 3: Compare a revision to its first parent and bound the timeline

**Decision**: Show up to the 50 newest relevant commits reachable from the selected repository's `HEAD`. Each patch compares that commit to its first parent; the root commit compares against an empty state. Merge rows identify the first-parent baseline, and the UI notes when more relevant history exists beyond the window.

**Rationale**: This gives one deterministic, reviewable change set for ordinary and merge commits without introducing branch-pair selection. A bounded history keeps preview and static export payloads practical.

**Alternatives considered**:
- Compare merge commits to every parent: rejected because it creates multiple patch meanings for one row.
- Fetch all refs or remote branches: rejected because it can disclose or change remote state and is not needed to explain the checked-out project.
- Load unlimited history: rejected because snapshots and static exports could grow without a predictable bound.

## Decision 4: Use Git as a read-only data source and disable external diff helpers

**Decision**: Invoke built-in Git commands with an argument array and no shell. Disable external diff and text-conversion helpers, request NUL-delimited paths, and never invoke commands that update the index, refs, working tree, submodules, or remote state. A missing Git binary, non-repository, shallow history, or unreadable history produces an unavailable/empty state instead of failing project loading.

**Rationale**: Repositories can contain local Git configuration and paths with spaces or Unicode. Avoiding a shell and external helpers keeps file names as arguments, prevents content from being handed to arbitrary diff programs, and preserves local source state.

**Alternatives considered**:
- Construct a shell command string: rejected because project paths and file names are user-controlled.
- Call `git difftool` or honor configured textconv/external diff: rejected because those mechanisms can run external programs.
- Make Git mandatory: rejected because SpecLens can be used on extracted folders, browser-selected directories, or systems without Git.

## Decision 5: Embed exact unified patches in the shared project snapshot

**Decision**: Include commit metadata, recognized changed paths/statuses, and a unified text patch with a small context window in the optional history snapshot. Validate all paths and fields before embedding the JSON; render each diff line as escaped text with added/removed/context styling. Static exports include this snapshot so History works without the repository.

**Rationale**: A complete patch is source evidence, is easier to review than a guessed semantic summary, and can be served by the current read-only architecture without a new endpoint or runtime backend.

**Alternatives considered**:
- Store only aggregate change counts: rejected because users cannot verify the change.
- Store full before/after copies of every revision: rejected because repeated content makes the snapshot unnecessarily large.
- Parse patches as Markdown or HTML: rejected because source text must remain inert and line-accurate.

## Decision 6: Keep availability states explicit

**Decision**: The optional snapshot distinguishes available history, a readable repository with no relevant commits, and unavailable history with a short reason. The History page explains that browser-selected projects do not include Git data and links users to the local CLI preview/build instructions.

**Rationale**: A missing history source is not a failure of the current project reader and must not be confused with an empty specification.

**Alternatives considered**:
- Silently show no rows: rejected because it gives no explanation.
- Fail the whole preview/build without Git: rejected because Git is optional and ordinary SpecLens views must remain usable.
