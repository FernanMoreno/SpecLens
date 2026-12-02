export const checkoutSpec = [
  "# Checkout",
  "",
  "## Summary",
  "",
  "Process orders from the cart.",
  "",
  "### User Story 1 - Buy an item (Priority: P1)",
  "",
  "As a customer, I want to pay for my cart so that my order is confirmed.",
  "",
  "## Functional Requirements",
  "- FR-001: Confirm a paid order.",
  "- NFR-001: Show confirmation within 2 seconds.",
  "",
  "## Unknown section",
  "Keep this authored section visible."
].join("\n");

export const checkoutTasks = [
  "# Tasks",
  "",
  "- [x] Add order confirmation",
  "- [ ] Send a receipt"
].join("\n");

export const specKitProjectFiles = [
  {
    path: ".specify/memory/constitution.md",
    content: "# Store principles\n\n## Privacy\n\nKeep customer data local."
  },
  { path: "specs/001-checkout/spec.md", content: checkoutSpec },
  { path: "specs/001-checkout/plan.md", content: "# Technical plan\n\nUse the Orders API." },
  { path: "specs/001-checkout/tasks.md", content: checkoutTasks },
  { path: "specs/002-draft/plan.md", content: "# Draft plan\n\nA feature without a specification yet." },
  { path: "specs/001-checkout/notes.md", content: "# Unknown document\n\nNot a recognized Spec Kit filename." }
];
