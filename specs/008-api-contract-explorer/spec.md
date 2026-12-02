# Feature Specification: API Contract Explorer

**Feature Branch**: `[008-api-contract-explorer]`

**Created**: 2026-12-02

**Status**: Implemented

**Input**: User direction: Continue SpecLens as a visual representation of the work and artifacts produced in a Spec Kit project, starting with API contract documents already recognized by the reader.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Scan documented API operations (Priority: P1)

As a developer or reviewer, I want explicitly documented API operations shown as clear visual sections so that I can scan methods and paths without losing the request, response, and explanatory details already written in the contract.

**Why this priority**: API contracts are an existing SpecLens document type and a meaningful Spec Kit artifact. Visualizing their authored operations extends the reader over the work already present in the project.

**Independent Test**: Open an `api-contract.md` containing multiple supported operation headings and verify that each heading and its full authored Markdown body appears in a separate operation card in source order.

**Acceptance Scenarios**:

1. **Given** an API contract contains a Markdown heading with an explicit supported HTTP method and path, **When** I open that document, **Then** the operation is shown with its method, exact path, optional authored heading title, and Markdown body.
2. **Given** an API contract contains multiple recognized operations, **When** I read the visual view, **Then** each operation appears once in source order and its body ends before the next operation or enclosing non-operation section.
3. **Given** an operation card is visible, **When** I activate its source action by pointer or keyboard, **Then** the reader opens the original contract at that operation's authored source line.

---

### User Story 2 - Preserve contract content the viewer cannot classify (Priority: P1)

As a specification author or reader, I want headings and content that do not match the supported operation format to remain in the document view so that SpecLens never hides contract details or presents inferred API meaning as authored fact.

**Why this priority**: API contract formats vary between teams. A useful visual layer must remain trustworthy when a document uses custom headings, prose, or examples that are not recognizable operations.

**Independent Test**: Open contracts containing prose before and after operations, unsupported headings, and method/path text inside code fences; verify that unclassified content stays readable and only explicit supported headings become cards.

**Acceptance Scenarios**:

1. **Given** an API contract contains text outside recognized operation sections, **When** I open it, **Then** that text remains available in the original document order.
2. **Given** a method and path appear only in prose, a code fence, or an unsupported heading, **When** I open the contract, **Then** SpecLens does not create an operation card from them.
3. **Given** a contract contains no recognized operation headings, **When** I open it, **Then** the full document remains readable through the existing Markdown view.

---

### User Story 3 - Read operations comfortably in the existing project view (Priority: P2)

As a developer, I want operation sections to fit the existing reader, keyboard, dark theme, and narrow-screen behavior so that I can review API details in the same project context as the other Spec Kit artifacts.

**Why this priority**: Operation cards should feel like a natural extension of SpecLens and preserve the accessible, local-first reading experience.

**Independent Test**: Open a contract with request and response examples using keyboard navigation, dark mode, and a 320-pixel-wide viewport; verify the source action and all content remain reachable without horizontal page overflow.

**Acceptance Scenarios**:

1. **Given** I navigate to an operation source action by keyboard, **When** I activate it, **Then** the reader opens the corresponding one-based line in the original contract.
2. **Given** the application is in dark mode or shown at a narrow viewport, **When** I read an operation card, **Then** the method, path, body, and source action remain legible and usable.

### Edge Cases

- An operation heading has no body or optional title.
- A heading includes a method not in the supported HTTP method set.
- A supported method/path pattern occurs inside a code fence.
- A nested heading appears in an operation body, or a peer/ancestor section heading starts a new non-operation section.
- A path contains braces, underscores, hyphens, or percent-encoded characters.
- The document uses CRLF line endings or a UTF-8 byte order mark.
- The document has no recognized operation headings.
- An operation spans a focused source line other than its heading.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The reader MUST recognize explicitly authored API operation headings in `api-contract.md` documents when a Markdown heading contains a supported HTTP method followed by a path.
- **FR-002**: The reader MUST display each recognized operation's authored method, exact path, optional authored title, and all Markdown content within that operation's source range.
- **FR-003**: The reader MUST preserve source order and retain one-based source line references for each operation and its rendered body.
- **FR-004**: Users MUST be able to open the original operation heading line using a pointer- and keyboard-accessible source action.
- **FR-005**: The reader MUST recognize operations only from supported headings outside fenced code blocks; it MUST NOT infer operations from prose or examples.
- **FR-006**: The reader MUST leave content outside recognized operation ranges readable in the original order and MUST preserve the complete original API contract as the source of truth.
- **FR-007**: Documents other than `api-contract.md` MUST retain their existing reader behavior.
- **FR-008**: When no operation heading is recognized, the full original document MUST remain readable without fabricated cards.
- **FR-009**: API operation cards MUST remain readable, keyboard accessible, and source navigable in dark mode and on narrow screens.
- **FR-010**: Parsing and presentation MUST remain local-first, deterministic, read-only, and introduce no competing copy of contract content.

### Key Entities *(include if feature involves data)*

- **API operation**: A visual representation of a recognized heading, including its authored method, exact path, optional title, source range, and Markdown body.
- **Source range**: The one-based start and inclusive end line in the original API contract associated with an operation.
- **Unclassified contract content**: Any original document content outside operation cards or content that does not match the supported heading rule.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every supported, explicitly authored operation heading outside code fences is rendered exactly once and in source order.
- **SC-002**: Every operation card shows the exact method, path, optional title, and complete authored body within its source range.
- **SC-003**: Activating an operation source action opens the original `api-contract.md` at the operation heading's one-based line.
- **SC-004**: Unclassified prose, unsupported headings, and fenced examples remain readable and create no operation cards.
- **SC-005**: A contract with no recognized headings remains fully readable, and a 320-pixel viewport has no horizontal page overflow.

## Assumptions

- The project may keep an `api-contract.md` as part of its Spec Kit documents; SpecLens only reads and presents that existing artifact.
- The first supported operation format is an ATX Markdown heading containing an explicit method and path, such as `### POST /payments` or `## GET /payments/{paymentId} — Read a payment`.
- Supported methods are `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`, and `TRACE`.
- An operation body continues until the next recognized operation heading or a same-level or ancestor Markdown heading that begins a different section; deeper subsections remain part of the operation body.
- Other Markdown remains available in the regular document view. The viewer does not edit the contract or generate an API schema.
