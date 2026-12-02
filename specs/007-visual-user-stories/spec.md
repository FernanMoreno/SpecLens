# Feature Specification: Visual User Story Cards

**Feature Branch**: `[007-visual-user-stories]`

**Created**: 2026-12-01

**Status**: Implemented

**Input**: User description: Represent visually the user stories and acceptance scenarios already written by GitHub Spec Kit, preserving those source documents as the source of truth.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read a feature through its stories (Priority: P1)

As a developer, product owner, or reviewer, I want the stories in a feature specification presented as clear visual cards so that I can understand the feature's intent without scanning the whole Markdown file linearly.

**Why this priority**: User stories are a core Spec Kit artifact and a primary unit of product intent. Turning them into readable visual cards directly fulfills SpecLens's role as a visual layer over Spec Kit.

**Independent Test**: Open a feature whose `spec.md` contains Spec Kit user-story headings and verify each story's title, priority, narrative, and story number appear as a distinct card.

**Acceptance Scenarios**:

1. **Given** a feature contains a recognized Spec Kit user story, **When** I open its specification, **Then** I see a card for that story with its authored title, priority, and narrative.
2. **Given** a story heading has a sequence number, **When** SpecLens labels its card, **Then** it shows a clearly generated convenience ID without changing the source document.
3. **Given** a feature contains multiple stories, **When** I read its specification, **Then** each story remains a separate card in document order and the surrounding specification remains readable.

---

### User Story 2 - Understand acceptance scenarios and verify their source (Priority: P1)

As a QA engineer or reviewer, I want explicit Given/When/Then acceptance scenarios shown as structured steps with direct source access so that I can understand and verify what the specification actually says.

**Why this priority**: Acceptance scenarios make story intent actionable for review and testing. Their visual presentation is a central example in the SpecLens product vision.

**Independent Test**: Open a story with complete Given/When/Then scenarios, verify every step appears verbatim and activate its source action to reach the original one-based line.

**Acceptance Scenarios**:

1. **Given** a story contains an `Acceptance Scenarios` or `Acceptance Criteria` section with complete Given/When/Then steps, **When** I view its card, **Then** each complete scenario is presented as a labeled sequence of the authored steps.
2. **Given** a story or scenario step is shown in a card, **When** I activate its source action by pointer or keyboard, **Then** the specification reader opens the corresponding source line.
3. **Given** a story explicitly references a uniquely defined requirement in the same feature, **When** I view its card, **Then** that requirement is shown as a navigable link to its definition.

---

### User Story 3 - Keep unrecognized story content readable (Priority: P2)

As a specification author or reader, I want incomplete or unfamiliar story content to remain readable so that the visual reader does not hide or invent meaning when a project uses a different template.

**Why this priority**: Spec Kit projects may customize templates or contain incomplete work. Preserving the Markdown reader makes visual interpretation safe and useful across these variations.

**Independent Test**: Open stories with no acceptance section, incomplete Given/When/Then steps, and unrelated story sections; verify the original text remains available and no missing step or scenario is fabricated.

**Acceptance Scenarios**:

1. **Given** a feature has no recognized user stories, **When** I open its spec, **Then** the existing Markdown remains readable and no story card is fabricated.
2. **Given** a story has incomplete or unrecognized acceptance content, **When** I open its card, **Then** the unmatched source text remains readable and no step is inferred.
3. **Given** I open a document other than `spec.md`, **When** I read it, **Then** it retains the existing document reader behavior.

### Edge Cases

- A story has no priority or narrative paragraph.
- Given, When, and Then appear on one line or on separate lines.
- A scenario is missing one or more of Given, When, or Then.
- An acceptance heading exists but has no scenarios.
- Multiple acceptance section names occur in one story.
- Story content includes code fences that contain words such as Given, When, or Then.
- A referenced requirement is unresolved or has a duplicate definition.
- A spec uses CRLF line endings or a UTF-8 byte order mark.
- The viewport is 320 pixels wide or the application uses dark mode.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The specification reader MUST present each recognized Spec Kit user story in `spec.md` as a separate visual card in source order.
- **FR-002**: Each story card MUST display the authored story title, narrative text, and priority when present, preserving the original Markdown as the source of truth.
- **FR-003**: Any convenience story ID MUST be identified as generated by SpecLens and MUST NOT be written into or presented as authored source text.
- **FR-004**: The reader MUST structure only complete Given/When/Then scenarios that appear within an explicitly labeled acceptance section in a story.
- **FR-005**: The reader MUST preserve unmatched, incomplete, or unrecognized acceptance text in a readable form and MUST NOT infer missing steps or scenarios.
- **FR-006**: Each rendered story and scenario step MUST retain a one-based reference to its source document and line.
- **FR-007**: Users MUST be able to open the corresponding source line for a rendered story and each scenario step using pointer or keyboard.
- **FR-008**: A requirement link MUST be shown only when a story explicitly references a uniquely defined requirement in the same feature; activating the link MUST open the requirement definition.
- **FR-009**: Documents other than `spec.md` MUST retain their existing reader presentation.
- **FR-010**: Visual story cards MUST remain readable, keyboard accessible, and source navigable on narrow screens and in dark mode.
- **FR-011**: Story parsing and presentation MUST be local-first, deterministic, read-only, and preserve the original document content.

### Key Entities *(include if feature involves data)*

- **User story card**: A visual representation of a recognized story heading, its narrative, optional priority, source reference, and any explicitly resolvable related requirement links.
- **Acceptance scenario**: A complete, explicitly authored Given/When/Then group under a story acceptance section, with a source reference for each step.
- **Acceptance note**: Original text under an acceptance section that cannot be safely represented as a complete scenario.
- **Source reference**: A project-relative document path and one-based line number.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every recognized user story in `spec.md` is rendered once as a card and appears in its original order.
- **SC-002**: Every complete Given/When/Then scenario under a recognized acceptance section is rendered with all three authored steps and no additional steps.
- **SC-003**: Every story and scenario source action opens its exact authored one-based line.
- **SC-004**: Incomplete or unrecognized acceptance content remains readable and produces no inferred scenario step.
- **SC-005**: At a 320-pixel viewport width, all card content and source actions remain reachable without horizontal page overflow.

## Assumptions

- This increment visualizes user stories already written in a Spec Kit `spec.md`; SpecLens does not generate or edit specs.
- The first supported story format follows Spec Kit's `### User Story N - ... (Priority: Pn)` convention.
- Acceptance groups are recognized only inside a story's explicitly titled `Acceptance Scenarios` or `Acceptance Criteria` section.
- Existing feature-scoped traceability rules determine whether a mentioned requirement is a uniquely defined navigable requirement.
- Markdown outside recognized story cards and the original source files remain available and unchanged.