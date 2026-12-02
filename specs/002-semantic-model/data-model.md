# Semantic Model

All paths are relative to the selected project root. Line numbers are one-based. Raw document contents are retained as supplied.

## Project

- `name: string` — selected root folder or project label.
- `source: string` — adapter label for the current browser UI.
- `constitution?: Document` — original constitution content and its relative source path when found.
- `features: Feature[]` — discovered feature folders with at least one recognized document.
- `requirements: Requirement[]` — all requirement occurrences across features, including repeated IDs.
- `userStories: UserStory[]` — all parseable user story headings.
- `tasks: Task[]` — all checkbox tasks from feature task documents.

## Feature

- `id: string` — numeric folder prefix when present; otherwise a one-based, zero-padded ordinal.
- `slug: string` — feature folder name.
- `name: string` — first H1 title, falling back to a humanized folder name.
- `description: string` — first paragraph under Summary or Overview when present.
- `progress: number` — completed tasks divided by all checkbox tasks, rounded to a whole percent; 0 when none exist.
- `updated?: string` — adapter-provided display label when available.
- `documents: Document[]` — recognized raw document text with its relative source path, unchanged.
- `docs: Record<DocumentType, string>` — convenience map for existing reader views; values equal the matching document's original content.
- `requirements: Requirement[]`, `userStories: UserStory[]`, `tasks: Task[]` — items owned by the feature.

## Requirement

- `id: string` — authored `FR-*`, `NFR-*`, or `REQ-*` identifier, retaining its spelling except uppercasing the family prefix.
- `description: string` — authored text after the identifier.
- `type: "Functional" | "Non-functional"` — NFR IDs are non-functional; FR and REQ IDs are functional.
- `feature: string`, `featureSlug: string` — source feature identity.
- `source: SourceReference` — source path and line of this occurrence.

## UserStory

- `id: string` — convenience `US-###` sequence identifier.
- `idOrigin: "generated"` — explicitly indicates the convenience ID was not authored.
- `sourceHeading: string` — original complete heading text.
- `title: string`, `priority?: string`, `description: string` — parsed title, priority, and body text.
- `feature: string`, `featureSlug: string`, `source: SourceReference`.

## Task

- `description: string` — authored checklist item text, including any labels.
- `completed: boolean` — checkbox state.
- `feature: string`, `featureSlug: string`, `source: SourceReference`.

## Document, SourceReference, and DocumentType

- `Document`: `{ type: DocumentType; path: string; content: string; lastModified?: number }`.
- `SourceReference`: `{ path: string; line: number }`.
- `DocumentType`: `spec | plan | tasks | research | data-model | api-contract`.

## Error and tolerance behavior

- Invalid or unrecognized semantic lines are not emitted as semantic items; the raw document remains intact.
- Duplicate requirement identifiers produce multiple `Requirement` entries with distinct source locations.
- A project without features returns empty collections and any constitution found.
- Feature folders with any recognized document are retained, even without `spec.md`.
