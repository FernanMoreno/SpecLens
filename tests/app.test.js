import test from "node:test";
import assert from "node:assert/strict";
import * as appModule from "../app.js";
import { getDataModelDiagramLayout, getRequirements, getStories, getStoryRelatedRequirements, getTaskStats, getTraceabilityGraph, getTraceabilityLinks, getValidationIssues, openSourceLocation, openValidationLocation, parseProject, parseProjectSnapshot, renderArchitecturePage, renderHistoryPage, renderMarkdown, renderTraceabilityPage, renderValidationPanel, state } from "../app.js";
import { extractApiOperations, extractDataModelDiagrams, parseSpecKitProject } from "../packages/core/index.js";

test("parses an embedded project snapshot with the same source-backed model as folder loading", () => {
  const project = parseProjectSnapshot({
    name: "Static Northstar",
    files: [
      { path: ".specify/memory/constitution.md", content: "# Principles", lastModified: 1_767_264_000_000 },
      { path: "specs/001-checkout/spec.md", content: "# Checkout\n\n- FR-001: Pay securely.", lastModified: 1_767_264_100_000 }
    ]
  });

  assert.equal(project.name, "Static Northstar");
  assert.equal(project.source, "Local Spec Kit project");
  assert.equal(project.constitution.content, "# Principles");
  assert.equal(project.features[0].slug, "001-checkout");
  assert.match(project.features[0].updated, /^File date /);
  assert.deepEqual(project.requirements[0].source, { path: "specs/001-checkout/spec.md", line: 3 });
});

test("preserves optional history metadata when parsing an embedded project snapshot", () => {
  const history = {
    status: "empty",
    reason: null,
    limit: 50,
    hasMore: false,
    revisions: []
  };
  const project = parseProjectSnapshot({
    name: "Current project",
    files: [{ path: "specs/001-checkout/spec.md", content: "# Checkout" }],
    history
  });

  assert.equal(project.history, history);
  assert.equal(project.features[0].slug, "001-checkout");
});

test("renders and filters source-backed Git history by feature and document type", () => {
  const project = parseProjectSnapshot({
    name: "Northstar",
    files: [
      { path: "specs/001-checkout/spec.md", content: "# Checkout" },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks" },
      { path: "specs/002-payments/plan.md", content: "# Payments plan" }
    ],
    history: {
      status: "available",
      reason: null,
      limit: 50,
      hasMore: true,
      revisions: [
        {
          hash: "a".repeat(40), shortHash: "a".repeat(7), parentHash: null,
          author: "Lena Reviewer", authoredAt: "2026-03-01T10:00:00+00:00", subject: "Update checkout spec <script>", isMerge: false,
          changes: [
            { status: "modified", previousPath: "specs/001-checkout/spec.md", currentPath: "specs/001-checkout/spec.md", patch: "- old requirement\n+ new requirement\n" },
            { status: "modified", previousPath: "specs/001-checkout/tasks.md", currentPath: "specs/001-checkout/tasks.md", patch: "- [ ] old\n+ [x] new\n" }
          ]
        },
        {
          hash: "b".repeat(40), shortHash: "b".repeat(7), parentHash: "a".repeat(40),
          author: "Marta Product", authoredAt: "2026-02-28T10:00:00+00:00", subject: "Update payment plan", isMerge: false,
          changes: [{ status: "modified", previousPath: "specs/002-payments/plan.md", currentPath: "specs/002-payments/plan.md", patch: "- old\n+ new\n" }]
        }
      ]
    }
  });

  const full = renderHistoryPage(project);
  assert.match(full, /Lena Reviewer/);
  assert.match(full, /Update checkout spec &lt;script&gt;/);
  assert.doesNotMatch(full, /<script>/);
  assert.match(full, /older specification revisions/i);

  const filtered = renderHistoryPage(project, { featureSlug: "001-checkout", documentType: "tasks" });
  assert.match(filtered, /Update checkout spec/);
  assert.match(filtered, /specs\/001-checkout\/tasks\.md/);
  assert.doesNotMatch(filtered, /specs\/001-checkout\/spec\.md/);
  assert.doesNotMatch(filtered, /Update payment plan/);
});

test("distinguishes empty, unavailable, and browser-loaded Git history states", () => {
  const files = [{ path: "specs/001-checkout/spec.md", content: "# Checkout" }];
  const emptyHistory = { status: "empty", reason: null, limit: 50, hasMore: false, revisions: [] };
  const unavailableHistory = {
    status: "unavailable", reason: "Git is not installed or is not available on PATH.", limit: 50, hasMore: false, revisions: []
  };

  assert.match(renderHistoryPage(parseProjectSnapshot({ name: "Empty", files, history: emptyHistory })), /no committed Spec Kit changes/i);
  const unavailable = renderHistoryPage(parseProjectSnapshot({ name: "Offline", files, history: unavailableHistory }));
  assert.match(unavailable, /Git is not installed/i);
  assert.match(unavailable, /node cli\.js preview --project/);
  assert.match(renderHistoryPage(parseProjectSnapshot({ name: "Browser folder", files })), /folder loading does not include Git history/i);
});

