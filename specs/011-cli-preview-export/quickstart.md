# Quickstart: Local CLI Preview and Static Export

Prerequisites: Node.js 20 or later.

## Preview

From a Spec Kit project directory:

```powershell
node C:\path\to\SpecLens\cli.js preview
```

También puedes omitir `preview`; ambos comandos usan el directorio actual como proyecto. La CLI reconoce solo los documentos listados en la raíz y en `specs/<feature>/` que pertenecen a Spec Kit.

To select a project and an unused port explicitly:

```powershell
node C:\path\to\SpecLens\cli.js preview --project "C:\work\Northstar" --port 4401
```

Expected result: the terminal prints the recognized project summary and a `Local` URL. Open the URL to see that project's Overview, feature readers, requirements, tasks, traceability, and architecture views. The source project remains unchanged. Stop the preview with `Ctrl+C`.

When installed as a package binary, `speclens` and `speclens preview` run the same default preview command.

## Static export

From the invocation directory:

```powershell
node C:\path\to\SpecLens\cli.js build --project "C:\work\Northstar" --out ".\speclens-site"
```

If `--out` is omitted, the output defaults to `./speclens-site`, resolved from the directory where you invoked the CLI. Expected result: the selected output directory contains the portal assets and only the recognized project snapshot. Serve or publish that directory with a static web host. The build refuses a non-empty destination; choose a new empty directory to create another export.

## Validation

```powershell
node C:\path\to\SpecLens\cli.js --help
node C:\path\to\SpecLens\cli.js --version
node --test
```

The repository package is private for now, so use `node C:\path\to\SpecLens\cli.js` instead of `npx speclens`. The CLI tests use temporary fixture projects to verify supported-file discovery, preview responses, safe snapshot embedding, static assets, invalid inputs, and destination protection.
