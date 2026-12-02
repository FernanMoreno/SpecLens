# Core API Contract

## Module

`@speclens/core` is an ES module with no runtime dependencies and no browser or filesystem I/O.

## `parseSpecKitProject(input)`

### Input

```ts
interface ParseSpecKitProjectInput {
  name: string;
  files: Array<{
    path: string;       // project-relative path
    content: string;    // decoded source text, preserved as supplied
    lastModified?: number;
  }>;
}
```

### Output

Returns a `SpecProject` containing project metadata, raw recognized document records (type, relative path, and content), feature records, and flattened requirement, story, and task collections. Each semantic record contains a repository-relative `source.path` and one-based `source.line`.

### Deterministic behavior

- Feature and document order follow their first appearance in the input; semantic items follow their source order within each document.
- Requirement duplicates are preserved as separate records.
- Unknown Markdown is not interpreted or removed from document text.
- No input object or content string is mutated.
- The parser does not perform I/O, network access, logging, or DOM access.

## Compatibility behavior

The portal may retain adapter-only labels such as `source` and `updated`, but it must render counts from the returned semantic collections and document strings. No API in this increment writes project files.
