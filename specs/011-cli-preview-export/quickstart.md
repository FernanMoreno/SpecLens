# Quickstart: Local CLI Preview and Static Export

Prerequisites: Node.js 20 or later and npm for the one-time local command installation.

## Install the command

From the SpecLens repository root:

```powershell
npm install --global .
```

This installs the package's `speclens` command from the current checkout; it does not publish it.

## Preview

From a Spec Kit project directory:

```powershell
speclens preview
```

También puedes omitir `preview`; ambos comandos usan el directorio actual como proyecto. La CLI reconoce solo los documentos listados en la raíz y en `specs/<feature>/` que pertenecen a Spec Kit.

To select a project and an unused port explicitly:

```powershell
speclens preview --project "C:\work\my-project" --port 4401
```

Expected result: the terminal prints the recognized project summary and a `Local` URL. Open the URL to see that project's Overview, feature readers, requirements, tasks, traceability, and architecture views. The source project remains unchanged. Stop the preview with `Ctrl+C`.

When installed as a package binary, `speclens` and `speclens preview` run the same default preview command.

## Static export

From the invocation directory:

```powershell
speclens build --project "C:\work\my-project" --out ".\speclens-site"
```

If `--out` is omitted, the output defaults to `./speclens-site`, resolved from the directory where you invoked the CLI. Expected result: the selected output directory contains the portal assets and only the recognized project snapshot. Serve or publish that directory with a static web host. The build refuses a non-empty destination; choose a new empty directory to create another export.

## Validation

```powershell
speclens --help
speclens --version
node --test
```

The package is private from the registry but can be installed from the local folder with `npm install --global .`. The CLI tests use temporary fixture projects to verify supported-file discovery, preview responses, safe snapshot embedding, static assets, invalid inputs, and destination protection.
