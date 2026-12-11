# Quickstart: Spec Validation

## Prerequisites

- Node.js 20 or later.
- A local Spec Kit project folder containing `specs/<feature>/spec.md` and any supported feature documents.

## Run the application

From the repository root:

```powershell
pnpm speclens preview --project "C:\path\to\project"
```

Open the local address printed by the CLI and review **Requirements** for the selected project.

## Review validation

1. Open **Requirements**.
2. Review the **Specification validation** panel. A duplicate lists every definition location; an unresolved reference lists the document and line where it occurs.
3. Choose **Open line** to open the corresponding feature document. The reader shows the source path and line, scrolls to the line, and highlights it.
4. If there are no findings, the panel reports that no duplicate IDs or unresolved references were found.

## Verify behavior in the repository

```powershell
node --test
```

Expected result: all core, application, and local server tests pass. See [the data model](data-model.md) and [the core API contract](contracts/core-api.md) for issue fields and matching rules.
