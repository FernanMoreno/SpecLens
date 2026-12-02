# Quickstart: Semantic Specification Model

## Prerequisites

- Node.js 20 or newer.
- No package installation is required for the existing application or tests.

## Validate the package and portal integration

From the repository root, run:

```powershell
node --test
```

Expected result: all core parsing, source-location, existing UI-model, and server smoke tests pass.

The core can also be imported directly by Node consumers:

```js
import { parseSpecKitProject } from "./packages/core/index.js";

const project = parseSpecKitProject({
  name: "Shop",
  files: [{ path: "specs/001-checkout/spec.md", content: "# Checkout\n\n- FR-001: Confirm an order." }]
});

console.log(project.requirements[0].source); // { path: "specs/001-checkout/spec.md", line: 3 }
```

## Inspect the model in the portal

```powershell
node server.mjs
```

Open `http://localhost:4400`, then choose either the included example or a project folder containing `.specify/memory/constitution.md` and `specs/<feature>/` Markdown documents. Feature overview totals and requirement filtering should continue to reflect the loaded files.
