# Quickstart: Spec Kit Task Explorer

From the repository root:

1. Run `node --test` and confirm parser, page, filtering, and source-navigation tests pass.
2. Run `node server.mjs` and open `http://localhost:4400`.
3. Select **Tasks** in the project navigation.
4. Confirm the sample Payments work is grouped by its authored phases and user-story headings, with the same checked/unchecked status as `tasks.md`.
5. Filter to Payments and then to **Open**; confirm the visible list and counts contain only unchecked Payments tasks.
6. Activate a task's source action and confirm the Payments feature reader opens the corresponding one-based line in `specs/payments/tasks.md`.
7. Check keyboard navigation, dark mode, and a 320-pixel viewport; task rows and source actions should remain usable without horizontal page overflow.
8. Select a feature with a flat task list and confirm those tasks remain visible under an ungrouped phase/story heading.

The view is read-only. Source checkboxes are not changed, and task IDs, priorities, and story labels are shown only when authored in the task document.
