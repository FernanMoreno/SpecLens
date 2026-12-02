# Quickstart: Interactive Traceability Graph

## Prerequisites

- Node.js 20 or later.
- A project containing Spec Kit feature documents. The bundled example includes explicit traceability links.

## Run

From the repository root:

```powershell
node server.mjs
```

Open `http://localhost:4400` and select **Traceability**.

## Review the map

1. Choose a feature in **Feature scope**; inspect its story, task, and requirement nodes.
2. Confirm every drawn edge is backed by an ID mention in the loaded documents.
3. Choose **All features** and verify reused local IDs remain separated by feature names.
4. Activate a node to open its endpoint line; activate an edge to open its evidence line.
5. Switch to **Evidence** and confirm the same scope remains selected.
6. Inspect unlinked requirements as isolated nodes. A feature with no relationships must not acquire an edge.
7. At a narrow viewport, scroll the map horizontally and verify labels and source actions remain reachable.

## Verify

```powershell
node --test
```

The graph tests verify exact edge preservation, feature scoping, unlinked nodes, accessible source actions, and empty states.
