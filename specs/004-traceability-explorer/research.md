# Research: Traceability Explorer

## Decision: Link by literal identifiers only

Create a link when a user story section or task checklist item contains a requirement token that resolves to one feature-local requirement definition, or when a task item names a feature-local generated story ID.

**Rationale**: Literal identifier references are reviewable and do not imply relationships that the author did not record. Text similarity and proximity are deliberately excluded.

**Alternatives considered**: Matching descriptions, titles, task order, or nearby sections would create plausible but unauthored relationships. Automatically linking every task to its nearest story would hide missing traceability.

## Decision: Keep all relationships feature-local

Each feature has an independent registry for requirement and story identifiers. A matching identifier in another feature cannot satisfy a mention.

**Rationale**: Requirement numbering commonly restarts per feature, and generated story keys also follow local heading numbers.

**Alternatives considered**: A project-global registry would create false cross-feature edges.

## Decision: Do not resolve duplicate requirement IDs to one target

Only a normalized requirement ID with exactly one definition creates a link. Duplicate targets remain unlinked and are already reported by the validation view.

**Rationale**: Choosing one of several definitions would make the visual graph claim a relationship the source cannot identify uniquely.

**Alternatives considered**: Linking to every duplicate would make one mention look like a deliberate link to multiple requirements; choosing the first would be arbitrary.

## Decision: Preserve evidence and endpoint locations

Each relation records the authored mention's path and line plus the source location of each endpoint. Results use stable ordering and do not mutate the project.

**Rationale**: The map is useful only when reviewers can verify the exact source behind both endpoints and the relationship.

**Alternatives considered**: Storing only endpoint IDs would lose context when IDs repeat and would prevent direct navigation to the evidence.

## Decision: Exclude fenced examples from semantic extraction

Requirement definitions, user story headings, and task checklist entries inside backtick or tilde fences are not interpreted as authored entities or links.

**Rationale**: Code examples must not create graph nodes or edges.

**Alternatives considered**: Raw text matching would add example content to the semantic project and produce false links.
