# Story Card UI Contract

## Input

`renderMarkdown(markdown, options)` accepts the existing `focusLine` option plus optional `stories` parsed from that same `spec.md`. Each story supplies its one-based `source.line`, inclusive `endLine`, parsed narrative/scenarios, generated convenience ID, and optional explicitly resolved requirement source locations.

## Output

- Each matching story range is replaced by one semantic `<article>` card at the same document position.
- Story title, priority, and content are escaped/rendered as Markdown through existing safe rendering behavior.
- A complete scenario displays the authored Given, When, and Then text in that order; incomplete acceptance content is displayed as raw notes.
- Source actions are native buttons labeled with the destination line and carry feature, path, and one-based line data.
- Explicitly linked requirement buttons open the requirement definition in the same feature.
- If no parsed stories are supplied, existing Markdown rendering is unchanged.

## Accessibility and safety

- Cards use article and heading semantics; scenarios have accessible labels.
- Source and requirement actions are keyboard-operable buttons with visible focus styles.
- User-authored text is HTML escaped before rendering.
- The card layout reflows on narrow viewports and has dark-theme styling.
- No source file is modified.