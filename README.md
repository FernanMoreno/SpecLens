<p align="center">
  <img src="speclens-mark.svg" width="84" alt="" />
</p>

<h1 align="center">SpecLens</h1>

<p align="center">
  <strong>La capa visual de GitHub Spec Kit.</strong><br />
  Explora especificaciones, requisitos, historias, tareas y diagramas desde una sola vista local.
</p>

<p align="center">
  <a href="https://github.com/github/spec-kit">GitHub Spec Kit</a> ·
  Node.js 20+ ·
  Mermaid local
</p>

SpecLens convierte los artefactos Markdown de un proyecto Spec Kit en un espacio de lectura navegable. Cada dato importante conserva el enlace a su documento y línea de origen. Los archivos del proyecto siguen siendo la fuente de verdad.

## Vista previa

Capturas actuales de SpecLens con **Northstar Commerce**, el proyecto ficticio incluido para explorar la interfaz.

<p align="center">
  <img src="docs/screenshots/overview.png" alt="Overview de SpecLens con resumen del proyecto, funcionalidades, requisitos, historias y tareas" width="100%" />
  <br />
  <sub>Overview · especificaciones y progreso del proyecto de un vistazo</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/feature-reader.png" alt="Lector de especificaciones con historias de usuario, escenarios de aceptación e índice lateral" width="100%" />
      <sub>Lector · historias, escenarios y requisitos enlazados a su fuente</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/traceability.png" alt="Mapa de trazabilidad que conecta historias de usuario, tareas y requisitos" width="100%" />
      <sub>Trazabilidad · relaciones explícitas entre historias, tareas y requisitos</sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/diagrams.png" alt="Pestañas de diagramas Mermaid de secuencia, estado y entidades dentro de SpecLens" width="100%" />
      <sub>Diagramas · varias vistas Mermaid con enlaces al documento de origen</sub>
    </td>
  </tr>
</table>

## Inicio rápido

Requisito: Node.js 20 o posterior. Al ejecutar `preview` o `build` desde un checkout de SpecLens, la CLI instala sus dependencias desde `pnpm-lock.yaml` si faltan; necesita `pnpm` o Corepack. En ese modo, la instalación ocurre en el checkout de SpecLens.

```powershell
git clone https://github.com/FernanMoreno/SpecLens.git
cd SpecLens
node cli.js preview --project "C:\ruta\a\mi-proyecto"
```

