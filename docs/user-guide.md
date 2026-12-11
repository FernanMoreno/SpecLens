# SpecLens user guide

[English](#english) · [Español](#espanol)

## English

This guide explains what each SpecLens screen shows, where its information comes from, and which actions are available.

### Start with a project

SpecLens starts without demo data. Choose **Open project** and select a project folder. The Overview opens when SpecLens finds supported artifacts. You can also install SpecLens in the project and run `pnpm exec speclens preview --project .`. The default port is 4400; set another with `--port 4401`, or use `--port 0` to let the operating system choose one.

## Project

### Overview

Overview summarizes the loaded project with feature, requirement, story, and task counts. It lists a few features and recently changed source documents. Choose a feature or recent document to open it. If no supported files are found, the page explains how to open another folder.

### Constitution

This screen reads the project constitution from `.specify/memory/constitution.md` or `constitution.md`. It presents the source as Markdown and links edits to the original file.

## Define

### Features and feature reader

Features lists folders with a recognized `spec.md` and shows their related documents and recorded task progress. Select a feature to open its reader. The reader provides tabs for available documents such as `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `api-contract.md`, and `quickstart.md`. Document coverage shows which supported files are present for each feature.

### User Stories

User Stories collects story headings parsed from feature specifications. It displays the authored description, priority, and supported acceptance scenarios, with links back to their source lines.

### Clarifications

Clarifications shows question and answer entries under `## Clarifications` in a feature `spec.md`. Entries remain associated with their feature and source location. The screen does not report whether a clarification command was run.

### Requirements

Requirements collects identified functional and non-functional requirements from feature specifications. Filter by type, search by ID or wording, and open the defining source line. The validation panel reports duplicate requirement IDs and unresolved requirement references found in the documents.

## Deliver

### Tasks

Tasks brings together checkbox items from feature `tasks.md` files. Filter by feature or completion state, then open a task at its source line. The displayed checkbox state comes from the file. To change it, edit the source; SpecLens does not toggle task status in the summary.

### Checklists

Checklists groups Markdown checklist files by feature. It shows checked and unchecked items and calculates a gate from those markers. A gate marked as passed means every discovered item is checked; it does not certify that an external review took place. No checklist files or no checkbox items means the gate is not evaluated. Open an item at its source or edit the checklist file.

### Contracts & quickstart

This screen collects feature contracts and quickstart documents. Recognized contracts can include Markdown, YAML, JSON, and Protocol Buffers files under a feature `contracts/` folder. For `api-contract.md`, headings such as `POST /payments` can be shown as operations with their request and response text.

### Workflow

Workflow summarizes stages declared in Spec Kit workflow YAML files under `.specify/workflows/`. It describes the configured workflow; it does not claim that a stage or command has run.

## Review

### KPIs

KPIs summarizes task checkboxes, requirements with explicit story or task references, checklist markers, and feature `spec.md` coverage. Each measure shows its numerator and denominator and links to the screen where its source evidence can be reviewed. The per-feature breakdown uses the same definitions. Metrics describe the current files; they do not estimate velocity, schedule, or an overall quality score. Extension outputs are excluded and stay in **Extension files**. A measure with no source items is shown as not evaluated.

### Traceability

Traceability connects requirements, user stories, and tasks when their identifiers explicitly reference one another in the feature documents. It also lists requirements with no detected link. Similar wording or nearby paragraphs do not create a relationship. Each endpoint and reference links to its source.

### Extension files

Extension files keeps outputs grouped by extension. Select an extension to see only its artifacts. SpecLens detects output folders under `specs/` and reads supported text files. For outputs elsewhere, declare paths in `.speclens.json`; see the [README configuration example](../README.md#extension-files). A registered SpecLens adapter can add a structured view for a known format. The reader does not execute extension code.

### Diagrams

Diagrams displays Mermaid blocks authored in feature documents. Filter by feature, select a diagram, and open its source or inspect the Mermaid text. SpecLens renders documented diagrams; it does not infer a diagram from prose.

### History

History shows up to the 50 newest Git revisions that changed recognized specification artifacts. Select a revision to inspect its document changes. The history is a local snapshot: opening a folder through the browser does not provide Git history, and uncommitted changes are not revisions.

## Shared controls

- **Open project** selects or switches the project folder.
- **Search** finds feature names, document headings, requirements, and extension artifact titles.
- **Theme** switches between light and dark appearance.
- **Edit source** opens the original project file. The local CLI enables saving; browser folder access can also save when the browser grants directory write permission. Static sites are read-only.
- **Static build** creates a snapshot of recognized artifacts. Review its contents before sharing it.

The project files remain the source of truth. SpecLens shows information it can identify in those files and keeps links to the source.

<a id="espanol"></a>
## Español

Esta guía explica qué muestra cada pantalla de SpecLens, de dónde salen sus datos y qué acciones permite.

### Empezar con un proyecto

SpecLens arranca sin datos de demostración. Pulsa **Open project** y selecciona la carpeta del proyecto. Si encuentra artefactos compatibles, abre Overview. También puedes instalar SpecLens en el proyecto y ejecutar `pnpm exec speclens preview --project .`. El puerto predeterminado es 4400; puedes cambiarlo con `--port 4401` o usar `--port 0` para que el sistema elija uno disponible.

## Proyecto

### Overview

Overview resume el proyecto con el número de funcionalidades, requisitos, historias y tareas. Muestra algunas funcionalidades y los documentos fuente modificados más recientemente. Selecciona una funcionalidad o un documento para abrirlo. Si no encuentra archivos compatibles, la pantalla indica cómo elegir otra carpeta.

### Constitution

Esta pantalla lee la constitución desde `.specify/memory/constitution.md` o `constitution.md`. La presenta como Markdown y permite editar el archivo original cuando el modo de edición está disponible.

## Definir

### Features y lector de especificaciones

Features lista las carpetas que contienen un `spec.md` reconocido y muestra sus documentos relacionados y el progreso declarado en las tareas. Selecciona una funcionalidad para abrir el lector. El lector muestra pestañas para los archivos disponibles, como `spec.md`, `plan.md`, `tasks.md`, `research.md`, `data-model.md`, `api-contract.md` y `quickstart.md`. Document coverage permite comparar qué archivos compatibles encontró en cada funcionalidad.

### User Stories

User Stories reúne las historias que SpecLens reconoce en las especificaciones. Muestra su descripción, prioridad y escenarios de aceptación compatibles, con enlaces a las líneas de origen.

### Clarifications

Clarifications muestra las preguntas y respuestas escritas bajo `## Clarifications` en el `spec.md` de una funcionalidad. Conserva su relación con la funcionalidad y la ubicación original. La pantalla no indica si se ejecutó el comando de clarificación.

### Requirements

Requirements reúne los requisitos funcionales y no funcionales identificados en las especificaciones. Puedes filtrar por tipo, buscar por identificador o texto y abrir la línea de origen. El panel de validación informa de identificadores duplicados y referencias a requisitos que no encuentra en los documentos.

## Entregar

### Tasks

Tasks agrupa los elementos con casillas de los archivos `tasks.md`. Filtra por funcionalidad o estado y abre cada tarea en su línea de origen. El estado de la casilla se lee del archivo. Para cambiarlo, edita el documento; el resumen no cambia el estado por sí solo.

### Checklists

Checklists agrupa por funcionalidad las listas de revisión en Markdown. Muestra los elementos marcados y sin marcar, y calcula el estado de la lista a partir de esas casillas. Un estado aprobado significa que todos los elementos detectados están marcados; no certifica que se haya realizado una revisión externa. Si no hay archivo o casillas, el estado queda sin evaluar. Puedes abrir el origen o editar el archivo.

### Contracts & quickstart

Esta pantalla reúne los contratos y documentos quickstart de cada funcionalidad. Reconoce contratos en Markdown, YAML, JSON y Protocol Buffers dentro de la carpeta `contracts/` de una funcionalidad. En `api-contract.md`, puede presentar como operaciones encabezados como `POST /payments`, junto con el texto de petición y respuesta.

### Workflow

Workflow resume las etapas declaradas en archivos YAML de Spec Kit bajo `.specify/workflows/`. Describe la configuración del flujo; no afirma que se haya ejecutado una etapa o un comando.

## Revisar

### KPIs

KPIs resume las casillas de tareas, los requisitos con referencias explícitas desde historias o tareas, las casillas de checklists y la presencia de `spec.md` por funcionalidad. Cada indicador muestra su numerador y denominador y enlaza con la pantalla donde se puede revisar la evidencia. El desglose por funcionalidad aplica las mismas definiciones. Las métricas describen los archivos actuales: no estiman velocidad, calendario ni una puntuación general de calidad. Los artefactos de extensiones quedan fuera y siguen en **Extension files**. Si no hay datos fuente para un indicador, aparece como «Sin evaluar».

### Traceability

Traceability conecta requisitos, historias y tareas cuando los documentos de una funcionalidad incluyen referencias explícitas a sus identificadores. También lista los requisitos sin una relación detectada. La similitud entre textos o su cercanía no crea enlaces. Cada elemento y referencia lleva a su fuente.

### Extension files

Extension files mantiene agrupadas las salidas por extensión. Elige una para consultar solo sus artefactos. SpecLens detecta carpetas de salida bajo `specs/` y lee archivos de texto compatibles. Para otras rutas, decláralas en `.speclens.json`; consulta el [ejemplo de configuración del README](../README.md#archivos-de-extensiones). Un adaptador registrado por SpecLens puede añadir una vista estructurada para un formato conocido. El lector no ejecuta código de extensiones.

### Diagrams

Diagrams muestra los bloques Mermaid escritos en los documentos de las funcionalidades. Puedes filtrar por funcionalidad, seleccionar un diagrama, abrir su origen o consultar el texto Mermaid. SpecLens representa los diagramas documentados; no los deduce de la prosa.

### History

History muestra hasta las 50 revisiones Git más recientes que modificaron artefactos de especificación reconocidos. Selecciona una revisión para consultar los cambios en sus documentos. El historial es una captura local: abrir una carpeta desde el navegador no proporciona historial Git y los cambios sin commit no aparecen como revisiones.

## Controles comunes

- **Open project** selecciona o cambia la carpeta del proyecto.
- **Search** busca nombres de funcionalidades, encabezados de documentos, requisitos y títulos de artefactos de extensiones.
- **Theme** cambia entre la apariencia clara y oscura.
- **Edit source** abre el archivo original. La CLI local permite guardar cambios; el acceso a carpetas desde el navegador también puede guardar si el navegador concede permiso de escritura. Los sitios estáticos son de solo lectura.
- **Static build** crea una captura de los artefactos reconocidos. Revisa su contenido antes de compartirla.

Los archivos del proyecto siguen siendo la fuente de verdad. SpecLens muestra la información que reconoce y mantiene los enlaces al origen.
