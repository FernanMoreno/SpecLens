import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../packages/core/index.js";
import { extractDataModelDiagrams, extractMermaidDiagrams, extractTraceabilityLinks, parseSpecKitProject, validateSpecKitProject } from "../packages/core/index.js";
import { checkoutSpec, specKitProjectFiles } from "./fixtures/spec-kit-project.js";

test("builds a project model with constitution, feature metadata, and raw documents", () => {
  const project = parseSpecKitProject({ name: "Store", files: specKitProjectFiles });

  assert.equal(project.name, "Store");
  assert.equal(project.adapter, "spec-kit");
  assert.equal(project.constitution.content, "# Store principles\n\n## Privacy\n\nKeep customer data local.");
  assert.equal(project.constitution.path, ".specify/memory/constitution.md");
  assert.equal(project.features.length, 2);

  const checkout = project.features[0];
  assert.equal(checkout.id, "001");
  assert.equal(checkout.slug, "001-checkout");
  assert.equal(checkout.name, "Checkout");
  assert.equal(checkout.description, "Process orders from the cart.");
  assert.equal(checkout.docs.spec, checkoutSpec);
  assert.deepEqual(checkout.documents.map(document => document.path), [
    "specs/001-checkout/spec.md",
    "specs/001-checkout/plan.md",
    "specs/001-checkout/tasks.md"
  ]);
  assert.equal(project.features[1].name, "Draft");
  assert.deepEqual(project.features[1].requirements, []);
});

test("parses checklists, quickstarts, nested contracts, and workflow evidence without inventing command results", () => {
  const project = parseSpecKitProject({
    name: "Coverage fixture",
    files: [
      { path: ".specify/memory/constitution.md", content: "# Principles" },
      { path: "specs/001-checkout/spec.md", content: "# Checkout\n\n### User Story 1 - Buy (Priority: P1)\n\nA story." },
      { path: "specs/001-checkout/plan.md", content: "# Plan" },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks\n\n- [x] Implement the reader\n- [ ] Add the filters" },
      { path: "specs/001-checkout/api-contract.md", content: "# Legacy API\n\n## GET /legacy\n\nReturns the legacy resource." },
      { path: "specs/001-checkout/quickstart.md", content: "# Quickstart" },
      { path: "specs/001-checkout/contracts/api/openapi.yaml", content: "openapi: 3.1.0\npaths: {}" },
      { path: "specs/001-checkout/contracts/schema.json", content: "{\"type\":\"object\"}" },
      { path: "specs/001-checkout/checklists/requirements.md", content: "# Requirements\n\n## Quality\n- [x] Clear scope\n- [ ] Tested behavior\n\n```md\n- [ ] Example only\n```" },
      { path: "specs/001-checkout/checklists/api/review.md", content: "# API Review\n\n- [X] Auth documented" },
      { path: ".specify/workflows/speckit/workflow.yml", content: "workflow:\n  name: Local cycle\nsteps:\n  - id: specify\n    command: speckit.specify\n  - id: review-spec\n    type: gate\n    verdict_input: review_spec\n    message: Review the spec" }
    ]
  });

  const feature = project.features[0];
  assert.equal(feature.docs.quickstart, "# Quickstart");
  assert.equal(feature.docs["api-contract"], "# Legacy API\n\n## GET /legacy\n\nReturns the legacy resource.");
  assert.deepEqual(core.extractApiOperations(project).filter(operation => operation.featureSlug === feature.slug).map(operation => [operation.method, operation.path]), [["GET", "/legacy"]]);
  assert.deepEqual(feature.contracts.map(file => [file.path, file.format]), [
    ["specs/001-checkout/contracts/api/openapi.yaml", "yaml"],
    ["specs/001-checkout/contracts/schema.json", "json"]
  ]);
  assert.deepEqual(feature.checklists.map(list => [list.kind, list.total, list.checked, list.unchecked, list.gate]), [
    ["builtin", 2, 1, 1, "open"],
    ["custom", 1, 1, 0, "passed"]
  ]);
  assert.deepEqual(feature.checklists[0].items.map(item => [item.text, item.checked, item.section, item.source.line]), [
    ["Clear scope", true, "Quality", 4],
    ["Tested behavior", false, "Quality", 5]
  ]);
  assert.deepEqual(project.workflowStages.map(stage => stage.id), [
    "constitution", "specify", "clarify", "plan", "checklist", "tasks", "analyze", "implement", "converge"
  ]);
  assert.equal(project.workflowStages.find(stage => stage.id === "checklist").state, "open");
  assert.equal(project.workflowStages.find(stage => stage.id === "implement").state, "progress");
  assert.equal(project.workflowStages.find(stage => stage.id === "analyze").state, "unrecorded");
  assert.equal(project.workflowStages.find(stage => stage.id === "converge").state, "unrecorded");
  assert.equal(project.configuredWorkflows.length, 1);
  assert.deepEqual(project.configuredWorkflows[0].steps.map(step => [step.id, step.kind, step.outcome]), [
    ["specify", "command", "unrecorded"],
    ["review-spec", "gate", "unrecorded"]
  ]);
  assert.deepEqual(project.configuredWorkflows[0].steps[1].source, {
    path: ".specify/workflows/speckit/workflow.yml",
    line: 6
  });
});