test("renders first-parent text diffs, rename paths, inert patch text, and current-source actions", () => {
  const hash = "c".repeat(40);
  const rootHash = "e".repeat(40);
  const history = {
    status: "available", reason: null, limit: 50, hasMore: false,
    revisions: [{
      hash, shortHash: hash.slice(0, 7), parentHash: "d".repeat(40), author: "Review <script>",
      authoredAt: "2026-03-04T12:30:00+00:00", subject: "Merge feature <img src=x>", isMerge: true,
      changes: [
        { status: "modified", previousPath: "specs/001-checkout/spec.md", currentPath: "specs/001-checkout/spec.md", patch: "@@ -1 +1,2 @@\n-Old wording\n+<script>alert(1)</script>\n+++ product marker\n" },
        { status: "renamed", previousPath: "specs/001-checkout/plan.md", currentPath: "specs/001-checkout/tasks.md", patch: "@@ -1 +1 @@\n-Plan\n+Tasks\n" },
        { status: "deleted", previousPath: "specs/001-checkout/research.md", currentPath: null, patch: "@@ -1 +0,0 @@\n-Old research\n" },
        { status: "added", previousPath: null, currentPath: "specs/001-checkout/api-contract.md", patch: "@@ -0,0 +1 @@\n+POST /checkout\n" },
        { status: "modified", previousPath: ".specify/memory/constitution.md", currentPath: ".specify/memory/constitution.md", patch: "@@ -1 +1 @@\n-Old principle\n+Current principle\n" }
      ]
    }, {
      hash: rootHash, shortHash: rootHash.slice(0, 7), parentHash: null, author: "Initial author",
      authoredAt: "2026-03-01T10:00:00+00:00", subject: "Create checkout spec", isMerge: false,
      changes: [{ status: "added", previousPath: null, currentPath: "specs/001-checkout/spec.md", patch: "@@ -0,0 +1 @@\n+# Checkout\n" }]
    }]
  };
  const project = parseProjectSnapshot({
    name: "Northstar",
    files: [
      { path: ".specify/memory/constitution.md", content: "# Current constitution" },
      { path: "specs/001-checkout/spec.md", content: "# Checkout" },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks" },
      { path: "specs/001-checkout/api-contract.md", content: "POST /checkout" }
    ],
    history
  });

  const page = renderHistoryPage(project, { revisionHash: hash });

  assert.match(page, /Merge · first parent ddddddd/);
  assert.match(renderHistoryPage(project, { revisionHash: rootHash }), /Initial revision · empty baseline/);
  assert.match(page, /Before<\/span><code>specs\/001-checkout\/plan\.md/);
  assert.match(page, /After<\/span><code>specs\/001-checkout\/tasks\.md/);
  assert.match(page, /data-history-source="true" data-feature="001-checkout" data-history-path="specs\/001-checkout\/spec\.md"/);
  assert.match(page, /data-history-constitution="true"/);
  assert.match(page, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(page, /\+\+\+ product marker/);
  assert.doesNotMatch(page, /<script>/);
  assert.match(page, /class="history-diff-line diff-add"/);
  assert.match(page, /class="history-diff-line diff-remove"/);
  assert.equal((page.match(/class="history-open-source"/g) || []).length, 4);
  assert.match(page, /specs\/001-checkout\/research\.md/);
});

test("reads functional and non-functional requirements from the example project model", () => {
  const requirements = getRequirements();
  assert.equal(requirements.length, 14);
  assert.equal(new Set(requirements.map(requirement => requirement.id)).size, 14);
  assert.equal(requirements.filter(requirement => requirement.type === "Functional").length, 12);
  assert.equal(requirements.filter(requirement => requirement.type === "Non-functional").length, 2);
  assert.equal(requirements.find(requirement => requirement.id === "NFR-001").feature, "Payment system");
  assert.equal(requirements.find(requirement => requirement.id === "NFR-001").source.path, "specs/payments/spec.md");
});

test("keeps the example overview totals stable through the shared model", () => {
  assert.equal(state.project.features.length, 4);
  assert.equal(getRequirements().length, 14);
  assert.equal(getStories().length, 7);
  assert.deepEqual(getTaskStats(), { total: 25, done: 15, percent: 60 });
});

test("includes a source-backed example Payments API contract with two operations", () => {
  const payments = state.project.features.find(feature => feature.slug === "payments");
  const operations = extractApiOperations(state.project).filter(operation => operation.featureSlug === "payments");

  assert.ok(payments.docs["api-contract"]);
  assert.deepEqual(operations.map(operation => [operation.method, operation.path]), [
    ["POST", "/payments"],
    ["GET", "/payments/{paymentId}"]
  ]);
  assert.match(operations[0].body, /idempotency key/);
  assert.match(operations[1].body, /latest status/);
});

test("extracts user stories and their priorities from feature specifications", () => {
  const stories = getStories();
  assert.equal(stories.length, 7);
  assert.equal(stories.find(story => story.title === "Purchase a product").priority, "P1");
  assert.equal(stories.find(story => story.title === "Change a member's role").feature, "User management");
});

test("shows only explicitly referenced requirement definitions on story cards", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: "# Checkout\n\n### User Story 1 - Buy an item (Priority: P1)\n\nAs a customer, I want to buy an item covered by FR-001.\n\n## Functional Requirements\n\n- FR-001: Place an order."
      },
      {
        path: "specs/001-checkout/tasks.md",
        content: "# Tasks\n\n- [ ] Implement checkout (US-001)"
      }
    ]
  });
  const story = project.userStories[0];

  assert.deepEqual(getStoryRelatedRequirements(story, project).map(requirement => requirement.id), ["FR-001"]);
});

