---
name: speckit-traceability
description: Create or review Spec Kit feature documents with explicit links between requirements, user stories, and tasks so SpecLens can visualize traceability. Use when drafting or editing spec.md and tasks.md.
---

# Spec Kit traceability

Use this skill when creating or reviewing a Spec Kit feature and the user wants its requirements, user stories, and tasks connected in SpecLens. It supplements the normal Spec Kit workflow; it does not replace Spec Kit commands or change Spec Kit templates.

## Preserve the feature's intent

- Read the feature's existing spec.md, plan.md, and tasks.md before editing. Follow the established language, identifiers, story order, and document structure.
- Preserve the user's requirements and existing decisions. Never add a relationship merely to make the graph look complete.
- Keep changes in the feature documents. Do not modify Spec Kit source code, installed prompts, or templates unless the user separately asks for that.
- Do not rely on wording similarity, proximity, task phase headings, or transitive paths to create traceability.

## Author explicit references

SpecLens reads requirement definitions and user stories from spec.md. It creates edges from requirement IDs mentioned inside a story's section, and from requirement or story IDs written on a task line in tasks.md. References in plan.md alone do not create graph edges.

- Define each requirement once with a stable ID such as FR-001, NFR-001, or REQ-001. Keep identifiers unique within the feature.
- In the relevant user story section of spec.md, include the requirement ID in the narrative or an acceptance scenario. Keep it attached to the behavior it supports. For example: “Then the overview shows discovered features (FR-001).”
- For each task that belongs to a story, put the story marker on that task line, such as [US1] or [US-001]. SpecLens assigns story IDs from the order of the user-story headings, so US1 refers to the first story, US2 to the second, and so on.
- When a task directly implements a requirement, put that requirement ID on the same task line. For example: “- [ ] T005 [US1] Show discovered features in the overview (FR-001).”
- A heading such as “Implementation for User Story 1” does not link its tasks by itself. Add the story marker to each applicable task line.
- Keep IDs in ordinary Markdown text outside fenced code blocks. Use the canonical spelling FR-001, NFR-001, REQ-001, and US1/US-001 to make references easy to review.

## Check the result

Before finishing, compare every reference against its definition in the same feature:

- Confirm that requirement references resolve to exactly one requirement. Do not rely on duplicate or undefined IDs.
- Confirm that each US marker points to the intended story number and that the task truly belongs to that story.
- Confirm that each requirement-to-story reference appears inside that story's section in spec.md.
- Confirm that any task-to-requirement reference is on the task line itself.
- Identify requirements, stories, and tasks that remain unlinked. Leave them unlinked when no supported relationship exists; briefly report the gaps instead of inventing coverage.

When reporting completion, summarize the explicit links added or verified and mention any remaining unlinked items.