test("marks missing and empty checklist evidence as not evaluated", () => {
  const project = parseSpecKitProject({
    name: "No checklist",
    files: [
      { path: "specs/001-empty/spec.md", content: "# Empty" },
      { path: "specs/001-empty/checklists/empty.md", content: "# Empty checklist\n\nNo items." },
      { path: "specs/001-empty/checklists/nested/requirements.md", content: "# Nested checklist\n\n- [x] Reviewed" }
    ]
  });

  assert.equal(project.features[0].checklists[0].gate, "not-evaluated");
  assert.equal(project.features[0].checklists.find(item => item.path.endsWith("nested/requirements.md")).kind, "custom");
  assert.equal(project.workflowStages.find(stage => stage.id === "checklist").state, "not-evaluated");
  const missing = parseSpecKitProject({ name: "Missing", files: [
    { path: "specs/002-missing/spec.md", content: "# Missing" }
  ] });
  assert.equal(missing.workflowStages.find(stage => stage.id === "checklist").state, "not-evaluated");
});

test("returns empty semantic collections for a project with no recognized files", () => {
  const project = parseSpecKitProject({
    name: "Empty",
    files: [{ path: "notes.md", content: "# Loose notes" }]
  });

  assert.deepEqual(project.features, []);
  assert.deepEqual(project.requirements, []);
  assert.deepEqual(project.userStories, []);
  assert.deepEqual(project.tasks, []);
});

test("keeps Improve outputs as generic text and separates extension folders from feature documents", () => {
  const project = parseSpecKitProject({
    name: "Extension fixture",
    files: [
      { path: "specs/001-checkout/spec.md", content: "# Checkout" },
      { path: "specs/001-checkout/notes.md", content: "Feature-local note" },
      { path: "specs/quality-review/summary.txt", content: "Review summary" },
      { path: "specs/improves/001-reduce-retries.md", content: "---\nstatus: TODO\npriority: P1\ncategory: reliability\n---\n# Reduce retries" }
    ]
  });

  assert.deepEqual(project.extensions.map(extension => [extension.id, extension.adapter, extension.paths]), [
    ["improve", "generic", ["specs/improves"]],
    ["quality-review", "generic", ["specs/quality-review"]]
  ]);
  assert.deepEqual(project.extensionArtifacts.map(artifact => [artifact.extensionId, artifact.path]), [
    ["improve", "specs/improves/001-reduce-retries.md"],
    ["quality-review", "specs/quality-review/summary.txt"]
  ]);
  assert.equal(project.extensionArtifacts[0].status, "");
  assert.equal(project.extensionArtifacts[0].priority, "");
  assert.match(project.extensionArtifacts[0].content, /status: TODO/);
  assert.doesNotMatch(JSON.stringify(project.extensionArtifacts), /Feature-local note/);
});

test("keeps installed extensions visible before their outputs exist", () => {
  const project = parseSpecKitProject({
    name: "Installed extensions",
    files: [],
    installedExtensions: ["brownfield", "improve"]
  });

  assert.deepEqual(project.installedExtensions.map(extension => extension.id), ["brownfield", "improve"]);
  assert.deepEqual(project.extensions.find(extension => extension.id === "improve"), {
    id: "improve", name: "Improve", paths: ["specs/improves"], adapter: "generic"
  });
  assert.deepEqual(project.extensionArtifacts, []);
});

test("keeps incomplete story text without inventing a semantic story", () => {
  const spec = "# Checkout\n\n### User Story 1\n\nThe story heading is incomplete but must remain readable.";
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/001-checkout/spec.md", content: spec }]
  });

  assert.equal(project.userStories.length, 0);
  assert.equal(project.features[0].docs.spec, spec);
});

