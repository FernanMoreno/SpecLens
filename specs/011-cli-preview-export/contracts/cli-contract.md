# CLI Contract: Local Preview and Static Export

## Commands

```text
speclens [preview] [--project <directory>] [--port <number>]
speclens build [--project <directory>] [--out <directory>]
speclens --help
speclens --version
```

During repository development, invoke the same interface with `node cli.js`.

## Defaults

| Option | Default | Applies to |
|---|---|---|
| command | `preview` | All |
| `--project` | Current working directory | `preview`, `build` |
| `--port` | `4400` | `preview`; `0` asks the operating system for a free port |
| `--out` | `./speclens-site`, resolved from the invocation working directory | `build` |

Options accept a separate value or an equals form (for example `--port 4400` or `--port=4400`). Paths may contain spaces when quoted by the caller's shell.

## Preview Behavior

- Read the snapshot before starting the server; do not start a partial preview on read errors.
- Bind only to `127.0.0.1`.
- Accept only `GET` and `HEAD` requests for the app assets and root page.
- Print the project name, recognized feature/document summary, and `Local: http://127.0.0.1:<actual-port>` after listening.
- Leave browser launch and file watching to a later increment.
- If a port is unavailable, exit non-zero with the requested port and a suggestion to select another using `--port`.

## Build Behavior

- Embed the snapshot in the generated `index.html` as escaped `application/json` data.
- Write the allowlisted reader assets and core parser; do not copy source directories wholesale.
- Create the default output directory when absent; allow an existing empty directory.
- If the output directory contains any entries, exit non-zero without changing its contents.
- On success, print the absolute output path and a short static-hosting instruction.

## Project Discovery

The snapshot includes only the paths listed in [data-model.md](../data-model.md). Nested directories and unrelated files are ignored. File paths in the snapshot remain relative to the selected project root.

## Help and Errors

- `--help` prints usage, supported commands, options, defaults, and supported project layout.
- `--version` prints the package version.
- Invalid options, missing values, invalid port values, unreadable project paths, no recognized documents, and server/build errors print an actionable message to stderr and exit non-zero.
- Errors do not modify source documents. Failed builds do not replace a non-empty destination.
