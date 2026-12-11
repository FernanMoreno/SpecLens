<p align="center">
  <img src="speclens-mark.svg" width="84" alt="" />
</p>

<h1 align="center">SpecLens</h1>

<p align="center">
  <strong>Explora y revisa proyectos de GitHub Spec Kit desde el navegador.</strong><br />
  Requisitos, tareas, diagramas y artefactos de extensiones, enlazados con sus archivos de origen.
</p>

<p align="center">
  <a href="https://github.com/github/spec-kit">GitHub Spec Kit</a> ·
  Node.js 20+ ·
  Mermaid incluido
</p>

SpecLens lee los archivos de un proyecto y los presenta en una interfaz local. Cada elemento conserva la ruta y la línea de origen para que puedas volver al documento. Los archivos del proyecto siguen siendo la referencia.

## Capturas

Las capturas muestran **Northstar Commerce**, un proyecto de ejemplo incluido en SpecLens.

<p align="center">
  <img src="docs/screenshots/overview.png" alt="Resumen de SpecLens con funcionalidades, requisitos, historias y tareas" width="100%" />
  <br />
  <sub>Resumen del proyecto y sus funcionalidades</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/feature-reader.png" alt="Lector de especificaciones con historias, escenarios de aceptación e índice lateral" width="100%" />
      <sub>Lectura de historias, escenarios y requisitos desde sus documentos</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/traceability.png" alt="Mapa de trazabilidad entre historias, tareas y requisitos" width="100%" />
      <sub>Relaciones explícitas entre historias, tareas y requisitos</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/diagrams.png" alt="Diagramas Mermaid con enlaces a los documentos de origen" width="100%" />
      <sub>Diagramas Mermaid organizados por funcionalidad</sub>
    </td>
  </tr>
</table>

## Instalar en un proyecto

Desde la raíz del proyecto que quieres consultar, instala SpecLens como dependencia de desarrollo y ejecútalo:

```bash
pnpm add -D github:FernanMoreno/SpecLens#main
pnpm exec speclens --project .
```

`pnpm` instala SpecLens y sus dependencias en el proyecto. El comando `speclens` abre el lector; `specify` sigue siendo el CLI de GitHub Spec Kit para crear y gestionar sus artefactos. La CLI de SpecLens muestra la dirección local donde puedes abrir el proyecto.

## Ejecutar desde una copia del repositorio

Este modo sirve para revisar otro proyecto desde tu copia local de SpecLens o para trabajar en el propio lector. Si faltan dependencias de ejecución, la CLI las instala desde `pnpm-lock.yaml`. Necesita pnpm o Corepack.

```powershell
git clone https://github.com/FernanMoreno/SpecLens.git
cd SpecLens
node cli.js preview --project "C:\ruta\a\mi-proyecto"
```

Abre la dirección local que muestra la CLI, normalmente [http://127.0.0.1:4400](http://127.0.0.1:4400). Para abrir este repositorio, ejecuta `node cli.js preview` sin `--project`.

## Qué puedes consultar

- Las especificaciones de cada funcionalidad y sus documentos relacionados, con enlaces a su ubicación original.
- Historias de usuario, requisitos y tareas tal como aparecen en los archivos del proyecto.
- Checklists, aclaraciones, contratos y flujos de trabajo cuando existen.
- Relaciones de trazabilidad declaradas mediante identificadores en los documentos. SpecLens no crea relaciones por similitud entre textos.
- Diagramas Mermaid escritos en los documentos, con acceso a su fuente.
- Historial Git local de los artefactos reconocidos, hasta 50 revisiones.
- Archivos de extensiones en una sección propia, donde puedes elegir una extensión y consultar sus artefactos.
- Edición de archivos desde el lector local. Los cambios se guardan en los documentos del proyecto.

Los estados y las relaciones que muestra SpecLens proceden de los archivos. Su presencia no demuestra que se haya ejecutado un comando ni que el trabajo descrito esté implementado.

## Archivos de extensiones

SpecLens detecta carpetas de extensiones bajo `specs/` y lee sus archivos de texto compatibles. También recoge las extensiones declaradas por Spec Kit en `.specify/extensions.yml`. La sección **Extension files** mantiene sus artefactos agrupados: al seleccionar una extensión, se muestran los archivos que le corresponden.

Si los artefactos están en otra ubicación, puedes declarar sus carpetas en `.speclens.json`. Las rutas se expresan desde la raíz del proyecto:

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

Los archivos se muestran en su formato original. Un adaptador registrado por SpecLens puede añadir una vista estructurada para formatos conocidos. El lector procesa archivos de texto y no ejecuta el código de las extensiones. En el lector local puedes editar los archivos; el portal estático es de solo lectura.

## Comandos

```powershell
# Vista previa del proyecto actual
node cli.js preview

# Cambiar de proyecto o pedir un puerto libre
node cli.js preview --project "C:\ruta\a\otro-proyecto" --port 0

# Crear un portal estático de solo lectura
node cli.js build --project "C:\ruta\a\mi-proyecto" --out .\speclens-site

# Consultar comandos disponibles
node cli.js --help
```

El servidor local usa `127.0.0.1`. Al consultar los archivos, SpecLens los procesa en tu equipo. El portal estático contiene una copia de los artefactos reconocidos, así que revisa su contenido antes de compartirlo.

## Desarrollo

```powershell
pnpm install
node cli.js preview --project .
node --test
```

Consulta la [guía de uso de la CLI](specs/011-cli-preview-export/quickstart.md) para ver más ejemplos.