test("extracts requirements, stories, and tasks with one-based source locations", () => {
  const project = parseSpecKitProject({ name: "Store", files: specKitProjectFiles });
  const checkout = project.features[0];

  assert.deepEqual(project.requirements.map(item => [item.id, item.type, item.source]), [
    ["FR-001", "Functional", { path: "specs/001-checkout/spec.md", line: 12 }],
    ["NFR-001", "Non-functional", { path: "specs/001-checkout/spec.md", line: 13 }]
  ]);
  assert.equal(checkout.userStories.length, 1);
  assert.deepEqual(checkout.userStories[0], {
    id: "US-001",
    idOrigin: "generated",
    sourceHeading: "### User Story 1 - Buy an item (Priority: P1)",
    title: "Buy an item",
    priority: "P1",
    description: "As a customer, I want to pay for my cart so that my order is confirmed.",
    narrative: "As a customer, I want to pay for my cart so that my order is confirmed.",
    narrativeStartLine: 9,
    acceptanceScenarios: [],
    acceptanceNotes: [],
    otherContent: "",
    feature: "Checkout",
    featureSlug: "001-checkout",
    source: { path: "specs/001-checkout/spec.md", line: 7 },
    endLine: 10
  });
  assert.deepEqual(project.tasks.map(item => [item.description, item.completed, item.source]), [
    ["Add order confirmation", true, { path: "specs/001-checkout/tasks.md", line: 3 }],
    ["Send a receipt", false, { path: "specs/001-checkout/tasks.md", line: 4 }]
  ]);
  assert.equal(checkout.progress, 50);
});

test("parses story card narrative, source bounds, and only complete explicit acceptance scenarios", () => {
  const spec = [
    "# Checkout",
    "",
    "## User Stories",
    "",
    "### User Story 1 - Buy an item (Priority: P1)",
    "",
    "As a customer, I want to buy an item. This story covers FR-001.",
    "**Acceptance Scenarios**",
    "",
    "- **Given** an item is in the cart, **When** I confirm, **Then** the order is placed.",
    "- **Given** the cart is empty,",
    "  **When** I try to confirm,",
    "  **Then** I see a validation message.",
    "",
    "- **Given** a scenario is incomplete,",
    "  **When** it is not finished.",
    "",
    "**Custom Details**",
    "This additional context remains visible.",
    "",
    "### User Story 2 - View a receipt (Priority: P2)",
    "As a customer, I want to see my receipt."
  ].join("\n");
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/001-checkout/spec.md", content: spec }]
  });
  const [story, secondStory] = project.features[0].userStories;

  assert.equal(story.id, "US-001");
  assert.equal(story.idOrigin, "generated");
  assert.equal(story.narrative, "As a customer, I want to buy an item. This story covers FR-001.");
  assert.equal(story.narrativeStartLine, 7);
  assert.equal(story.endLine, 20);
  assert.equal(story.acceptanceStartLine, 8);
  assert.deepEqual(story.acceptanceScenarios.map(scenario => [
    scenario.index,
    scenario.given.text,
    scenario.given.source.line,
    scenario.when.text,
    scenario.when.source.line,
    scenario.then.text,
    scenario.then.source.line
  ]), [
    [1, "an item is in the cart,", 10, "I confirm,", 10, "the order is placed.", 10],
    [2, "the cart is empty,", 11, "I try to confirm,", 12, "I see a validation message.", 13]
  ]);
  assert.deepEqual(story.acceptanceNotes.map(note => [note.text, note.source.line]), [
    ["- **Given** a scenario is incomplete,", 15],
    ["  **When** it is not finished.", 16]
  ]);
  assert.equal(story.otherContent, "**Custom Details**\nThis additional context remains visible.");
  assert.equal(story.otherContentStartLine, 18);
  assert.equal(secondStory.narrative, "As a customer, I want to see my receipt.");
  assert.deepEqual(project.features[0].docs.spec, spec);
});

test("parses acceptance markers only in explicit acceptance sections and outside code fences", () => {
  const spec = [
    "# Checkout",
    "### User Story 1 - Example (Priority: P1)",
    "As a customer, I want an example.",
    "```md",
    "**Acceptance Scenarios**",
    "- **Given** sample, **When** copied, **Then** ignored.",
    "```",
    "**Acceptance Criteria**",
    "1. **Given** a customer, **When** they order, **Then** it succeeds.",
    "2. **Given** **When** a customer orders, **Then** it succeeds."
  ].join("\n");
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/001-checkout/spec.md", content: spec }]
  });
  const [story] = project.userStories;

  assert.equal(story.acceptanceScenarios.length, 1);
  assert.deepEqual(story.acceptanceScenarios[0].source, {
    path: "specs/001-checkout/spec.md",
    line: 9
  });
  assert.deepEqual(story.acceptanceNotes.map(note => [note.text, note.source.line]), [
    ["2. **Given** **When** a customer orders, **Then** it succeeds.", 10]
  ]);
  assert.doesNotMatch(story.acceptanceScenarios.map(scenario => JSON.stringify(scenario)).join(" "), /ignored/);
});