test("counts checked and unchecked task boxes", () => {
  const project = {
    tasks: [
      { completed: true },
      { completed: false },
      { completed: true },
      { completed: false }
    ]
  };
  assert.deepEqual(getTaskStats(project), { total: 4, done: 2, percent: 50 });
});

test("renders source-backed task groups and completion filters", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/tasks.md",
        content: "# Tasks\n\n## Phase 3: User Story 1 - Buy an item (Priority: P1)\n\n- [x] T001 [US1] Confirm the order\n- [ ] T002 [US1] Send the receipt"
      },
      {
        path: "specs/002-auth/tasks.md",
        content: "# Tasks\n\n- [ ] Reset the password"
      }
    ]
  });
  assert.equal(typeof appModule.renderTasksPage, "function");
  if (typeof appModule.renderTasksPage !== "function") return;

  const allHtml = appModule.renderTasksPage(project, { featureScope: "*", completion: "all" });
  assert.match(allHtml, /class="task-phase-group"/);
  assert.match(allHtml, /User Story 1/);
  assert.match(allHtml, /Buy an item/);
  assert.match(allHtml, /T001/);
  assert.match(allHtml, /data-task-open="true"[^>]*data-task-line="5"/);
  assert.match(allHtml, /task-status-mark complete/);
  assert.match(allHtml, /task-status-mark pending/);
  assert.match(allHtml, /Reset the password/);
  assert.match(allHtml, /No phase heading/);

  const filteredHtml = appModule.renderTasksPage(project, { featureScope: "001-checkout", completion: "open" });
  assert.match(filteredHtml, /Send the receipt/);
  assert.doesNotMatch(filteredHtml, /Confirm the order/);
  assert.doesNotMatch(filteredHtml, /Reset the password/);
  assert.match(filteredHtml, /1 visible/);

  const completedHtml = appModule.renderTasksPage(project, { featureScope: "001-checkout", completion: "complete" });
  assert.match(completedHtml, /Confirm the order/);
  assert.doesNotMatch(completedHtml, /Send the receipt/);
  assert.match(completedHtml, /1 visible/);

  const noMatchesHtml = appModule.renderTasksPage(project, { featureScope: "002-auth", completion: "complete" });
  assert.match(noMatchesHtml, /No tasks match these filters/);
  assert.match(noMatchesHtml, /0 visible/);
});

test("renders a clear empty state when a project has no parsed tasks", () => {
  const project = parseSpecKitProject({
    name: "Empty",
    files: [{ path: "specs/001-empty/spec.md", content: "# Empty feature" }]
  });
  const html = appModule.renderTasksPage(project, { featureScope: "*", completion: "all" });
  assert.match(html, /No tasks have been written yet/);
  assert.match(html, /tasks\.md/);
});

test("renders a neutral document map with source controls for detected artifacts", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-checkout/spec.md", content: "# Checkout" },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks\n\n- [ ] Charge the card" },
      { path: "specs/001-checkout/api-contract.md", content: "# Payments API" },
      { path: "specs/002-auth/plan.md", content: "# Authentication plan" }
    ]
  });
  assert.equal(typeof appModule.renderDocumentMap, "function");
  if (typeof appModule.renderDocumentMap !== "function") return;

  const html = appModule.renderDocumentMap(project);
  assert.match(html, /Checkout/);
  assert.match(html, /Auth/);
  assert.match(html, /data-feature="001-checkout" data-doc="spec"/);
  assert.match(html, /data-feature="001-checkout" data-doc="tasks"/);
  assert.match(html, /data-feature="001-checkout" data-doc="api-contract"/);
  assert.match(html, /class="doc-map-artifact absent"[^>]*>.*?Research.*?Not present/);
  assert.match(html, /class="doc-map-artifact absent"[^>]*>.*?Data model.*?Not present/);
  assert.doesNotMatch(html, /data-feature="001-checkout" data-doc="research"/);
  assert.doesNotMatch(html, /class="[^"]*error|incomplete|\d+%\s+complete/i);
});

test("shows an explicit document-map empty state for projects without features", () => {
  const html = appModule.renderDocumentMap({ name: "Empty", features: [] });
  assert.match(html, /No recognized feature documents/);
  assert.match(html, /Spec Kit/);
});

test("opens a task's original task document at its one-based source line", () => {
  const previous = {
    project: state.project,
    page: state.page,
    featureSlug: state.featureSlug,
    doc: state.doc,
    sourceLine: state.sourceLine,
    sourcePath: state.sourcePath
  };
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/001-checkout/tasks.md", content: "# Tasks\n\n- [ ] T001 Place the order" }]
  });

  try {
    state.project = project;
    assert.equal(openSourceLocation("001-checkout", "specs/001-checkout/tasks.md", 3), true);
    assert.equal(state.page, "reader");
    assert.equal(state.featureSlug, "001-checkout");
    assert.equal(state.doc, "tasks");
    assert.equal(state.sourceLine, 3);
    assert.equal(state.sourcePath, "specs/001-checkout/tasks.md");
  } finally {
    Object.assign(state, previous);
  }
});

test("renders Markdown structure while escaping raw HTML", () => {
  const html = renderMarkdown("# Model\n\n<script>alert(1)</script>\n\n| Field | Type |\n| --- | --- |\n| id | UUID |\n\n- [x] Parsed");
  assert.match(html, /<h2 id="model"[^>]*>Model<\/h2>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /table-row table-head/);
  assert.match(html, /task-item done/);
});

