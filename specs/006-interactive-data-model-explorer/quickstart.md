# Quickstart: Interactive Data Model Explorer

## Prerequisites

- Node.js 20 or newer.
- The repository root as the current directory.

## Automated validation

```powershell
node --test
```

Expected result: all core parser, app, and server tests pass.

## Browser walkthrough

1. Start the local app with `node server.mjs`.
2. Open `http://localhost:4400` and select **Architecture**.
3. Keep **Authentication** selected and confirm the model shows `ACCOUNT`, `SESSION`, the declared attributes, and the explicit `has` relationship with its cardinalities.
4. Activate an entity and then the relationship with a keyboard or pointer. Confirm the source reader opens `data-model.md` at the corresponding line.
5. Select **All features** and confirm models remain grouped by feature.
6. Select a feature without a data model and confirm the empty state and its source behavior.
7. Set the viewport to 320 CSS pixels and confirm entity and relationship labels/actions remain reachable through horizontal scrolling.
8. Add an unsupported non-empty line to an `erDiagram` block in a temporary project copy; reload it and confirm the diagram is reported as unsupported without showing a partial graph.

The walkthrough uses only local files and does not change the workspace specifications.