test("preserves source text and duplicate occurrences across BOM and CRLF input", () => {
  const spec = "\uFEFF# Payment\r\n\r\n## Summary\r\n\r\nHandle retries.\r\n\r\n### User Story 2: Retry a charge\r\nAs a customer, I want to retry a declined charge.\r\n\r\n- FR-005: Retry a declined charge.\r\n- FR-005: Record the retry outcome.\r\n\r\n## Unknown section\r\nKeep this text unchanged.\r\n";
  const tasks = "# Tasks\r\n\r\n- [x] Retry the charge\r\n- [ ] Record the outcome\r\n";
  const input = {
    name: "Billing",
    files: [
      { path: "specs/001-payment/spec.md", content: spec },
      { path: "specs/001-payment/tasks.md", content: tasks }
    ]
  };
  const originals = input.files.map(file => file.content);
  const project = parseSpecKitProject(input);
  const feature = project.features[0];

  assert.equal(feature.name, "Payment");
  assert.equal(feature.docs.spec, spec);
  assert.equal(feature.docs.tasks, tasks);
  assert.deepEqual(feature.requirements.map(item => [item.id, item.description, item.source.line]), [
    ["FR-005", "Retry a declined charge.", 10],
    ["FR-005", "Record the retry outcome.", 11]
  ]);
  assert.equal(feature.userStories[0].id, "US-002");
  assert.equal(feature.userStories[0].source.line, 7);
  assert.deepEqual(feature.tasks.map(item => [item.completed, item.source.line]), [[true, 3], [false, 4]]);
  assert.equal(feature.progress, 50);
  assert.deepEqual(input.files.map(file => file.content), originals);
});

test("produces identical semantic items for LF and CRLF source documents", () => {
  const content = "# Checkout\n\n### User Story 1 - Place an order (Priority: P1)\nAs a customer, I want an order confirmation.\n\n- FR-010: Confirm the order.\n\n- [x] Send confirmation\n- [ ] Create receipt";
  const parse = value => parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-checkout/spec.md", content: value },
      { path: "specs/001-checkout/tasks.md", content: value }
    ]
  });
  const lf = parse(content);
  const crlf = parse(content.replace(/\n/g, "\r\n"));
  const semanticItems = project => ({
    requirements: project.requirements.map(({ id, description, source }) => ({ id, description, source })),
    stories: project.userStories.map(({ id, title, priority, source }) => ({ id, title, priority, source })),
    tasks: project.tasks.map(({ description, completed, source }) => ({ description, completed, source }))
  });

  assert.deepEqual(semanticItems(crlf), semanticItems(lf));
});

test("reports one duplicate issue per feature-local ID with every authored definition location", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: [
          "# Checkout",
          "",
          "- **FR-001**: Confirm the order.",
          "- **fr_001**: Capture payment.",
          "- FR001: Send the receipt.",
          "- FR-002: Preserve a separate ID."
        ].join("\n")
      },
      { path: "specs/002-billing/spec.md", content: "# Billing\n\n- FR-001: Record an invoice." }
    ]
  });
  const original = structuredClone(project);

  const issues = validateSpecKitProject(project);

  assert.deepEqual(issues.map(issue => ({
    code: issue.code,
    severity: issue.severity,
    identifier: issue.identifier,
    feature: issue.feature,
    featureSlug: issue.featureSlug,
    source: issue.source,
    sources: issue.sources
  })), [{
    code: "DUPLICATE_REQUIREMENT_ID",
    severity: "error",
    identifier: "FR-001",
    feature: "Checkout",
    featureSlug: "001-checkout",
    source: { path: "specs/001-checkout/spec.md", line: 3 },
    sources: [
      { path: "specs/001-checkout/spec.md", line: 3 },
      { path: "specs/001-checkout/spec.md", line: 4 },
      { path: "specs/001-checkout/spec.md", line: 5 }
    ]
  }]);
  assert.deepEqual(validateSpecKitProject(project), issues);
  assert.deepEqual(project, original);
});

