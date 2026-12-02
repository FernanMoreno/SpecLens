# Quickstart: Traceability Explorer

## Prerequisites

- Node.js 20 or later.
- A Spec Kit project with feature-local requirement definitions, user stories, and task checklist items.

## Run the application

From the repository root:

```powershell
node server.mjs
```

Open `http://localhost:4400`, then choose **Open project** to select a Spec Kit project folder. The built-in example also demonstrates explicit requirement and story references.

## Review traceability

1. Open **Traceability**.
2. Inspect the relationship cards. Each card identifies its two endpoints and the source line where an ID was mentioned.
3. Choose an endpoint or evidence link to open its source document and highlighted line.
4. Review **Requirements without explicit links** to see requirements that have no direct story or task reference.
5. Add a literal identifier such as `FR-001` to a story section or task item, or `US-001` to a task item, when that direct relationship is intended. Similar wording alone does not create a link.

## Verify behavior in the repository

```powershell
node --test
```

Expected result: all core, application, and local server tests pass. See [the data model](data-model.md) and [the core API contract](contracts/core-api.md) for node fields and exact matching rules.
