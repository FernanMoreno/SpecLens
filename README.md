<p align="center">
  <img src="speclens-mark.svg" width="84" alt="" />
</p>

<h1 align="center">SpecLens</h1>

<p align="center">
  <a href="#english">English</a> ·
  <a href="#espanol">Español</a>
</p>

<a id="english"></a>
## English

<p align="center">
  <strong>Explore and review GitHub Spec Kit projects in your browser.</strong><br />
  Browse requirements, tasks, diagrams, and extension artifacts with links to their source files.
</p>

<p align="center">
  <a href="https://github.com/github/spec-kit">GitHub Spec Kit</a> ·
  Node.js 20+ ·
  Mermaid included
</p>

SpecLens reads project files and presents them in a local interface. Each item links to its source path and line. Your project files remain the reference.

### Screenshots

The screenshots show **Northstar Commerce**, the example project included with SpecLens.

<p align="center">
  <img src="docs/screenshots/overview.png" alt="SpecLens overview with features, requirements, stories, and tasks" width="100%" />
  <br />
  <sub>Project summary and feature list</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/feature-reader.png" alt="Specification reader with stories, acceptance scenarios, and side index" width="100%" />
      <sub>Stories, scenarios, and requirements linked to their source documents</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/traceability.png" alt="Traceability map connecting stories, tasks, and requirements" width="100%" />
      <sub>Explicit links between stories, tasks, and requirements</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/diagrams.png" alt="Mermaid diagrams linked to their source documents" width="100%" />
      <sub>Mermaid diagrams grouped by feature</sub>
    </td>
  </tr>
</table>

### Install in a project

From the root of the project you want to inspect, add SpecLens as a development dependency and run it:

```bash
pnpm add -D github:FernanMoreno/SpecLens#main
pnpm exec speclens --project .
```

`pnpm` installs SpecLens and its dependencies in your project. The `speclens` command opens the reader. `specify` remains the GitHub Spec Kit CLI for creating and managing its artifacts. SpecLens prints the local address to open.

### Run from a repository checkout

Use this option to inspect another project from a local SpecLens checkout or to work on SpecLens itself. If runtime dependencies are missing, the CLI installs them from `pnpm-lock.yaml`. This requires pnpm or Corepack.

```powershell
git clone https://github.com/FernanMoreno/SpecLens.git
cd SpecLens
node cli.js preview --project "C:\path\to\my-project"
```

