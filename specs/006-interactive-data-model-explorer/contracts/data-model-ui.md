# Data Model Explorer UI Contract

## Model scope

- The Architecture page offers a labelled feature selector with one option per loaded feature and an `All features` option.
- The selected scope applies to model diagrams and source-plan links.
- Every rendered diagram names its owning feature and source document.

## Entity and relationship actions

- Each entity is a native focusable button with an accessible label including the entity name, feature, and source line.
- Each relationship is represented by a native focusable button containing its source entity, source cardinality, label when present, target cardinality, target entity, and source line.
- Activating an entity opens its entity declaration line; activating a relationship opens its relationship line.
- SVG paths are decorative and are not the only way to inspect or open a relationship.

## Supported and empty states

- A supported diagram renders all entities, declared attributes, and direct relationships.
- An unsupported ER diagram renders no partial model and provides a message, the unsupported line numbers, and an action to read its source document.
- A feature without a data model or supported ER diagram gets an explanatory empty state. A source action is present when a data-model document exists.
- All states remain navigable at narrow viewport widths by scrolling the model canvas horizontally.