test("renders stories as source-backed cards with explicit scenario and requirement actions", () => {
  const story = {
    id: "US-001",
    idOrigin: "generated",
    featureSlug: "authentication",
    title: "Place an order",
    priority: "P1",
    source: { path: "specs/authentication/spec.md", line: 3 },
    endLine: 11,
    narrative: "As a customer, I want to place an order.",
    narrativeStartLine: 5,
    acceptanceStartLine: 6,
    acceptanceScenarios: [{
      index: 1,
      source: { path: "specs/authentication/spec.md", line: 7 },
      given: { text: "a cart", source: { path: "specs/authentication/spec.md", line: 7 } },
      when: { text: "I confirm", source: { path: "specs/authentication/spec.md", line: 7 } },
      then: { text: "it is placed", source: { path: "specs/authentication/spec.md", line: 7 } }
    }],
    acceptanceNotes: [],
    otherContent: "**Custom Details**\nThis additional context remains visible.",
    otherContentStartLine: 9,
    relatedRequirements: [{
      id: "FR-001",
      source: { path: "specs/authentication/spec.md", line: 13 }
    }]
  };
  const markdown = [
    "# Checkout",
    "",
    "### User Story 1 - Place an order (Priority: P1)",
    "",
    "As a customer, I want to place an order.",
    "**Acceptance Scenarios**",
    "- **Given** a cart, **When** I confirm, **Then** it is placed.",
    "",
    "**Custom Details**",
    "This additional context remains visible.",
    "",
    "## Functional Requirements",
    "- FR-001: Place an order."
  ].join("\n");
  const html = renderMarkdown(markdown, { stories: [story], featureSlug: "authentication" });

  assert.match(html, /<article class="user-story-card"/);
  assert.match(html, /Generated ID/);
  assert.match(html, /US-001/);
  assert.match(html, /Place an order/);
  assert.match(html, /P1/);
  assert.match(html, /As a customer, I want to place an order\./);
  assert.match(html, /SCENARIO 01/);
  assert.match(html, /<span class="scenario-step-label">GIVEN<\/span>/);
  assert.match(html, /<span class="scenario-step-label">WHEN<\/span>/);
  assert.match(html, /<span class="scenario-step-label">THEN<\/span>/);
  assert.match(html, /data-story-open="true"[^>]*data-story-line="7"/);
  assert.match(html, /data-story-line="13"[^>]*>FR-001</);
  assert.match(html, /This additional context remains visible\./);
  assert.match(html, /<h3 id="functional-requirements"/);
  assert.equal(openSourceLocation("authentication", "specs/authentication/spec.md", 7), true);
  assert.equal(state.sourceLine, 7);
  assert.equal(state.sourcePath, "specs/authentication/spec.md");
});

test("keeps incomplete acceptance content readable without creating scenario cards", () => {
  const story = {
    id: "US-002",
    idOrigin: "generated",
    title: "Recover an account",
    source: { path: "specs/authentication/spec.md", line: 3 },
    endLine: 8,
    narrative: "As a customer, I want to recover my account.",
    narrativeStartLine: 5,
    acceptanceStartLine: 6,
    acceptanceScenarios: [],
    acceptanceNotes: [{ text: "- **Given** an incomplete example", source: { path: "specs/authentication/spec.md", line: 7 } }],
    otherContent: "",
    relatedRequirements: []
  };
  const html = renderMarkdown("# Account\n\n### User Story 2 - Recover an account\n\nAs a customer, I want to recover my account.\n**Acceptance Scenarios**\n- **Given** an incomplete example", { stories: [story] });

  assert.match(html, /No complete Given\/When\/Then scenario was detected/);
  assert.match(html, /incomplete example/);
  assert.doesNotMatch(html, /SCENARIO 01/);
});