Open the local address printed by the CLI, usually [http://127.0.0.1:4400](http://127.0.0.1:4400). To open this repository, run `node cli.js preview` without `--project`.

### What you can explore

- Feature specifications and their related documents, with links to the original files.
- User stories, requirements, and tasks as written in the project.
- Checklists, clarifications, contracts, and workflows when present.
- Traceability links declared by identifiers in the documents. SpecLens does not infer links from similar wording.
- Mermaid diagrams authored in the documents, with links to their source.
- Local Git history for recognized artifacts, up to 50 revisions.
- Extension artifacts in a dedicated view. Select an extension to see its files together.
- Source editing in the local reader. Changes are saved to the project files.

Displayed states and links come from project files. Their presence does not prove that a command ran or that the described work has been implemented.

### Extension files

SpecLens detects extension folders under `specs/` and reads supported text files from them. It also lists extensions declared by Spec Kit in `.specify/extensions.yml`. The **Extension files** view keeps artifacts grouped by extension. Select one to inspect its files.

If an extension writes artifacts elsewhere, declare its output folders in `.speclens.json`. Paths are relative to the project root:

```json
{
  "version": 1,
  "extensions": [
    {
      "id": "my-extension",
      "name": "My Extension",
      "paths": ["reports/my-extension"]
    }
  ]
}
```

Files are shown in their original text form. A SpecLens-registered adapter can provide a structured view for a known format. The reader processes text files and does not execute extension code. You can edit files in the local reader; static sites are read-only.

### Commands

```powershell
# Preview the current project
node cli.js preview

# Select a project or use an available port
node cli.js preview --project "C:\path\to\another-project" --port 0

# Build a read-only static site
node cli.js build --project "C:\path\to\my-project" --out .\speclens-site

# Show available commands
node cli.js --help
```

The local server uses `127.0.0.1`. SpecLens processes project files on your machine. A static site contains a snapshot of recognized artifacts, so review its contents before sharing it.

### Development

```powershell
pnpm install
node cli.js preview --project .
node --test
```

See the [CLI guide](specs/011-cli-preview-export/quickstart.md) for more examples.

<a id="espanol"></a>
## Español

<p align="center">
  <strong>Explora y revisa proyectos de GitHub Spec Kit desde el navegador.</strong><br />
  Consulta requisitos, tareas, diagramas y artefactos de extensiones enlazados con sus archivos de origen.
</p>

<p align="center">
  <a href="https://github.com/github/spec-kit">GitHub Spec Kit</a> ·
  Node.js 20+ ·
  Mermaid incluido
</p>

SpecLens lee los archivos de un proyecto y los presenta en una interfaz local. Cada elemento enlaza con su ruta y línea de origen. Los archivos del proyecto siguen siendo la referencia.

### Capturas

Las capturas muestran **Northstar Commerce**, el proyecto de ejemplo incluido en SpecLens.

<p align="center">
  <img src="docs/screenshots/overview.png" alt="Resumen de SpecLens con funcionalidades, requisitos, historias y tareas" width="100%" />
  <br />
  <sub>Resumen del proyecto y sus funcionalidades</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/feature-reader.png" alt="Lector de especificaciones con historias, escenarios de aceptación e índice lateral" width="100%" />
      <sub>Historias, escenarios y requisitos enlazados a sus documentos</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/traceability.png" alt="Mapa de trazabilidad entre historias, tareas y requisitos" width="100%" />
      <sub>Relaciones explícitas entre historias, tareas y requisitos</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/diagrams.png" alt="Diagramas Mermaid enlazados con sus documentos de origen" width="100%" />
      <sub>Diagramas Mermaid agrupados por funcionalidad</sub>
    </td>
  </tr>
</table>

### Instalar en un proyecto

Desde la raíz del proyecto que quieres consultar, instala SpecLens como dependencia de desarrollo y ejecútalo:

```bash
pnpm add -D github:FernanMoreno/SpecLens#main
pnpm exec speclens --project .
```

`pnpm` instala SpecLens y sus dependencias en el proyecto. El comando `speclens` abre el lector. `specify` sigue siendo el CLI de GitHub Spec Kit para crear y gestionar sus artefactos. SpecLens muestra la dirección local que debes abrir.

### Ejecutar desde una copia del repositorio

Usa esta opción para consultar otro proyecto desde tu copia local de SpecLens o para trabajar en el propio lector. Si faltan dependencias de ejecución, la CLI las instala desde `pnpm-lock.yaml`. Necesitas pnpm o Corepack.

```powershell
git clone https://github.com/FernanMoreno/SpecLens.git
cd SpecLens
node cli.js preview --project "C:\ruta\a\mi-proyecto"
```

Abre la dirección local que muestra la CLI, normalmente [http://127.0.0.1:4400](http://127.0.0.1:4400). Para abrir este repositorio, ejecuta `node cli.js preview` sin `--project`.

### Qué puedes consultar

- Las especificaciones de cada funcionalidad y sus documentos relacionados, con enlaces a los archivos originales.
- Historias de usuario, requisitos y tareas tal como aparecen en el proyecto.
- Checklists, aclaraciones, contratos y flujos de trabajo cuando existen.
- Relaciones de trazabilidad declaradas mediante identificadores. SpecLens no las deduce por similitud entre textos.
- Diagramas Mermaid escritos en los documentos, con enlaces a su fuente.
- Historial Git local de los artefactos reconocidos, hasta 50 revisiones.
- Artefactos de extensiones en una sección propia. Elige una extensión para ver sus archivos agrupados.
- Edición de archivos desde el lector local. Los cambios se guardan en los documentos del proyecto.

Los estados y enlaces que aparecen en SpecLens proceden de los archivos. Su presencia no demuestra que se haya ejecutado un comando ni que el trabajo descrito esté implementado.

### Archivos de extensiones

SpecLens detecta carpetas de extensiones bajo `specs/` y lee sus archivos de texto compatibles. También muestra las extensiones declaradas por Spec Kit en `.specify/extensions.yml`. La sección **Extension files** agrupa los artefactos por extensión. Selecciona una para consultar sus archivos.

Si una extensión guarda artefactos en otra ubicación, declara sus carpetas en `.speclens.json`. Las rutas se expresan desde la raíz del proyecto:

```json
{
  "version": 1,
  "extensions": [
    {
      "id": "my-extension",
      "name": "My Extension",
      "paths": ["reports/my-extension"]
    }
  ]
}
```

Los archivos se muestran en su formato de texto original. Un adaptador registrado por SpecLens puede añadir una vista estructurada para un formato conocido. El lector procesa archivos de texto y no ejecuta el código de las extensiones. Puedes editar los archivos desde el lector local; los sitios estáticos son de solo lectura.

### Comandos

```powershell
# Vista previa del proyecto actual
node cli.js preview

# Cambiar de proyecto o pedir un puerto libre
node cli.js preview --project "C:\ruta\a\otro-proyecto" --port 0

# Crear un portal estático de solo lectura
node cli.js build --project "C:\ruta\a\mi-proyecto" --out .\speclens-site

# Consultar los comandos disponibles
node cli.js --help
```

El servidor local usa `127.0.0.1`. SpecLens procesa los archivos en tu equipo. El sitio estático contiene una copia de los artefactos reconocidos; revisa su contenido antes de compartirlo.

### Desarrollo

```powershell
pnpm install
node cli.js preview --project .
node --test
```

Consulta la [guía de uso de la CLI](specs/011-cli-preview-export/quickstart.md) para ver más ejemplos.