test("reports unresolved references outside backtick and tilde fences with exact source lines", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: "# Checkout\n\n- FR-001: Confirm an order."
      },
      {
        path: "specs/001-checkout/plan.md",
        content: [
          "# Plan",
          "",
          "FR-001, fr_001, and FR001 are all resolved.",
          "FR-002 is unresolved.",
          "```md",
          "FR-777 is an example.",
          "````",
          "~~~text",
          "REQ-888 is also an example.",
          "~~~~~",
          ""
        ].join("\n")
      },
      { path: "specs/001-checkout/research.md", content: "# Research\n\nSee NFR-009 and REQ_010." },
      { path: "specs/001-checkout/data-model.md", content: "# Model\n\nFR-003 belongs to this recognized file." },
      { path: "specs/001-checkout/api-contract.md", content: "# Contract\n\nREQ-011 belongs to this recognized file." },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks\n\nFR-001 stays resolved here." },
      { path: "specs/001-checkout/notes.md", content: "# Notes\n\nFR-999 is in an unrecognized file." },
      {
        path: "specs/002-billing/spec.md",
        content: "# Billing\n\n- FR-002: Create an invoice."
      },
      { path: "specs/002-billing/plan.md", content: "# Plan\n\nFR-001 exists only in another feature." }
    ]
  });

  const issues = validateSpecKitProject(project);

  assert.deepEqual(issues.map(issue => [issue.code, issue.identifier, issue.featureSlug, issue.source]), [
    ["UNRESOLVED_REQUIREMENT_REFERENCE", "REQ-011", "001-checkout", { path: "specs/001-checkout/api-contract.md", line: 3 }],
    ["UNRESOLVED_REQUIREMENT_REFERENCE", "FR-003", "001-checkout", { path: "specs/001-checkout/data-model.md", line: 3 }],
    ["UNRESOLVED_REQUIREMENT_REFERENCE", "FR-002", "001-checkout", { path: "specs/001-checkout/plan.md", line: 4 }],
    ["UNRESOLVED_REQUIREMENT_REFERENCE", "NFR-009", "001-checkout", { path: "specs/001-checkout/research.md", line: 3 }],
    ["UNRESOLVED_REQUIREMENT_REFERENCE", "REQ_010", "001-checkout", { path: "specs/001-checkout/research.md", line: 3 }],
    ["UNRESOLVED_REQUIREMENT_REFERENCE", "FR-001", "002-billing", { path: "specs/002-billing/plan.md", line: 3 }]
  ]);
  assert.ok(issues.every(issue => issue.sources.length === 1 && issue.sources[0].line === issue.source.line));
});

test("returns reference issues in stable order regardless of file input order", () => {
  const files = [
    { path: "specs/002-billing/spec.md", content: "# Billing\n\nREQ-003: Create invoice." },
    { path: "specs/002-billing/plan.md", content: "# Plan\n\nFR-002 comes first in this file.\nREQ-001 comes next." },
    { path: "specs/001-checkout/spec.md", content: "# Checkout" },
    { path: "specs/001-checkout/plan.md", content: "# Plan\n\nNFR-001 before FR-001.\nREQ-002" }
  ];
  const validate = projectFiles => validateSpecKitProject(parseSpecKitProject({ name: "Shop", files: projectFiles }));

  assert.deepEqual(validate(files), validate([...files].reverse()));
});

test("does not extract fenced code examples as authored requirement definitions", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{
      path: "specs/001-checkout/spec.md",
      content: [
        "# Checkout",
        "```markdown",
        "- FR-999: Example in a backtick fence.",
        "```",
        "~~~markdown",
        "- REQ-888: Example in a tilde fence.",
        "~~~",
        "- FR-001: Authored requirement."
      ].join("\n")
    }]
  });

  assert.deepEqual(project.requirements.map(({ id, source }) => [id, source.line]), [["FR-001", 8]]);
});

test("extracts explicit story-requirement, task-requirement, and task-story links with source evidence", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: [
          "# Checkout",
          "",
          "### User Story 1 - Place an order (Priority: P1)",
          "The flow must meet FR-001.",
          "",
          "### User Story 2 - Receive a receipt (Priority: P2)",
          "The receipt story references fr_002.",
          "",
          "## Functional Requirements",
          "- FR-001: Confirm an order.",
          "- FR_002: Generate a receipt."
        ].join("\n")
      },
      {
        path: "specs/001-checkout/tasks.md",
        content: [
          "# Tasks",
          "",
          "- [ ] Implement checkout (FR_001; US_001)",
          "- [x] Generate the receipt for US-2 and FR-002"
        ].join("\n")
      }
    ]
  });
  const original = structuredClone(project);
  const links = extractTraceabilityLinks(project);
  const summarize = items => items.map(link => [
    link.from.type,
    link.from.id || link.from.label,
    link.to.type,
    link.to.id || link.to.label,
    link.identifier,
    link.source
  ]);

  assert.deepEqual(summarize(links), [
    ["userStory", "US-001", "requirement", "FR-001", "FR-001", { path: "specs/001-checkout/spec.md", line: 4 }],
    ["userStory", "US-002", "requirement", "FR_002", "fr_002", { path: "specs/001-checkout/spec.md", line: 7 }],
    ["task", "Implement checkout (FR_001; US_001)", "requirement", "FR-001", "FR_001", { path: "specs/001-checkout/tasks.md", line: 3 }],
    ["userStory", "US-001", "task", "Implement checkout (FR_001; US_001)", "US_001", { path: "specs/001-checkout/tasks.md", line: 3 }],
    ["task", "Generate the receipt for US-2 and FR-002", "requirement", "FR_002", "FR-002", { path: "specs/001-checkout/tasks.md", line: 4 }],
    ["userStory", "US-002", "task", "Generate the receipt for US-2 and FR-002", "US-2", { path: "specs/001-checkout/tasks.md", line: 4 }]
  ]);
  assert.ok(links.every(link => link.explicit === true && link.relation === "references"));
  assert.deepEqual(extractTraceabilityLinks(project), links);
  assert.deepEqual(project, original);
});

