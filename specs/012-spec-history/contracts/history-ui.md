# History UI Contract

## Entry

- The existing **History** navigation opens a source-backed specification revision timeline.
- History data comes only from the optional `ProjectSnapshot.history` captured by local CLI preview or static export.
- Ordinary browser folder loading and sample mode show an explanation of how to launch the project through the CLI.

## Timeline

- Show newest relevant commits first, with short hash, author, authored date, subject, changed feature/document paths, and whether the commit is a merge.
- Provide feature and supported-document-type filters. A revision remains visible if at least one of its document changes matches both active filters.
- Show an explicit `hasMore` message when the 50-entry window is truncated.
- Distinguish an unavailable history source from a readable repository with no relevant specification commits.

## Comparison

- Selecting a revision displays its recognized document changes against its first parent.
- Render unified diff lines in source order: context lines, additions, and removals are separate escaped text rows. Do not interpret diff text as Markdown or HTML.
- Show before/after paths for additions, deletions, and renames. A merge row labels the first parent as the baseline; an initial commit labels the baseline as empty.
- Offer an **Open current file** action only when the current snapshot has that exact recognized path; the action opens the existing source reader at line 1.
- No action in History writes to a file, changes a repository reference, or contacts a remote.

## Empty and unavailable states

- `unavailable`: explain the reason where safe and provide the `node cli.js preview --project <directory>` command pattern.
- `empty`: say that Git was read successfully but no committed recognized Spec Kit changes were found.
- Missing `history`: explain that folder selection does not provide repository history and provide the CLI command pattern.
- All states leave the rest of the navigation usable.
