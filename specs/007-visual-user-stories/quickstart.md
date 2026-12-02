# Quickstart: Visual User Story Cards

From the repository root:

1. Run `node --test` and confirm the parser and app tests pass.
2. Run `node server.mjs` and open `http://localhost:4400`.
3. Select **Features** → **Authentication** → **Specification**.
4. Confirm the sign-in and account recovery stories appear as separate cards. The sign-in story should show its P1 priority and two Given/When/Then scenarios; the recovery story should report no structured scenarios without fabricating any.
5. Activate a scenario step's source button and confirm the reader opens the corresponding one-based line in `specs/authentication/spec.md`.
6. Activate the Authentication story's **FR-001** link and confirm it opens the requirement definition at its source line. The card should contain only resolved, explicitly referenced requirements.
7. Check keyboard navigation, dark mode, and a 320-pixel viewport. Story cards and source actions should remain reachable without horizontal page overflow.
8. Confirm plan, tasks, data-model, architecture, and task Markdown documents retain their previous rendering and original source text is unchanged.

Expected behavior for incomplete or custom content: the matched story is still readable, only complete Given/When/Then groups are structured, and unmatched acceptance text remains visible as notes.
