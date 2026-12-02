# Quickstart: API Contract Explorer

From the repository root:

1. Run `node --test` and confirm the parser and reader tests pass.
2. Run `node server.mjs` and open `http://localhost:4400`.
3. Select **Features** → **Payments** → **API contracts**.
4. Confirm `POST /payments` and `GET /payments/{paymentId}` appear as separate operations in source order, with request/response Markdown and code samples retained in each body.
5. Activate an operation's source button and confirm the reader opens the corresponding one-based line in the original `api-contract.md`.
6. Confirm the preamble, unsupported headings, and any text after the operations remain in their original order and readable.
7. Check keyboard navigation, dark mode, and a 320-pixel viewport; cards and source actions should remain usable without horizontal page overflow.
8. Confirm all documents remain read-only and documents other than `api-contract.md` retain their existing reader behavior.

Fallback scenario: when no supported operation heading exists, the full original contract is rendered with the generic Markdown reader and no card is fabricated.
