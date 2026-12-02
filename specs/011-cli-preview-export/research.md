# Research: Local CLI Preview and Static Export

## Decision 1: Keep the CLI at the workspace root and expose it as a package binary

**Decision**: Add a root `cli.js` entry and a `speclens` binary mapping in `package.json`. The command supports a default preview, an explicit `preview` subcommand, and `build`.

**Rationale**: The repository is a single local-first app with one Node server and no runtime dependencies. A root entry can reuse the app assets and existing parser without inventing a package boundary prematurely. The root package remains private until an explicit release step.

**Alternatives considered**: A separate `packages/cli` package would duplicate or publish the app/core dependency before the product is release-ready. A shell script would not work consistently across Windows, macOS, and Linux.

## Decision 2: Collect only files recognized by the current Spec Kit adapter

**Decision**: The CLI reads `.specify/memory/constitution.md` (and the parser's supported root `constitution.md` fallback) and immediate documents under `specs/<feature>/` whose names are `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, or `api-contract.md`. It skips unrelated files, symlinks, and nested non-feature directories.

**Rationale**: This matches `packages/core` discovery rules and keeps unrelated repository files out of preview snapshots and static exports.

**Alternatives considered**: Reading all Markdown or copying the whole project would include content the visual reader does not interpret and could unintentionally package unrelated files.

## Decision 3: Pass one project snapshot as inert JSON embedded in the HTML

**Decision**: Represent a snapshot as project name plus project-relative Markdown records. Escape HTML-significant characters in its serialized JSON and store it in an `application/json` script element. The app parses that element before it renders the sample project.

**Rationale**: Both preview and static build can use the same browser bootstrap without a backend endpoint or project-specific code generation. JSON data remains data, not executable Markdown.

**Alternatives considered**: A runtime fetch endpoint adds a second request path and would not work from simple static hosting without extra routing. Generating JavaScript source from Markdown makes safe escaping harder to review.

## Decision 4: Serve preview only on loopback and print its URL

**Decision**: The CLI starts the existing local server bound to `127.0.0.1`, defaults to port 4400, accepts `--port`, and prints the actual URL. It does not launch a browser or watch for later file changes.

**Rationale**: This retains the local-first boundary, gives predictable startup output, and keeps browser launching and cross-platform file watching out of the first command increment.

**Alternatives considered**: Binding to all network interfaces exposes project specifications to other devices. Automatically launching a browser is harder to automate and is not required by the original CLI example, which prints a URL.

## Decision 5: Build an allowlisted static portal and never replace non-empty output

**Decision**: Copy only the app entry, styles, embedded-data helper, sample data module, shared core parser, and package metadata needed at runtime; embed the project snapshot in `index.html`. Default output is `./speclens-site`. Permit an existing empty directory, refuse a non-empty one, and never delete source or destination contents.

**Rationale**: The generated folder can be served by an ordinary static host while excluding unrelated project files. A refusal is safer and easier to understand than a destructive overwrite prompt.

**Alternatives considered**: Copying the repository would include tests, Spec Kit design documents, and unrelated files. Replacing an existing output tree could destroy user-created content.

## Decision 6: Keep the existing renderer's safety and source behavior

**Decision**: Reuse the current app bootstrapping and Markdown renderer. The embedded snapshot must preserve source-relative paths, and its content must never be inserted as executable HTML.

**Rationale**: The CLI is an entry point for the visual layer, not a second interpretation of Spec Kit documents.

**Alternatives considered**: A CLI-specific renderer would duplicate behavior and risk inconsistencies with the browser folder-loading flow.