Abre la dirección local que muestra la CLI, normalmente [http://127.0.0.1:4400](http://127.0.0.1:4400). Para leer este mismo repositorio, ejecuta `node cli.js preview` sin `--project`.

El proyecto de ejemplo también está disponible al abrir la aplicación sin una carpeta cargada.

### Instalar en un proyecto concreto

Desde la raíz del proyecto que quieres revisar, instala SpecLens como dependencia de desarrollo y ejecuta su comando:

```bash
pnpm add -D github:FernanMoreno/SpecLens#main
pnpm exec speclens --project .
```

Esto registra SpecLens en el `package.json` y el lockfile del proyecto. El paquete expone el ejecutable `speclens`; `cli.js` es su archivo interno. Las dependencias se instalan en `node_modules` del proyecto mediante `pnpm`. `specify` sigue siendo el CLI de GitHub Spec Kit para generar artefactos; `speclens` abre el lector del proyecto.

## Qué puedes explorar

- **Overview y lector:** descubre funcionalidades, abre sus documentos reconocidos y vuelve a la línea fuente.
- **User Stories, Requirements y Tasks:** revisa historias y escenarios, requisitos con sus IDs y el progreso declarado mediante casillas de tareas.
- **Checklists, Clarifications y Contracts:** consulta artefactos escritos en el proyecto sin presentar archivos ausentes como errores.
- **Extensiones:** descubre y lee salidas de texto de extensiones de Spec Kit; los adaptadores añaden campos estructurados cuando el formato se conoce.
- **Traceability:** sigue enlaces explícitos entre requisitos, historias y tareas. SpecLens no deduce relaciones por similitud o cercanía del texto.
- **Diagrams:** selecciona entre pestañas con los bloques Mermaid escritos en los documentos; cada diagrama conserva su fuente.
- **History:** revisa commits locales que cambiaron artefactos Spec Kit reconocidos. Se muestran hasta 50 revisiones y el historial es de solo lectura.
- **Edición contextual:** en el preview local, modifica y guarda el documento desde la vista donde lo encontraste.

SpecLens representa lo que está documentado: no afirma que un comando de Spec Kit se haya ejecutado ni inventa enlaces, diagramas o estados ausentes.

## SpecLens y Spec Kit

Este repositorio está inicializado con [GitHub Spec Kit](https://github.com/github/spec-kit) y su integración de Codex. La constitución está en `.specify/memory/constitution.md`; cada funcionalidad se documenta bajo `specs/<funcionalidad>/` con artefactos como `spec.md`, `plan.md` y `tasks.md`.

SpecLens complementa ese flujo mostrando y enlazando esos archivos. No reemplaza `specify`, no modifica sus plantillas y no añade contenido a las especificaciones por su cuenta. La skill `speclens-diagrams` ayuda a un agente a escribir varios diagramas Mermaid respaldados por las fuentes para verlos como pestañas.

Para instalar las skills del proyecto en Claude Code y añadir su importación, desde esta raíz ejecuta:

```powershell
node cli.js agent setup --project .
```

La guía oficial de instalación y uso de Spec Kit está en [github/spec-kit](https://github.com/github/spec-kit).

### Extensiones de Spec Kit

SpecLens conserva el parsing de los artefactos estándar y añade una vista **Extension files** con un selector para consultar una extensión cada vez. Así, sus artefactos quedan separados y se pueden leer y, en el preview local con permisos de escritura, editar como archivos de texto. La lista combina las salidas detectadas con las extensiones instaladas que aparecen en `.specify/extensions.yml`; una extensión instalada sigue visible aunque aún no haya generado archivos.

Improve se detecta automáticamente en `specs/improves/`. Su adaptador muestra `status`, `priority`, `planned_at`, categoría y dependencias cuando aparecen en el frontmatter. Las salidas de texto en otras carpetas propias bajo `specs/` se agrupan por carpeta; los documentos y notas dentro de carpetas de features permanecen en las vistas estándar. Brownfield no declara una carpeta de salidas propia, así que sus artefactos habituales se siguen mostrando en las vistas estándar hasta que configures una ruta específica.

Si una extensión escribe fuera de una carpeta propia bajo `specs/` (por ejemplo, dentro de una carpeta de feature), declara sus carpetas de salida en `.speclens.json`:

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

Los paths son relativos a la raíz del proyecto. SpecLens solo lee formatos de texto conocidos en esas carpetas y no ejecuta código ni instaladores de extensiones. Los archivos que no tengan adaptador se muestran como texto original y se agrupan bajo la extensión declarada; así se pueden añadir extensiones nuevas sin incorporarlas al parser principal. La instalación automática de `preview` y `build` cubre las dependencias propias de SpecLens. Para aportar vistas estructuradas, el código de la aplicación puede registrar un `ExtensionArtifactAdapter` con `registerExtensionAdapter`; el repositorio leído no puede cargar ni ejecutar adaptadores propios. Los portales estáticos siguen siendo de solo lectura.

## CLI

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

El preview usa `127.0.0.1`. La lectura local no sube documentos a un servicio remoto. El build estático incluye un snapshot de los artefactos reconocidos en la carpeta de salida; compártelo solo cuando esos documentos se puedan publicar.

## Desarrollo

```powershell
pnpm install
node cli.js preview --project .
node --test
```

El núcleo de parsing está en `packages/core/` y no accede al DOM, al disco ni a la red. El lector carga los archivos locales y conserva su contenido y ubicación. Mermaid se sirve desde la dependencia instalada; el build incluye sus recursos locales.

## Estructura

```text
app.js                         Aplicación y vistas
packages/core/                 Parsing y extracción de fuentes
.specify/                      Constitución e integración de Spec Kit
specs/                         Especificaciones de SpecLens
.agents/skills/                Skills del proyecto
tests/                         Pruebas del parser, CLI y vistas
speclens-mark.svg              Marca y favicon
```

Consulta [la guía de uso de la CLI](specs/011-cli-preview-export/quickstart.md) y el [modelo de parsing](packages/core/index.d.ts) para más detalle.
