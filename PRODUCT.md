# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is a developer joining or reviewing a software project who needs to understand its intent before opening many separate files. Product teammates and other project reviewers also need to follow requirements, user stories, decisions, declared work, and architecture without relying on an IDE.

## Product Purpose

SpecLens turns the specification documents already present in a Spec Kit project into a visual, navigable way to understand the software. Success means a teammate can quickly find what the project intends to do, how its requirements and stories relate to declared tasks, and where each piece of information came from.

## Positioning

SpecLens is a local visual layer over spec-driven development. It reads and organizes the knowledge already written in project documents, preserves source locations, and makes explicit relationships easier to inspect. It does not generate application code, replace Spec Kit, manage agents, invent missing relationships, or claim that a command ran when the repository has no evidence of that result.

## Operating Context

People use SpecLens in a browser to read a loaded example or project folder, or start its local CLI preview for editing and Git-backed specification history. They can switch projects without restarting the preview. Static builds are read-only. Source documents remain local to the user's device in folder mode.

## Capabilities and Constraints

- Discover and read Spec Kit constitution, workflow configuration, feature Markdown, checklists, and supported Markdown, YAML, JSON, or Proto contracts.
- Present overview, features, user stories, clarifications, requirements, tasks, checklists, contracts, workflow evidence, traceability, architecture, and local specification history.
- Edit recognized source files from the relevant view in a writable local preview; saving changes the original file and refreshes the visual views. Editing does not execute Spec Kit commands or create artifacts.
- Parse only supported, explicit document conventions. Do not infer requirement-story-task relationships, command execution, validation results, or implementation state from wording or file presence alone.
- Preserve the local-first model. Folder contents are not uploaded to a service.
- Provide a readable interface that adapts to the available screen resolution and remains usable with keyboard navigation.

## Brand Commitments

- Product name: SpecLens.
- Product description from the original brief: “La capa visual de Spec-Driven Development.”
- The brief describes SpecLens as open source; a release plan and license have not been established in the current repository context.

## Evidence on Hand

- The repository contains the working browser UI, local CLI preview, parser, tests, and Spec Kit documents for SpecLens itself.
- The UI can be demonstrated with the included SpecLens project data and with a user's local Spec Kit project.
- No customer testimonials, adoption figures, benchmarks, or external validation are established. Do not invent them.

## Product Principles

- Read and understand before managing or generating work.
- Find recognized project artifacts automatically.
- Keep project files local by default.
- Preserve source wording and point back to its exact location.
- Show only relationships and workflow states supported by explicit evidence.

## Accessibility & Inclusion

The interface must remain readable at different viewport sizes, use comfortably legible text, and support keyboard navigation for reading and editing. No formal WCAG conformance target has been confirmed.