test("renders API operation cards with exact source navigation and Markdown body mapping", () => {
  const markdown = [
    "# Payments API",
    "",
    "A contract preamble remains visible.",
    "",
    "## POST /payments — Create <payment>",
    "",
    "### Request",
    "",
    "Send a JSON body.",
    "",
    "## Notes",
    "This guidance is outside the operation."
  ].join("\n");
  const apiOperation = {
    id: "payments:api-contract:5",
    feature: "Payments",
    featureSlug: "payments",
    method: "POST",
    path: "/payments",
    title: "Create <payment>",
    headingLevel: 2,
    body: "\n### Request\n\nSend a JSON body.\n",
    bodyStartLine: 6,
    endLine: 10,
    source: { path: "specs/payments/api-contract.md", line: 5 }
  };
  const html = renderMarkdown(markdown, { apiOperations: [apiOperation], featureSlug: "payments" });

  assert.match(html, /<article id="post-payments-create-payment" class="api-operation-card"/);
  assert.match(html, /<span class="api-method">POST<\/span>/);
  assert.match(html, /<code class="api-path">\/payments<\/code>/);
  assert.match(html, /Create &lt;payment&gt;/);
  assert.match(html, /data-api-open="true"[^>]*data-api-line="5"/);
  assert.match(html, /<h4 id="request"[^>]*data-source-line="7"/);
  assert.match(html, /<span data-source-line="9">Send a JSON body\.<\/span>/);
  assert.match(html, /A contract preamble remains visible\./);
  assert.match(html, /This guidance is outside the operation\./);
  assert.doesNotMatch(html, /<h3 id="post-payments/);
});

test("keeps API contract Markdown unchanged when no operation records are supplied", () => {
  const markdown = "# Contract\n\n## CONNECT /payments\n\nCustom text.";
  const html = renderMarkdown(markdown, { apiOperations: [] });

  assert.match(html, /<h3 id="connect-payments"[^>]*>CONNECT \/payments<\/h3>/);
  assert.match(html, /Custom text\./);
  assert.doesNotMatch(html, /api-operation-card/);
});

test("renders operations in source order while keeping intervening custom Markdown visible", () => {
  const contract = [
    "# Payments API",
    "Preamble text.",
    "## POST /payments",
    "Create a payment.",
    "### Request",
    "Send an order ID.",
    "## Contract notes",
    "This custom section sits between operations.",
    "#### GET /payments/{paymentId}",
    "Read a payment.",
    "##### Response",
    "Return its status.",
    "### Appendix",
    "General guidance after the operation."
  ].join("\n");
  const project = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/payments/api-contract.md", content: contract }]
  });
  const operations = extractApiOperations(project);
  const html = renderMarkdown(contract, { apiOperations: operations, featureSlug: "payments" });

  assert.equal(operations.length, 2);
  assert.equal((html.match(/class="api-operation-card/g) || []).length, 2);
  assert.ok(html.indexOf("POST") < html.indexOf("GET"));
  assert.match(html, /This custom section sits between operations\./);
  assert.match(html, /General guidance after the operation\./);
  assert.match(html, /data-api-open="true"[^>]*data-api-line="3"/);
  assert.match(html, /data-api-open="true"[^>]*data-api-line="9"/);

  const savedState = {
    project: state.project,
    featureSlug: state.featureSlug,
    doc: state.doc,
    page: state.page,
    sourceLine: state.sourceLine,
    sourcePath: state.sourcePath,
    query: state.query,
    selectedRequirement: state.selectedRequirement
  };
  state.project = project;
  try {
    assert.equal(openSourceLocation("payments", "specs/payments/api-contract.md", 9), true);
    assert.equal(state.doc, "api-contract");
    assert.equal(state.sourceLine, 9);
    assert.equal(state.sourcePath, "specs/payments/api-contract.md");
  } finally {
    Object.assign(state, savedState);
  }
});

test("loads Spec Kit feature files and constitution from selected local files", async () => {
  const file = (relativePath, body) => ({
    name: relativePath.split("/").at(-1),
    webkitRelativePath: `Shop/${relativePath}`,
    lastModified: 1_700_000_000_000,
    text: async () => body
  });
  const project = await parseProject([
    file(".specify/memory/constitution.md", "# Shop principles"),
    file("specs/001-checkout/spec.md", "# Checkout\n\n## Summary\n\nA safe checkout flow.\n\n- FR-001: Confirm an order."),
    file("specs/001-checkout/plan.md", "# Plan\n\nUse the Orders API."),
    file("specs/001-checkout/tasks.md", "# Tasks\n\n- [x] Add confirmation\n- [ ] Add receipt")
  ]);

  assert.equal(project.name, "Shop");
  assert.equal(project.source, "Local Spec Kit project");
  assert.equal(project.constitution.content, "# Shop principles");
  assert.equal(project.constitution.path, ".specify/memory/constitution.md");
  assert.equal(project.features.length, 1);
  assert.equal(project.features[0].name, "Checkout");
  assert.equal(project.features[0].description, "A safe checkout flow.");
  assert.equal(project.features[0].progress, 50);
  assert.deepEqual(Object.keys(project.features[0].docs).sort(), ["plan", "spec", "tasks"]);
});

test("ignores Markdown outside the supported Spec Kit feature layout", async () => {
  const project = await parseProject([{
    name: "notes.md",
    webkitRelativePath: "Notes/notes.md",
    lastModified: 0,
    text: async () => "# Loose notes"
  }]);
  assert.equal(project.features.length, 0);
});

test("keeps a feature with only a technical plan readable", async () => {
  const project = await parseProject([{
    name: "plan.md",
    webkitRelativePath: "Store/specs/003-draft/plan.md",
    lastModified: 0,
    text: async () => "# Draft plan\n\nThe feature specification is still in progress."
  }]);

  assert.equal(project.features.length, 1);
  assert.equal(project.features[0].name, "Draft");
  assert.deepEqual(Object.keys(project.features[0].docs), ["plan"]);
  assert.deepEqual(project.features[0].requirements, []);
  assert.equal(project.features[0].progress, 0);
});

test("renders validation issues with all duplicate locations and an explicit clean state", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: "# Checkout\n\n- FR-001: Confirm an order.\n- fr_001: Capture payment."
      },
      { path: "specs/001-checkout/plan.md", content: "# Plan\n\nFR-002 is unresolved." }
    ]
  });
  const issues = getValidationIssues(project);
  const markup = renderValidationPanel(issues);
  const cleanMarkup = renderValidationPanel([]);

  assert.equal(issues.length, 2);
  assert.match(markup, /Duplicate ID/);
  assert.match(markup, /Unresolved reference/);
  assert.match(markup, /FR-001/);
  assert.match(markup, /Checkout/);
  assert.match(markup, /specs\/001-checkout\/spec\.md/);
  assert.match(markup, /specs\/001-checkout\/plan\.md/);
  assert.match(markup, /Line 3/);
  assert.match(markup, /Line 4/);
  assert.match(markup, /data-validation-open/);
  assert.match(cleanMarkup, /No duplicate IDs or unresolved references were found/);
});

