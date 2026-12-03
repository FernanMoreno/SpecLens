---
name: speclens-diagrams
description: Create or improve multiple source-grounded Mermaid diagrams in Spec Kit feature documents for SpecLens to render and navigate.
metadata:
  short-description: Author source-grounded Mermaid diagrams
---

# SpecLens diagrams

Use this skill when someone asks to create, revise, or review diagrams for a project viewed in SpecLens.

## Workflow

1. Read the relevant feature documents first. Identify the documented actors, components, states, decisions, dependencies, and sequence before choosing a diagram type.
2. Create one or more diagrams only when they clarify different parts of the source. When multiple diagrams are requested, give each a distinct Markdown heading and its own `mermaid` fenced block; SpecLens presents each authored block as a selectable tab.
3. Use a Mermaid type that fits the evidence: flowcharts for process and branching, sequence diagrams for interactions, state diagrams for lifecycle, class or ER diagrams for declared structure, and timelines, Gantt, journeys, requirement diagrams, or charts for their matching content.
4. Include only facts supported by the project documents. Preserve explicit names and relationships. Do not infer a connection from naming or proximity; label uncertain or proposed content as such only when the user asks for proposals.
5. Keep each diagram focused and readable. Prefer clear labels, modest node counts, consistent names, and a short heading that explains the question the diagram answers. Split distinct stories into separate diagrams instead of making one dense canvas.
6. Avoid Mermaid `click` actions, HTML labels, remote assets, and embedded initialization/configuration directives. Source navigation and interaction belong to SpecLens controls, and the renderer applies its own safe configuration.
7. Check the Mermaid syntax and ensure every claim can be traced to the nearby source text. When the local SpecLens preview is available, open the Diagrams view, select each generated tab, inspect the render, and follow its source link.

## Boundaries

- Keep the original Markdown as the source of truth; edit only documents the user asked to change.
- Do not add a diagram merely to fill the page. If the documents do not support one, explain the missing evidence and ask what should be represented.
- Do not alter Spec Kit itself or claim a Spec Kit command was run unless there is evidence that it ran.
- `speclens agent setup` installs this skill for Claude Code projects and adds its import to `.claude/CLAUDE.md`.
