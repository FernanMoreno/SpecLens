# SpecLens

**La capa visual de Spec-Driven Development.** Este repositorio contiene el primer prototipo navegable del lector local de especificaciones.

## Ejecutar

Necesitas Node.js 20 o posterior. Desde esta carpeta, ejecuta:

```powershell
node server.mjs
```

Abre [http://localhost:4400](http://localhost:4400). El servidor solo escucha en `127.0.0.1` y no necesita instalar dependencias.

## CLI local

SpecLens expone el comando `speclens`. Para instalarlo desde esta copia local, abre una terminal en la raíz del proyecto y ejecuta:

```powershell
npm install --global .
```

Después, desde la carpeta del proyecto Spec Kit, inicia la vista previa con:

```powershell
speclens preview
```

Sin subcomando también inicia la vista previa. Para seleccionar otra carpeta o un puerto disponible:

```powershell
speclens preview --project "C:\work\Northstar" --port 0
```

La CLI solo lee la Constitución reconocida y los `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md` y `api-contract.md` situados directamente en `specs/<feature>/`. Cuando Git está disponible, la vista previa y el build también capturan hasta 50 commits locales que cambiaron esos documentos. SpecLens no consulta remotos, no incluye cambios sin commit y no modifica archivos, índice ni referencias de Git. Si la carpeta no pertenece a un repositorio o Git no está disponible, el resto del lector funciona y **History** explica el estado. La carga de carpetas desde el navegador no puede leer el historial; usa el CLI para verlo.

Para generar un portal estático en `speclens-site` dentro de la carpeta desde la que ejecutas el comando:

```powershell
speclens build --project "C:\work\Northstar"
```

Puedes elegir otra salida con `--out "C:\work\Northstar-site"`. El directorio debe ser nuevo o estar vacío; la CLI no sobrescribe contenido existente. El portal incluye los documentos reconocidos, el snapshot de historial Git disponible al construirlo y los recursos de SpecLens necesarios para servirlo como archivos estáticos. Los parches se comparan con el primer padre del commit; en un merge se usa su primer padre y en el commit inicial, una base vacía. El paquete se puede instalar directamente desde esta carpeta; no hace falta publicarlo en npm.

Consulta todos los argumentos con `speclens --help` y la versión instalada con `speclens --version`. La guía de uso está en [quickstart.md](specs/011-cli-preview-export/quickstart.md).

## Probar la experiencia

El portal abre con un proyecto de ejemplo. Usa **Open project** para elegir una carpeta del ordenador. SpecLens busca archivos Markdown con esta estructura:

```text
my-project/
├── .specify/
│   └── memory/
│       └── constitution.md
└── specs/
    ├── 001-authentication/
    │   ├── spec.md
    │   ├── plan.md
    │   ├── tasks.md
    │   └── data-model.md
    └── 002-payments/
        ├── spec.md
        ├── plan.md
        ├── tasks.md
        └── api-contract.md
```

La carpeta se lee en el navegador; el contenido no se envía a ningún servicio. La vista detecta funcionalidades y documentos, extrae requisitos con IDs `FR-*`, `NFR-*` y `REQ-*`, calcula tareas marcadas y presenta las especificaciones en un lector navegable. En **Requirements**, SpecLens también señala IDs duplicadas dentro de una funcionalidad y referencias que no encuentran definición; cada aviso abre el documento y resalta su línea.

En **Overview**, **Specification documents** muestra por funcionalidad qué tipos reconocidos hay en el proyecto: `spec`, `plan`, `tasks`, `research`, `data-model` y `api-contract`. Cada archivo presente abre su lector. Los tipos ausentes aparecen como **Not present**; son opcionales y no reducen un score ni se consideran errores.

En `spec.md`, las historias de usuario reconocidas de Spec Kit se presentan como fichas con su título, prioridad, narrativa y escenarios Given/When/Then completos. Cada historia y paso conserva el acceso a su línea original; las referencias explícitas a requisitos definidos aparecen como enlaces. El ID `US-*` que se muestra es una etiqueta auxiliar generada por SpecLens. El parser conserva el contenido original y deja legibles los escenarios incompletos o escritos con otra estructura: no crea requisitos, historias ni pasos.

En **Tasks**, las casillas de los `tasks.md` se reúnen por funcionalidad, fase y asociación explícita a historia. Se conserva el estado marcado en el documento, junto con los IDs de tarea y marcadores `[P]` o `[USn]` cuando existen. Puedes filtrar por funcionalidad y por tareas abiertas o completadas, y abrir cada casilla en su línea fuente. Las listas planas siguen visibles bajo “No phase heading”; SpecLens no asigna IDs, relaciones ni estados y no modifica los archivos.

En **Traceability**, el mapa conecta requisitos, historias y tareas cuando los documentos escriben sus IDs de forma explícita: por ejemplo, `FR-001` dentro de una historia o tarea, y `US-001` dentro de una tarea para referirse a la primera historia de esa funcionalidad. Puedes limitar el mapa a una funcionalidad o verlas todas, y cambiar a **Evidence** para revisar cada mención y su fuente. Los IDs se resuelven dentro de la misma funcionalidad; las definiciones duplicadas y referencias sin resolver no se conectan. Los requisitos sin referencias aparecen aislados. Cada nodo y relación permite abrir su línea de origen; SpecLens no deduce enlaces por similitud de texto, orden o caminos entre varios nodos.

En **Architecture**, SpecLens visualiza los bloques Mermaid `erDiagram` documentados en `data-model.md`, con sus entidades, atributos, cardinalidades y relaciones. Puedes ver una funcionalidad o todas; cada entidad y relación abre su línea en el documento. El primer parser reconoce un subconjunto explícito de Mermaid ER. Si un diagrama contiene sintaxis que aún no se admite, la vista lo señala y mantiene disponible el documento original.

En **History**, la vista previa del CLI y los builds estáticos muestran primero los 50 commits más recientes que cambiaron archivos Spec Kit reconocidos, con filtros por funcionalidad y documento. Al seleccionar un commit se ven los cambios de cada archivo; los mensajes y líneas del diff se muestran como texto y no se interpretan como HTML o Markdown. Los commits que solo cambian código quedan fuera. El historial refleja los commits alcanzables en el checkout local y no se actualiza después de iniciar el preview o generar el build. En modo navegador —el proyecto de ejemplo o **Open project**— Git no está disponible, así que History muestra cómo iniciar el CLI.

En `api-contract.md`, SpecLens representa como fichas las operaciones escritas explícitamente en encabezados Markdown como `### POST /payments` o `## GET /payments/{paymentId} — Consultar pago`. Cada ficha muestra el método, la ruta, el título opcional, el cuerpo Markdown y un botón para abrir la línea de origen. Esta vista aplica una convención de lectura de SpecLens a los encabezados que el proyecto ya escribió; no convierte otras secciones en operaciones. Los ejemplos en bloques de código, los métodos no admitidos y el texto fuera de las operaciones se conservan en el lector Markdown.

## Pruebas

Ejecuta la suite sin instalar dependencias:

```powershell
node --test
```

Las pruebas cubren extracción semántica y de modelos de datos, trazabilidad, renderizado seguro de Markdown y diffs, detección de documentos Spec Kit, historial Git con repositorios temporales y rutas del servidor local.

## Paquete de parsing

El núcleo reutilizable está en `packages/core`. La interfaz del navegador le pasa archivos Markdown ya leídos; el núcleo no accede al DOM, disco ni red. Cada requisito, historia y tarea conserva un `source.path` relativo al proyecto y un `source.line` empezando en 1. También se conserva el texto original de cada documento, incluso cuando contiene secciones que todavía no se interpretan.

La API pública incluye `parseSpecKitProject({ name, files })`, con `files` como una lista de `{ path, content, lastModified? }`, `validateSpecKitProject(project)`, que devuelve avisos deterministas con rutas relativas y líneas desde 1, `extractDataModelDiagrams(project)`, que interpreta bloques ER admitidos en `data-model.md`, y `extractApiOperations(project)`, que reconoce encabezados de operación explícitos en `api-contract.md`. La validación y la extracción son locales y no modifican el modelo ni los documentos. El paquete incluye declaraciones TypeScript en `packages/core/index.d.ts` y no introduce dependencias de ejecución.

## Spec Kit

Este proyecto está inicializado con GitHub Spec Kit 1.4.5 y la integración de Codex. Las skills están en `.agents/skills/`; después de abrir el proyecto en Codex, puedes invocar, por ejemplo, `$speckit-specify`, `$speckit-plan` y `$speckit-implement`. La CLI `specify` se instala para el usuario del sistema.

## Qué incluye este prototipo

- Resumen del proyecto, mapa de documentos reconocidos y progreso declarado en `tasks.md`.
- Navegación por Constitución, Funcionalidades, Tareas, Requisitos, Trazabilidad (mapa y evidencia), Arquitectura e Historial.
- Lector visual de `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md` y `api-contract.md`, con fichas source-backed para historias, modelos ER y operaciones API explícitas.
- Búsqueda local y tema claro/oscuro.
- Carga de una carpeta Spec Kit desde el navegador y preview local con historial Git de solo lectura.

## Límites actuales

Esta es una primera experiencia de producto. El historial Git es una captura local opcional de hasta 50 commits y requiere ejecutar el CLI dentro de un checkout; el navegador no puede leer metadatos Git y el snapshot no cambia mientras el preview sigue abierto. El lector entiende Markdown común y convenciones habituales de Spec Kit. Las relaciones de trazabilidad, los modelos y las operaciones API solo se muestran cuando están escritos explícitamente; Arquitectura admite el subconjunto Mermaid ER descrito arriba y el visor API reconoce encabezados con métodos HTTP admitidos.
