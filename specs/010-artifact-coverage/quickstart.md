# Quickstart: Spec Artifact Map

From the repository root:

1. Run `node --test` and confirm document-map tests pass.
2. Run `node server.mjs` and open `http://localhost:4400`.
3. On Overview, scroll to **Specification documents**.
4. Confirm each sample feature lists the supported documents detected in its model.
5. Confirm absent types say **Not present** without a warning, error, or completion percentage.
6. Activate a present document, such as Payments **API contracts**, and confirm the matching feature reader opens.
7. Check keyboard focus and dark mode. At a 320-pixel viewport, inspect both Overview and an opened feature document; artifact entries should remain understandable, reader tabs may scroll within their strip, and the page should have no horizontal overflow.
8. Use a project with no recognized feature documents in the UI tests and confirm the empty state is explicit.

The map is read-only. It describes only the six document types SpecLens currently recognizes; missing optional artifacts do not indicate an error.
