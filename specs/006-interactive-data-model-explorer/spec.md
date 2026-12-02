# Feature Specification: Interactive Data Model Explorer

**Feature Branch**: `[006-interactive-data-model-explorer]`

**Created**: 2026-12-01

**Status**: Implemented

**Input**: User description: Continue the Visual Intelligence phase from the SpecLens product vision by visualizing data models already documented in project specifications, without inventing model details.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Explore a documented data model (Priority: P1)

As a developer or architect, I want to view a visual model for a feature so that I can understand its authored entities, attributes, and relationships without reading the whole document linearly.

**Why this priority**: Visualizing structured knowledge already present in specifications is a core part of the Visual Intelligence phase and makes the Architecture area useful for understanding the product.

**Independent Test**: Load a project containing a supported entity-relationship diagram, open Architecture, select its feature, and confirm every authored entity and relationship appears with its attributes and cardinality.

**Acceptance Scenarios**:

1. **Given** a feature contains a supported entity-relationship diagram in its data model document, **When** I select that feature in Architecture, **Then** I see the entities, their declared attributes, and each relationship with its authored cardinality.
2. **Given** I view all features, **When** more than one feature contains a supported model, **Then** each model remains identified with its owning feature and repeated entity names are not merged.

---

### User Story 2 - Verify model details in the source (Priority: P1)

As a reviewer, I want to open the source line for an entity or relationship so that I can confirm how the visual model was produced.

**Why this priority**: SpecLens must make its interpretation transparent and preserve the original specification as the source of truth.

**Independent Test**: Activate one entity and one relationship in a rendered model and verify the source reader opens the corresponding one-based line in the original document.

**Acceptance Scenarios**:

1. **Given** a rendered entity or attribute, **When** I activate it, **Then** the source reader opens the corresponding entity declaration in the original data model document.
2. **Given** a rendered relationship, **When** I activate it, **Then** the source reader opens the line where that relationship is documented.
3. **Given** I use only a keyboard, **When** I navigate and activate model elements, **Then** the same source actions remain available.

---

### User Story 3 - Understand missing or unsupported models (Priority: P2)

As a product stakeholder, I want to know when a feature has no visualizable model so that an empty view is not mistaken for a missing or broken feature.

**Why this priority**: Spec Kit projects are intentionally flexible and many features will not contain data models or diagrams.

**Independent Test**: Open Architecture for a feature with no supported diagram and for a feature with unsupported diagram syntax; verify each state explains what was found and provides access to its source document.

**Acceptance Scenarios**:

1. **Given** a feature has no data model document or no supported diagram, **When** I select it, **Then** Architecture explains that there is no visual model and offers the relevant source document when one exists.
2. **Given** a diagram contains syntax outside the supported subset, **When** I open its feature, **Then** SpecLens clearly labels the diagram as unsupported and keeps the original document readable.

---

### Edge Cases

- Multiple Mermaid ER diagrams occur in one feature document.
- The same entity name appears in different features.
- A relationship line references an entity with no separate attribute block.
- An entity has no attributes or a relationship has no label.
- A diagram mixes supported lines with unsupported syntax.
- The model is wider or taller than the viewport.
- A feature has a model document but it contains only prose or tables.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Architecture MUST discover data model documents for the loaded features and allow users to select one feature or all features.
- **FR-002**: Architecture MUST visualize entities, declared attributes, and relationships from explicitly authored Mermaid entity-relationship diagrams in a data model document.
- **FR-003**: The visual model MUST preserve each relationship's authored cardinality and optional label.
- **FR-004**: The visual model MUST NOT infer entities, attributes, or relationships from prose, naming similarity, task references, or other diagrams.
- **FR-005**: Models from different features MUST remain distinguishable even when entity names repeat.
- **FR-006**: Each rendered entity and relationship MUST retain the source document and one-based source line from which it was read.
- **FR-007**: Users MUST be able to open an entity's declaration and a relationship's definition in the source reader using pointer or keyboard.
- **FR-008**: Unsupported ER diagram syntax MUST be identified to the user and MUST remain available in the original source reader.
- **FR-009**: When no supported model exists, Architecture MUST show an explanatory empty state and provide a source-document action when possible.
- **FR-010**: The model view MUST remain readable on narrow screens and preserve access to all model elements and source actions.
- **FR-011**: The feature MUST be local-first, read-only, deterministic for a given project, and preserve source files.

### Key Entities *(include if feature involves data)*

- **Data model**: A feature-local view of entities, attributes, and relationships explicitly declared in a supported ER diagram.
- **Model entity**: A named entity with zero or more declared attributes and a source location.
- **Model relationship**: A declared association between entities, including its cardinality, optional label, and source location.
- **Model scope**: One selected feature or all loaded features.
- **Unsupported diagram**: A discovered ER diagram whose syntax cannot be fully represented by the visual model.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every entity, attribute, and relationship in the supported diagram subset appears in the corresponding visual model, with no additional model elements.
- **SC-002**: Every rendered entity and relationship opens its exact authored source line.
- **SC-003**: Repeated entity names remain distinguishable when multiple feature models are shown together.
- **SC-004**: Users can distinguish a missing model from an unsupported diagram without relying on an empty canvas alone.
- **SC-005**: All model elements and source actions remain reachable at a 320-pixel viewport width.

## Assumptions

- Mermaid `erDiagram` blocks inside `data-model.md` are the first supported diagram source for this increment.
- Supported syntax is limited to entity declarations with simple attributes and direct relationship declarations with Mermaid cardinalities and optional labels.
- Unsupported syntax is preserved in the regular document reader; SpecLens does not attempt partial interpretation that could change a diagram's meaning.
- Mermaid source text remains the source of truth. SpecLens does not edit or generate model definitions.
- A feature without `data-model.md` remains valid and receives a clear empty state.