test("opens the selected validation source document and one-based line", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-checkout/spec.md", content: "# Checkout\n\n- FR-001: Confirm an order." },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks\n\n- [ ] Add receipt" }
    ]
  });
  const previous = {
    project: state.project,
    page: state.page,
    featureSlug: state.featureSlug,
    doc: state.doc,
    sourceLine: state.sourceLine,
    sourcePath: state.sourcePath,
    query: state.query,
    selectedRequirement: state.selectedRequirement
  };

  try {
    state.project = project;
    assert.equal(openValidationLocation("001-checkout", "specs/001-checkout/tasks.md", 3), true);
    assert.equal(state.page, "reader");
    assert.equal(state.featureSlug, "001-checkout");
    assert.equal(state.doc, "tasks");
    assert.equal(state.sourceLine, 3);
    assert.equal(state.sourcePath, "specs/001-checkout/tasks.md");
    assert.equal(openValidationLocation("001-checkout", "specs/001-checkout/missing.md", 3), false);
  } finally {
    Object.assign(state, previous);
  }
});

test("renders stable one-based source line anchors for Markdown blocks and paragraph lines", () => {
  const html = renderMarkdown("# Checkout\n\nFirst line\nSecond line\n\n- FR-001: Confirm an order.", { focusLine: 4 });
  const fenced = renderMarkdown("~~~md\n<script>alert(1)</script>\nFR-009\n~~~", { focusLine: 3 });

  assert.match(html, /<h2[^>]*data-source-line="1"/);
  assert.match(html, /data-source-line="3"[^>]*>First line/);
  assert.match(html, /data-source-line="4" class="source-line-focus"[^>]*>Second line/);
  assert.match(html, /<li[^>]*data-source-line="6"/);
  assert.match(fenced, /<pre[^>]*><code>/);
  assert.match(fenced, /data-source-line="3" class="source-line-focus"[^>]*>FR-009/);
  assert.doesNotMatch(fenced, /<script>/);
});

test("renders explicit traceability links, unlinked requirements, and a no-links state", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-checkout/spec.md",
        content: "# Checkout\n\n### User Story 1 - Buy item (Priority: P1)\nThe story names FR-001.\n\n## Functional Requirements\n- FR-001: Confirm an order.\n- FR-002: Send a receipt."
      },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks\n\n- [ ] Implement FR-001 and US-001" }
    ]
  });
  const links = getTraceabilityLinks(project);
  const markup = renderTraceabilityPage(project, { view: "evidence" });
  const emptyMarkup = renderTraceabilityPage(parseSpecKitProject({ name: "Empty", files: [] }), { view: "evidence" });

  assert.equal(links.length, 3);
  assert.match(markup, /Traceability/);
  assert.match(markup, /FR-001/);
  assert.match(markup, /US-001/);
  assert.match(markup, /FR-002/);
  assert.match(markup, /Requirements without explicit links/);
  assert.match(markup, /specs\/001-checkout\/spec\.md/);
  assert.match(markup, /specs\/001-checkout\/tasks\.md/);
  assert.match(markup, /data-traceability-open/);
  assert.match(markup, /Only identifiers written in the documents create relationships/);
  assert.match(emptyMarkup, /No explicit relationships have been authored/);
});

test("opens a traceability endpoint or evidence line in the existing source reader", () => {
  const project = parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-checkout/spec.md", content: "# Checkout\n\n- FR-001: Confirm an order." },
      { path: "specs/001-checkout/tasks.md", content: "# Tasks\n\n- [ ] Implement FR-001" }
    ]
  });
  const previous = {
    project: state.project,
    page: state.page,
    featureSlug: state.featureSlug,
    doc: state.doc,
    sourceLine: state.sourceLine,
    sourcePath: state.sourcePath,
    query: state.query,
    selectedRequirement: state.selectedRequirement
  };

  try {
    state.project = project;
    assert.equal(openSourceLocation("001-checkout", "specs/001-checkout/tasks.md", 3), true);
    assert.equal(state.page, "reader");
    assert.equal(state.doc, "tasks");
    assert.equal(state.sourceLine, 3);
    assert.equal(state.sourcePath, "specs/001-checkout/tasks.md");
    assert.equal(openSourceLocation("001-checkout", "specs/001-checkout/nope.md", 3), false);
  } finally {
    Object.assign(state, previous);
  }
});

function makeGraphProject() {
  return parseSpecKitProject({
    name: "Shop",
    files: [
      {
        path: "specs/001-alpha/spec.md",
        content: "# Alpha\n\n## User Stories\n\n### User Story 1 - Sign in (Priority: P1)\n\nStory documents FR-001.\n\nAdditional context names FR-001.\n\n## Functional Requirements\n\n- FR-001: Validate sign-in.\n- FR-002: Expire sessions."
      },
      { path: "specs/001-alpha/tasks.md", content: "# Tasks\n\n- [ ] Implement FR-001 for US-001\n- [ ] Add an unrelated audit note" },
      {
        path: "specs/002-beta/spec.md",
        content: "# Beta\n\n## User Stories\n\n### User Story 1 - Import (Priority: P1)\n\nStory names FR-001.\n\n## Functional Requirements\n\n- FR-001: Import a record.\n- FR-003: Report an import result."
      }
    ]
  });
}

