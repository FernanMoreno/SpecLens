# Quickstart: Spec Kit Coverage Explorer

## Run the application

From the SpecLens repository root:

```powershell
npm test
node cli.js preview --project .
```

Open the loopback URL printed by the CLI. The app reads the project locally and remains read-only.

## Browse user stories

Open **User Stories** from the workspace menu, choose a feature filter, and use each scenario's source link to return to the exact lines in its `spec.md`.

## Exercise checklist coverage

Add Markdown files under `specs/<feature>/checklists/`. Use `- [ ]` for open items and `- [x]` or `- [X]` for reviewed items. Open **Checklists** to inspect item counts, gate state, source locations, and the distinction between the built-in requirements checklist and custom reviewer-owned lists.

## Exercise quickstart and contract coverage

Add `specs/<feature>/quickstart.md` and text contracts with `.md`, `.yaml`, `.yml`, `.json`, or `.proto` extensions below `specs/<feature>/contracts/`. Open **Contracts** to select an artifact, then follow its source link into the feature reader.

## Exercise workflow evidence

Open **Workflow**. Present constitution/spec/plan/tasks artifacts and checklist marker state are shown as repository evidence. The configured workflow file may declare commands and review gates; those definitions are visible, while their outcomes remain **Unrecorded** unless a separate persisted result exists. `analyze` and `converge` results are not inferred from other files.

## Safety behavior

Unsupported paths and extensions are ignored, symlink entries are not followed, and no source marker or project file is modified.
