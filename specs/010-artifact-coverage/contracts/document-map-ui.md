# UI Contract: Project Document Map

## Placement

- The map appears on Project Overview below the existing feature cards.
- Heading: **Specification documents**.
- Supporting text explains that the map lists files SpecLens recognizes and that optional documents may be absent without indicating a problem.

## Feature card

- One card appears for each recognized feature, preserving project order.
- The feature ID and name identify the row.
- The card shows the six supported document types: Specification, Technical plan, Tasks, Research, Data model, and API contracts.

## Document states

- Present: a keyboard-accessible native button with the document label, a visible present marker, and the existing `data-feature` and `data-doc` navigation attributes.
- Not present: a non-interactive neutral label with text such as “Not present”. Do not show error coloring, a percentage, or “incomplete”.
- The empty project state says no recognized feature documents are available yet.

## Responsive behavior

- Document entries wrap within the feature card.
- On narrow screens the document entries use two columns and the page does not gain horizontal overflow.
- Dark theme and visible keyboard focus follow the existing app design tokens.
