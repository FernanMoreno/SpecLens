# Research: Spec Validation

## Decision: Reuse the parsed project model and raw document content

The validator accepts the existing `SpecProject` object and reads each feature's recognized `documents` records. It does not read files, the DOM, or the network.

**Rationale**: This preserves the local-first boundary and makes validation independently testable. The model retains the original Markdown needed for exact source locations.

**Alternatives considered**: Adding validation during parsing would make parsing results harder to reuse and mix parsing with diagnostics. Reading files inside the validator would couple the core package to a runtime.

## Decision: Scope definitions and resolution to one feature

Build one normalized definition set per feature. A token in a different feature cannot satisfy a reference, and the same ID in separate features is permitted.

**Rationale**: Spec Kit feature specifications commonly restart IDs at `FR-001`; feature-local scope avoids false duplicate and resolution results.

**Alternatives considered**: A project-global registry would incorrectly treat normal feature-local numbering as a conflict.

## Decision: Skip Markdown fenced code while scanning

Recognize backtick and tilde fences with at least three markers, permit up to three leading spaces, and close only with the same marker character and at least the opening fence length.

**Rationale**: Examples in fenced code are not authored definitions or references. Matching Markdown fence behavior also handles longer fences without terminating a block early.

**Alternatives considered**: Searching raw text would report examples as broken references; ignoring only triple-backtick blocks would miss common tilde fences.

## Decision: Return stable, source-located issues

Issues use fixed codes (`DUPLICATE_REQUIREMENT_ID`, `UNRESOLVED_REQUIREMENT_REFERENCE`), severity `error`, the authored identifier, feature identity, primary `source`, and all duplicate definition `sources`. Sort the result before returning it.

**Rationale**: Stable output supports consistent UI presentation and tests while retaining every location required to repair a duplicate.

**Alternatives considered**: Free-form messages without codes would make issue handling and future localization brittle; reporting duplicates as separate pairwise issues would create noisy results for IDs repeated more than twice.

## Decision: Render source-line markers in the existing Markdown reader

Add source line data attributes to rendered Markdown blocks and to each soft-wrapped paragraph line. Validation navigation will select a feature document, show a line notice, scroll to the matching marker, and apply a highlight class.

**Rationale**: The product already renders a read-only Markdown view. Line anchors make a finding actionable without altering the source.

**Alternatives considered**: Showing a line number only in a banner does not bring the user to the finding. Rendering a second raw-text editor would duplicate the reader and lose Markdown context.