test("does not create inferred, cross-feature, ambiguous, or fenced traceability links", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: [
          "# Checkout",
          "### User Story 1 - Place an order (Priority: P1)",
          "The wording matches checkout FR-003 without naming it.",
          "```md",
          "- FR-008: Example only.",
          "### User Story 8 - Example story (Priority: P3)",
          "FR-001 appears only in this code sample.",
          "```",
          "## Requirements",
          "- FR-009: An ambiguous requirement.",
          "- FR-009: A second ambiguous definition."
        ].join("\n")
      },
      {
        path: "specs/001-checkout/tasks.md",
        content: [
          "# Tasks",
          "- [ ] Similar wording for an order without IDs",
          "- [ ] Implement code sample",
          "  ```text",
          "  - [ ] Fake FR-009 US-001 task",
          "  ```",
          "- [ ] Mention FR-007 from another feature"
        ].join("\n")
      },
      {
        path: "specs/002-billing/spec.md",
        content: "# Billing\n\n- FR-007: Bill an order."
      },
      {
        path: "specs/002-billing/tasks.md",
        content: "# Tasks\n\n- [ ] Confirm payment"
      },
      {
        path: "specs/001-checkout/notes.md",
        content: "# Notes\n\nFR-007 US-001"
      }
    ]
  });

  assert.deepEqual(extractTraceabilityLinks(project), []);
  assert.equal(project.features[0].userStories.length, 1);
  assert.equal(project.features[0].tasks.length, 3);
});

test("extracts explicit Mermaid ER entities, attributes, relationships, and source lines", () => {
  const content = [
    "# Authentication model",
    "",
    "This prose mentions a SESSION that belongs to an ACCOUNT.",
    "```mermaid",
    "erDiagram",
    "  ACCOUNT ||--o{ SESSION : has",
    "  ACCOUNT {",
    "    string id PK",
    "    string email \"Verified address\"",
    "  }",
    "  SESSION {",
    "    string id PK",
    "    string accountId FK",
    "  }",
    "```",
    "```mermaid",
    "flowchart TD",
    "  A --> B",
    "```"
  ].join("\n");
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-auth/spec.md", content: "# Authentication" },
      { path: "specs/001-auth/data-model.md", content }
    ]
  });
  const [diagram] = extractDataModelDiagrams(project);

  assert.equal(extractDataModelDiagrams(project).length, 1);
  assert.deepEqual(diagram.source, { path: "specs/001-auth/data-model.md", line: 5 });
  assert.equal(diagram.supported, true);
  assert.deepEqual(diagram.entities.map(({ name, source }) => [name, source.line]), [
    ["ACCOUNT", 7], ["SESSION", 11]
  ]);
  assert.deepEqual(diagram.entities[0].attributes.map(({ type, name, key, description, source }) => ({
    type, name, key: key || null, description: description || null, line: source.line
  })), [
    { type: "string", name: "id", key: "PK", description: null, line: 8 },
    { type: "string", name: "email", key: null, description: "Verified address", line: 9 }
  ]);
  assert.deepEqual(diagram.relationships, [{
    fromEntity: "ACCOUNT",
    fromCardinality: "||",
    connector: "--",
    toCardinality: "o{",
    toEntity: "SESSION",
    label: "has",
    source: { path: "specs/001-auth/data-model.md", line: 6 }
  }]);
});

