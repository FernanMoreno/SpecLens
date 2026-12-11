# Quickstart: Git-backed Specification History

Prerequisites: Node.js 20 or later. Git is optional for the SpecLens reader but required to show repository history. The project is local; no remote connection is used.

Install the local `speclens` package command once from the SpecLens repository root with `npm install --global .`; details are in the [CLI quickstart](../011-cli-preview-export/quickstart.md).

## Preview a project with history

From a project directory, or from another directory with `--project`:

```powershell
speclens preview --project "C:\work\my-project"
```

Open the printed local URL and choose **History**. The timeline shows the newest 50 commits that change the recognized constitution or `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, or `api-contract.md` directly under `specs/<feature>/`. Code-only commits do not appear. Use the feature and document filters, then select a row to inspect each document patch against the first parent. A merge uses its first parent; an initial commit uses an empty baseline.

## Build a portable history portal

```powershell
speclens build --project "C:\work\my-project" --out ".\speclens-site"
```

Serve the output directory using any static web server. The History timeline and included patches are embedded in the snapshot and work without the original checkout or Git. The capture is bounded to the newest 50 matching revisions. As with other exports, the output directory must be new or empty.

## Verify unavailable and empty states

- Run preview with a folder outside a Git repository; History should explain that Git data is unavailable while Overview and readers still work.
- Run preview with a repository whose commits do not change recognized Spec Kit files; History should show the specific no-relevant-history state.
- Keep an uncommitted edit to a recognized Markdown document; it should remain visible in the ordinary reader but must not appear as a committed revision.
- Compare the repository index and references before and after preview/build; both must be unchanged.
- History is a startup/build snapshot. Restart preview or rebuild the static portal to pick up newer commits.

## Automated validation

```powershell
node --test tests/git-history.test.js tests/cli.test.js tests/app.test.js
node --test
```

The temporary Git fixture tests cover code-only commits, changed/added/deleted/renamed documents, merge/root commits, path filters, dirty working trees, non-repository folders, safe diff rendering, and static snapshot portability.
