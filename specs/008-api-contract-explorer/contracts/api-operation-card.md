# Contract: API Operation Card

## Inputs

- The active feature's existing `api-contract.md` Markdown text.
- API operation records returned by the shared project parser.
- The existing focus line, source path, and feature navigation state.

## Recognition

- Recognize ATX headings at levels 2–6 only, outside fenced code blocks.
- The heading text must start with a supported HTTP method, whitespace, and a non-empty path beginning with `/`.
- An optional authored title may follow ` — `, ` – `, or ` - `.
- Method matching is case-insensitive; rendered methods are uppercase.
- Paths and titles are escaped in HTML and rendered exactly as authored.
- Unsupported method/path headings remain ordinary Markdown headings.

## Source ranges

- `source.line` is the one-based operation heading line.
- `bodyStartLine` is the line immediately after the heading.
- `endLine` is inclusive and stops before the next recognized operation heading or a non-operation heading at the same or shallower level.
- The operation card includes the method/path heading; its body is rendered through the existing Markdown renderer with the correct source line offset.
- The source action opens the original contract at `source.line`.

## Preservation and accessibility

- Only a recognized operation heading and its owned source range are replaced by a card.
- Markdown outside the range uses the generic reader and remains in source order.
- With zero recognized operations, rendering is unchanged from the generic Markdown reader.
- The source action is a native keyboard-accessible button with visible focus styling.
- Card layout supports narrow screens and dark mode.
- No API schema, documentation text, or generated identifier is written to the project.