test("keeps repeated entity names feature-local and recognizes direct dashed relationships", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-auth/spec.md", content: "# Authentication" },
      { path: "specs/001-auth/data-model.md", content: "```mermaid\nerDiagram\n  ACCOUNT ||..o| TOKEN : issues\n```" },
      { path: "specs/002-billing/spec.md", content: "# Billing" },
      { path: "specs/002-billing/data-model.md", content: "```mermaid\nerDiagram\n  ACCOUNT ||--|| INVOICE : bills\n```" }
    ]
  });
  const diagrams = extractDataModelDiagrams(project);

  assert.deepEqual(diagrams.map(diagram => diagram.featureSlug), ["001-auth", "002-billing"]);
  assert.equal(diagrams[0].relationships[0].connector, "..");
  assert.equal(diagrams[0].relationships[0].source.line, 3);
  assert.deepEqual(diagrams.map(diagram => diagram.entities.find(entity => entity.name === "ACCOUNT").featureSlug), ["001-auth", "002-billing"]);
  assert.deepEqual(diagrams[0].entities.map(entity => [entity.name, entity.source.line]), [["ACCOUNT", 3], ["TOKEN", 3]]);
  assert.deepEqual(extractDataModelDiagrams(project), diagrams);
});

test("marks an ER diagram unsupported without returning a partial model", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{
      path: "specs/001-auth/data-model.md",
      content: [
        "# Model", "```mermaid", "erDiagram", "  ACCOUNT ||--o{ SESSION : has", "  @startuml", "```"
      ].join("\n")
    }]
  });
  const [diagram] = extractDataModelDiagrams(project);

  assert.equal(diagram.supported, false);
  assert.deepEqual(diagram.unsupportedLines, [5]);
  assert.deepEqual(diagram.entities, []);
  assert.deepEqual(diagram.relationships, []);
});

test("ignores ER-looking text outside Mermaid erDiagram blocks", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-auth/plan.md", content: "```mermaid\nerDiagram\n  A ||--|| B\n```" },
      { path: "specs/001-auth/data-model.md", content: "```text\nerDiagram\n  A ||--|| B\n```\n\n## Account\nAn account owns sessions." }
    ]
  });

  assert.deepEqual(extractDataModelDiagrams(project), []);
});

test("extracts explicit API operations with authored titles and one-based source bounds", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{
      path: "specs/001-checkout/api-contract.md",
      content: [
        "# Checkout API",
        "",
        "## POST /payments — Create a payment",
        "",
        "Create a payment from an authorized checkout.",
        "",
        "### Request",
        "",
        "Send the order ID and idempotency key.",
        "",
        "## GET /payments/{paymentId} - Read a payment",
        "",
        "Returns the current payment state."
      ].join("\n")
    }, {
      path: "specs/001-checkout/plan.md",
      content: "## POST /not-an-api-contract\nThis remains a normal plan heading."
    }]
  });
  const operations = core.extractApiOperations(project);

  assert.deepEqual(operations.map(operation => ({
    method: operation.method,
    path: operation.path,
    title: operation.title,
    source: operation.source,
    endLine: operation.endLine,
    bodyStartLine: operation.bodyStartLine
  })), [
    {
      method: "POST",
      path: "/payments",
      title: "Create a payment",
      source: { path: "specs/001-checkout/api-contract.md", line: 3 },
      endLine: 10,
      bodyStartLine: 4
    },
    {
      method: "GET",
      path: "/payments/{paymentId}",
      title: "Read a payment",
      source: { path: "specs/001-checkout/api-contract.md", line: 11 },
      endLine: 13,
      bodyStartLine: 12
    }
  ]);
  assert.match(operations[0].body, /### Request/);
  assert.match(operations[0].body, /idempotency key/);
  assert.equal(operations[1].featureSlug, "001-checkout");
});

test("recognizes every supported HTTP method case-insensitively", () => {
  const methods = ["get", "post", "put", "patch", "delete", "head", "options", "trace"];
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{
      path: "specs/001-checkout/api-contract.md",
      content: methods.map((method, index) => `## ${method} /operations/${index}`).join("\n")
    }]
  });

  assert.deepEqual(core.extractApiOperations(project).map(operation => operation.method), methods.map(method => method.toUpperCase()));
});

test("leaves unsupported operations and fenced method/path headings out of API operation data", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{
      path: "specs/001-checkout/api-contract.md",
      content: [
        "# API",
        "",
        "## PATCH /payments/{id} — Update a payment",
        "",
        "```markdown",
        "### POST /fake",
        "```",
        "",
        "## CONNECT /payments/{id}",
        "",
        "### Notes",
        "This is plain contract guidance."
      ].join("\n")
    }]
  });
  const operations = core.extractApiOperations(project);

  assert.equal(operations.length, 1);
  assert.equal(operations[0].method, "PATCH");
  assert.match(operations[0].body, /### POST \/fake/);
});