test("builds a stable feature-scoped graph with isolated requirements and one edge per evidence line", () => {
  const project = makeGraphProject();
  const graph = getTraceabilityGraph(project, "001-alpha");
  const allFeatures = getTraceabilityGraph(project, "*");
  const repeatedRequirementNodes = allFeatures.nodes.filter(node => node.type === "requirement" && node.id === "FR-001");

  assert.equal(graph.featureSlug, "001-alpha");
  assert.equal(graph.edges.length, 4);
  assert.equal(graph.edges.filter(edge => edge.from.type === "userStory" && edge.to.type === "requirement").length, 2);
  assert.equal(graph.edges.filter(edge => edge.from.type === "task" && edge.to.type === "requirement").length, 1);
  assert.equal(graph.edges.filter(edge => edge.from.type === "userStory" && edge.to.type === "task").length, 1);
  assert.equal(graph.nodes.filter(node => node.type === "userStory").length, 1);
  assert.equal(graph.nodes.filter(node => node.type === "task").length, 1);
  assert.deepEqual(graph.nodes.filter(node => node.type === "requirement" && node.unlinked).map(node => node.id), ["FR-002"]);
  assert.equal(repeatedRequirementNodes.length, 2);
  assert.notEqual(repeatedRequirementNodes[0].key, repeatedRequirementNodes[1].key);
  assert.deepEqual(graph.nodes.map(({ key, x, y }) => [key, x, y]), getTraceabilityGraph(project, "001-alpha").nodes.map(({ key, x, y }) => [key, x, y]));
  assert.equal(allFeatures.edges.length, 5);
  assert.ok(allFeatures.edges.every(edge => edge.link.explicit === true));
});

test("renders the graph map and isolates its nodes to the selected feature", () => {
  const project = makeGraphProject();
  const markup = renderTraceabilityPage(project, { scope: "001-alpha", view: "map" });
  const graphMarkup = markup.match(/<div class="traceability-graph-scene"[\s\S]*?<\/div><\/div>/)?.[0] || "";

  assert.match(markup, /Feature scope/);
  assert.match(markup, /data-traceability-view="map"/);
  assert.match(markup, /data-traceability-view="evidence"/);
  assert.match(graphMarkup, /aria-label="Traceability graph/);
  assert.match(graphMarkup, /data-traceability-edge/);
  assert.match(graphMarkup, /FR-001/);
  assert.match(graphMarkup, /FR-002/);
  assert.doesNotMatch(graphMarkup, /Beta|FR-003/);
  assert.match(graphMarkup, /Only explicit references are shown/);
});

test("renders focusable graph edges and source-backed endpoint nodes", () => {
  const project = makeGraphProject();
  const markup = renderTraceabilityPage(project, { scope: "001-alpha", view: "map" });
  const graph = getTraceabilityGraph(project, "001-alpha");
  const taskRequirement = graph.edges.find(edge => edge.from.type === "task" && edge.to.type === "requirement");

  assert.match(markup, /<button type="button" class="traceability-map-node userStory/);
  assert.match(markup, /data-traceability-edge="true"[^>]*role="button" tabindex="0"/);
  assert.match(markup, new RegExp(`data-traceability-path="${taskRequirement.source.path.replaceAll("/", "\\/")}" data-traceability-line="${taskRequirement.source.line}"`));

  const previousProject = state.project;
  const previousPage = state.page;
  try {
    state.project = project;
    assert.equal(openSourceLocation(taskRequirement.to.featureSlug, taskRequirement.to.source.path, taskRequirement.to.source.line), true);
    assert.equal(state.sourcePath, taskRequirement.to.source.path);
    assert.equal(state.sourceLine, taskRequirement.to.source.line);
    assert.equal(openSourceLocation(taskRequirement.featureSlug, taskRequirement.source.path, taskRequirement.source.line), true);
    assert.equal(state.sourcePath, taskRequirement.source.path);
    assert.equal(state.sourceLine, taskRequirement.source.line);
  } finally {
    state.project = previousProject;
    state.page = previousPage;
    state.sourceLine = null;
    state.sourcePath = "";
  }
});

test("keeps feature scope across Map and Evidence views and preserves the zero-link state", () => {
  const project = makeGraphProject();
  const evidence = renderTraceabilityPage(project, { scope: "001-alpha", view: "evidence" });
  const map = renderTraceabilityPage(project, { scope: "001-alpha", view: "map" });
  const unlinkedProject = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/003-draft/spec.md", content: "# Draft\n\n## Functional Requirements\n\n- FR-010: Keep a draft." }]
  });
  const unlinkedMap = renderTraceabilityPage(unlinkedProject, { scope: "003-draft", view: "map" });
  const emptyMap = renderTraceabilityPage(parseSpecKitProject({ name: "Empty", files: [] }), { view: "map" });

  assert.match(evidence, /data-traceability-scope[^>]*aria-label="Feature scope"/);
  assert.match(evidence, /<option value="001-alpha" selected>Alpha<\/option>/);
  assert.match(evidence, /data-traceability-view="evidence" aria-pressed="true"/);
  assert.equal((evidence.match(/class="traceability-card"/g) || []).length, 4);
  assert.match(map, /<option value="001-alpha" selected>Alpha<\/option>/);
  assert.match(map, /data-traceability-view="map" aria-pressed="true"/);
  assert.match(unlinkedMap, /class="traceability-map-node requirement unlinked"/);
  assert.match(unlinkedMap, /No explicit relationships have been authored/);
  assert.match(emptyMap, /No explicit relationships have been authored/);
});

