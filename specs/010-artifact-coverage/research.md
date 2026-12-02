# Research: Spec Artifact Map

## Decision 1: Use the existing feature document model

The core parser already exposes each recognized feature's `documents` and `docs` collections. The map can derive presence from those collections and avoid a second scan or parser contract.

**Rationale**: One source model keeps the overview aligned with the feature reader and avoids inconsistent document counts.

**Alternatives considered**: Add a new document index to the core model. This duplicates data the parser already provides.

## Decision 2: Show the supported document types with neutral absence states

Use the six current reader types: `spec`, `plan`, `tasks`, `research`, `data-model`, and `api-contract`. A missing type is displayed as not present in the workspace; it is not counted as an error or a completeness failure.

**Rationale**: Spec Kit projects vary in the companion artifacts they keep, and the product idea explicitly says not every project needs every document.

**Alternatives considered**: Hide absent types, or report a document completeness percentage. Hiding them would not reveal the shape of the workspace; a percentage would imply a prescribed target.

## Decision 3: Keep the map on Project Overview and reuse reader navigation

Render the feature/document map as an overview section. Present document controls reuse the existing feature and document navigation data attributes. Absent types remain non-interactive.

**Rationale**: This adds project-wide discovery without another destination or a parallel reading flow.

**Alternatives considered**: Add a dedicated page or a new document route. The overview is the natural global entry point, and the current reader already handles every supported document.

## Decision 4: Make the overview map work as stacked feature cards on narrow screens

Present document types and absent types should wrap within each feature card; at narrow widths, artifact labels use a two-column layout.

**Rationale**: A wide matrix would require horizontal scrolling and make the project's overview harder to scan on mobile.

**Alternatives considered**: A fixed multi-column table. It was rejected because six document columns do not fit a 320-pixel viewport.