test("keeps nested operation details and fenced examples while stopping at peer or ancestor headings", () => {
  const lines = [
    "# API",
    "## POST /payments",
    "Create a payment.",
    "```markdown",
    "### GET /fake",
    "```",
    "### Request",
    "Request details.",
    "#### get /payments/{paymentId}",
    "Read a payment.",
    "##### Response",
    "Response details.",
    "# Appendix",
    "General notes.",
    "## CONNECT /unsupported",
    "Unsupported method stays unclassified."
  ];
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{
      path: "specs/001-checkout/api-contract.md",
      content: `\uFEFF${lines.join("\r\n")}`
    }]
  });
  const operations = core.extractApiOperations(project);

  assert.deepEqual(operations.map(operation => ({
    method: operation.method,
    path: operation.path,
    sourceLine: operation.source.line,
    endLine: operation.endLine
  })), [
    { method: "POST", path: "/payments", sourceLine: 2, endLine: 8 },
    { method: "GET", path: "/payments/{paymentId}", sourceLine: 9, endLine: 12 }
  ]);
  assert.match(operations[0].body, /### GET \/fake/);
  assert.match(operations[0].body, /### Request/);
  assert.match(operations[1].body, /##### Response/);
  assert.doesNotMatch(operations[1].body, /General notes/);
  assert.doesNotMatch(operations[1].body, /Unsupported method/);
});

test("parses explicit task phase, story, ID, parallel marker, section, and source metadata", () => {
  const taskDocument = [
    "# Tasks",
    "",
    "## Phase 1: Setup",
    "- [x] T001 [P] Prepare the project",
    "```md",
    "- [ ] T999 [US9] This is an example, not a task.",
    "```",
    "",
    "## Phase 2: User Story 1 - Read task records (Priority: P1)",
    "### Tests",
    "- [ ] T002 [US1] Add parser tests",
    "### Implementation",
    "- [ ] T003 Build the page",
    "",
    "## Cleanup",
    "- [ ] Remove temporary notes"
  ].join("\n");
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/001-checkout/tasks.md", content: taskDocument }]
  });
  const tasks = project.tasks;

  assert.equal(tasks.length, 4);
  assert.deepEqual(tasks.map(task => task.source.line), [4, 11, 13, 16]);
  assert.deepEqual(tasks[0], {
    description: "T001 [P] Prepare the project",
    completed: true,
    feature: "Checkout",
    featureSlug: "001-checkout",
    source: { path: "specs/001-checkout/tasks.md", line: 4 },
    taskId: "T001",
    parallelizable: true,
    phaseNumber: 1,
    phaseTitle: "Setup"
  });
  assert.equal(tasks[1].taskId, "T002");
  assert.equal(tasks[1].storyId, "US1");
  assert.equal(tasks[1].phaseNumber, 2);
  assert.equal(tasks[1].phaseStoryNumber, 1);
  assert.equal(tasks[1].phaseStoryTitle, "Read task records");
  assert.equal(tasks[1].phasePriority, "P1");
  assert.equal(tasks[1].sectionTitle, "Tests");
  assert.equal(tasks[2].sectionTitle, "Implementation");
  assert.equal(tasks[3].phaseNumber, undefined);
  assert.equal(tasks[3].phaseStoryNumber, undefined);
});

test("extracts multiple Mermaid blocks across feature Markdown with exact source lines", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: [
          "# Checkout",
          "## Process flow",
          "~~~Mermaid",
          "flowchart LR",
          "  Cart --> Paid",
          "~~~",
          "## Payment sequence",
          "```mermaid",
          "sequenceDiagram",
          "  Client->>API: Pay",
          "```",
          "```text",
          "pie",
          "  Test : 1",
          "```"
        ].join("\n")
      },
      {
        path: "specs/001-checkout/plan.md",
        content: "# Checkout plan\n\n## Delivery timeline\n\n```mermaid\ngantt\n  title Delivery\n````"
      }
    ]
  });

  assert.deepEqual(extractMermaidDiagrams(project).map(diagram => ({
    title: diagram.title,
    kind: diagram.kind,
    source: diagram.source
  })), [
    { title: "Process flow", kind: "flowchart", source: { path: "specs/001-checkout/spec.md", line: 4 } },
    { title: "Payment sequence", kind: "sequence", source: { path: "specs/001-checkout/spec.md", line: 9 } },
    { title: "Delivery timeline", kind: "gantt", source: { path: "specs/001-checkout/plan.md", line: 6 } }
  ]);
});