function makeDataModelProject() {
  return parseSpecKitProject({
    name: "Shop",
    files: [
      { path: "specs/001-alpha/spec.md", content: "# Alpha" },
      {
        path: "specs/001-alpha/data-model.md",
        content: [
          "# Alpha model", "", "## Entity relationship diagram", "```mermaid", "erDiagram",
          "  ACCOUNT ||--o{ SESSION : has", "  ACCOUNT {", "    string id PK", "    string email \"Verified address\"", "  }",
          "  SESSION {", "    string id PK", "  }", "```"
        ].join("\n")
      },
      { path: "specs/002-beta/spec.md", content: "# Beta" },
      {
        path: "specs/002-beta/data-model.md",
        content: ["# Beta model", "```mermaid", "erDiagram", "  ACCOUNT ||--|| INVOICE : bills", "```"].join("\n")
      }
    ]
  });
}

test("renders source-backed data models for one or all features with deterministic layout", () => {
  const project = makeDataModelProject();
  const sampleModel = extractDataModelDiagrams(state.project).find(diagram => diagram.featureSlug === "authentication");
  const scoped = renderArchitecturePage(project, { scope: "001-alpha" });
  const allFeatures = renderArchitecturePage(project, { scope: "*" });
  const layoutInput = {
    entities: [{ name: "A", attributes: [] }, { name: "B", attributes: [] }],
    relationships: [{ fromEntity: "A", fromCardinality: "||", connector: "--", toCardinality: "o{", toEntity: "B", source: { path: "model.md", line: 2 } }]
  };
  const stableLayout = getDataModelDiagramLayout(layoutInput);

  assert.match(scoped, /aria-label="Model scope"/);
  assert.match(scoped, /data-model-scope/);
  assert.match(scoped, /class="model-state-kicker">Alpha/);
  assert.match(scoped, /<h2[^>]*>Entity relationship diagram<\/h2>/);
  assert.match(scoped, /ACCOUNT/);
  assert.match(scoped, /SESSION/);
  assert.match(scoped, /Verified address/);
  assert.match(scoped, /has/);
  assert.equal((scoped.match(/class="model-entity"/g) || []).length, 2);
  assert.equal((allFeatures.match(/class="model-entity"/g) || []).length, 4);
  assert.match(allFeatures, /class="model-state-kicker">Beta/);
  assert.match(allFeatures, /<h2[^>]*>Beta model<\/h2>/);
  assert.match(allFeatures, /Only entities, attributes, and relationships written in a supported ER diagram are shown/);
  assert.deepEqual(getDataModelDiagramLayout(layoutInput), stableLayout);
  assert.ok(sampleModel?.supported);
  assert.deepEqual(sampleModel?.entities.map(entity => entity.name), ["ACCOUNT", "SESSION"]);
});

test("makes entity and relationship controls focusable and opens their exact source lines", () => {
  const project = makeDataModelProject();
  const diagram = extractDataModelDiagrams(project)[0];
  const markup = renderArchitecturePage(project, { scope: "001-alpha" });
  const previous = {
    project: state.project,
    page: state.page,
    featureSlug: state.featureSlug,
    doc: state.doc,
    sourceLine: state.sourceLine,
    sourcePath: state.sourcePath
  };

  assert.match(markup, /<button class="model-entity"[^>]*data-model-line="7"/);
  assert.match(markup, /<button class="model-relationship"[^>]*data-model-line="6"/);
  try {
    state.project = project;
    assert.equal(openSourceLocation(diagram.featureSlug, diagram.entities[0].source.path, diagram.entities[0].source.line), true);
    assert.equal(state.doc, "data-model");
    assert.equal(state.sourceLine, 7);
    assert.equal(openSourceLocation(diagram.featureSlug, diagram.relationships[0].source.path, diagram.relationships[0].source.line), true);
    assert.equal(state.sourcePath, "specs/001-alpha/data-model.md");
    assert.equal(state.sourceLine, 6);
  } finally {
    Object.assign(state, previous);
  }
});

test("shows no-model and unsupported states without drawing a partial model", () => {
  const unsupported = parseSpecKitProject({
    name: "Shop",
    files: [{ path: "specs/001-alpha/data-model.md", content: "# Model\n\n```mermaid\nerDiagram\n  ACCOUNT ||--o{ SESSION : has\n  @startuml\n```" }]
  });
  const noModel = parseSpecKitProject({ name: "Shop", files: [{ path: "specs/001-alpha/spec.md", content: "# Alpha" }] });
  const proseModel = parseSpecKitProject({ name: "Shop", files: [{ path: "specs/001-alpha/data-model.md", content: "# Model\n\nAn account owns sessions." }] });
  const unsupportedMarkup = renderArchitecturePage(unsupported, { scope: "001-alpha" });
  const noModelMarkup = renderArchitecturePage(noModel, { scope: "001-alpha" });
  const proseMarkup = renderArchitecturePage(proseModel, { scope: "001-alpha" });

  assert.match(unsupportedMarkup, /UNSUPPORTED ER DIAGRAM/);
  assert.match(unsupportedMarkup, /No partial model is shown/);
  assert.doesNotMatch(unsupportedMarkup, /class="model-entity"/);
  assert.match(unsupportedMarkup, /data-model-path="specs\/001-alpha\/data-model\.md"/);
  assert.match(noModelMarkup, /has no visual model/);
  assert.doesNotMatch(noModelMarkup, /data-model-open/);
  assert.match(proseMarkup, /No supported Mermaid erDiagram was found/);
  assert.match(proseMarkup, /Open source · specs\/001-alpha\/data-model\.md/);
});
