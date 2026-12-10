import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { mkdtemp, mkdir, readFile, readdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { embedProjectSnapshot, isRecognizedSpecKitPath, readProjectSnapshot, serializeProjectSnapshot } from "../project-data.js";
import { buildStaticPortal, collectSpecKitFiles, parseCliArguments, runCli } from "../cli.js";
import { createSpecLensServer } from "../server.mjs";

const validSnapshot = overrides => ({
  name: "Northstar Store",
  files: [
    { path: ".specify/memory/constitution.md", content: "# Store principles", lastModified: 0 },
    { path: "specs/001-checkout/spec.md", content: "# Checkout\n\n- FR-001: Pay securely." }
  ],
  ...overrides
});

const validHistory = overrides => ({
  status: "available",
  reason: null,
  limit: 50,
  hasMore: false,
  revisions: [{
    hash: "a".repeat(40),
    shortHash: "a".repeat(7),
    parentHash: null,
    author: "Spec Owner",
    authoredAt: "2026-01-02T03:04:05+00:00",
    subject: "Add FR-001 <script>alert(1)</script>",
    isMerge: false,
    changes: [{
      status: "added",
      previousPath: null,
      currentPath: "specs/001-checkout/spec.md",
      patch: "@@ -0,0 +1 @@\n+# Checkout\n"
    }]
  }],
  ...overrides
});

const gitAvailable = spawnSync("git", ["--version"], { stdio: "ignore", windowsHide: true }).status === 0;

function runGit(directory, args) {
  return execFileSync("git", args, {
    cwd: directory,
    encoding: "utf8",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"]
  }).trim();
}

async function createTempProject(context) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "speclens cli "));
  context.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

async function writeFixtureFile(root, relativePath, content) {
  const filePath = path.join(root, relativePath);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content, "utf8");
}

test("embeds a validated snapshot as inert JSON and reads it back", () => {
  const snapshot = validSnapshot({
    files: [
      { path: "specs/001-checkout/spec.md", content: "# Checkout\n\n</script><img src=x onerror=alert(1)>" },
      { path: ".specify/memory/constitution.md", content: "# Store principles", lastModified: 0 }
    ]
  });
  const encoded = serializeProjectSnapshot(snapshot);
  const html = embedProjectSnapshot("<body><!-- SPECLENS_PROJECT_SNAPSHOT --></body>", snapshot);
  const embeddedJson = html.match(/<script id="speclens-project-snapshot" type="application\/json">([\s\S]*?)<\/script>/)?.[1];

  assert.ok(encoded.includes("\\u003c/script\\u003e"));
  assert.ok(embeddedJson);
  assert.deepEqual(JSON.parse(embeddedJson), JSON.parse(encoded));
  assert.doesNotMatch(html, /<img src=x/);
  assert.deepEqual(readProjectSnapshot({
    getElementById(id) {
      assert.equal(id, "speclens-project-snapshot");
      return { textContent: embeddedJson };
    }
  }), JSON.parse(encoded));
});

test("embeds an optional validated Git history snapshot as inert JSON", () => {
  const snapshot = validSnapshot({ history: validHistory() });
  const html = embedProjectSnapshot("<body><!-- SPECLENS_PROJECT_SNAPSHOT --></body>", snapshot);
  const embeddedJson = html.match(/<script id="speclens-project-snapshot" type="application\/json">([\s\S]*?)<\/script>/)?.[1];

  assert.ok(embeddedJson);
  assert.doesNotMatch(html, /<script>alert/);
  assert.deepEqual(readProjectSnapshot({
    getElementById() { return { textContent: embeddedJson }; }
  }).history, validHistory());
  assert.equal(readProjectSnapshot({
    getElementById() { return { textContent: serializeProjectSnapshot(validSnapshot()) }; }
  }).history, undefined);
});

test("rejects malformed or unrecognized Git history snapshots", () => {
  const base = validSnapshot();
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ status: "available", revisions: [] }) }), /available.*revision/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ status: "unavailable", reason: null, revisions: [] }) }), /unavailable.*reason/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ status: "empty", reason: "not null", revisions: [] }) }), /reason.*null/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ limit: 10 }) }), /limit.*50/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ hasMore: "false" }) }), /hasMore/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ revisions: [{ ...validHistory().revisions[0], hash: "not-a-hash" }] }) }), /commit hash/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ revisions: [{ ...validHistory().revisions[0], changes: [{ status: "added", previousPath: null, currentPath: "specs/001-checkout/notes.md", patch: "bad" }] }] }) }), /supported project-relative path/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ revisions: [{ ...validHistory().revisions[0], changes: [{ status: "added", previousPath: "specs/001-checkout/spec.md", currentPath: "specs/001-checkout/spec.md", patch: "bad" }] }] }) }), /added.*path/i);
  assert.throws(() => serializeProjectSnapshot({ ...base, history: validHistory({ revisions: [{ ...validHistory().revisions[0], changes: [{ status: "moved", previousPath: null, currentPath: "specs/001-checkout/spec.md", patch: "bad" }] }] }) }), /change status/i);
});

test("rejects snapshots with unsafe, duplicate, or unrecognized file paths", () => {
  assert.throws(() => serializeProjectSnapshot(validSnapshot({ name: "  " })), /project name/i);
  assert.throws(() => serializeProjectSnapshot(validSnapshot({ files: [] })), /at least one/i);
  assert.throws(() => serializeProjectSnapshot(validSnapshot({ files: [
    { path: "../secrets.md", content: "private" }
  ] })), /supported project-relative path/i);
  assert.throws(() => serializeProjectSnapshot(validSnapshot({ files: [
    { path: "specs/001-checkout/notes.md", content: "not a supported artifact" }
  ] })), /supported project-relative path/i);
  assert.throws(() => serializeProjectSnapshot(validSnapshot({ files: [
    { path: "specs/001-checkout/spec.md", content: "one" },
    { path: "specs/001-checkout/spec.md", content: "two" }
  ] })), /duplicate/i);
  assert.throws(() => embedProjectSnapshot("<body></body>", validSnapshot()), /snapshot marker/i);
});

test("collects only recognized Spec Kit documents in stable project-relative order", async context => {
  const root = await createTempProject(context);
  await writeFixtureFile(root, ".specify/memory/constitution.md", "# Local principles");
  await writeFixtureFile(root, "specs/002-payments/spec.md", "# Payments");
  await writeFixtureFile(root, "specs/002-payments/tasks.md", "# Tasks\n\n- [ ] Capture payment");
  await writeFixtureFile(root, "specs/002-payments/api-contract.md", "# Payments API");
  await writeFixtureFile(root, "specs/002-payments/notes.md", "Unrecognized companion note");
  await writeFixtureFile(root, "specs/002-payments/contracts/api-contract.md", "Nested file");
  await writeFixtureFile(root, "README.md", "Unrelated repository documentation");
  await writeFixtureFile(root, ".env", "UNRELATED_SECRET=not-a-spec");

  const snapshot = await collectSpecKitFiles(root);

  assert.match(snapshot.name, /^speclens cli /);
  assert.deepEqual(snapshot.files.map(file => file.path), [
    ".specify/memory/constitution.md",
    "specs/002-payments/api-contract.md",
    "specs/002-payments/contracts/api-contract.md",
    "specs/002-payments/spec.md",
    "specs/002-payments/tasks.md"
  ]);
  assert.equal(snapshot.files.find(file => file.path.endsWith("spec.md")).content, "# Payments");
  assert.ok(snapshot.files.every(file => Number.isFinite(file.lastModified) && file.lastModified >= 0));
  assert.match(JSON.stringify(snapshot), /Nested file/);
  assert.doesNotMatch(JSON.stringify(snapshot), /UNRELATED_SECRET|Unrecognized companion note|Unrelated repository documentation/);
});

test("collects generic outputs from separate extension folders and configured roots", async context => {
  const root = await createTempProject(context);
  await writeFixtureFile(root, "specs/001-checkout/spec.md", "# Checkout");
  await writeFixtureFile(root, "specs/001-checkout/notes.md", "must stay with feature source");
  await writeFixtureFile(root, "specs/improves/001-audit.md", "# Improve prompt");
  await writeFixtureFile(root, "specs/quality-review/summary.txt", "Generic extension output");
  await writeFixtureFile(root, "reports/audit/findings.json", "{\"status\":\"open\"}");
  await writeFixtureFile(root, ".speclens.json", JSON.stringify({
    version: 1,
    extensions: [{ id: "custom-audit", name: "Custom audit", paths: ["reports/audit"] }]
  }));

  const snapshot = await collectSpecKitFiles(root);

  assert.deepEqual(snapshot.files.map(file => file.path), [
    "reports/audit/findings.json",
    "specs/001-checkout/spec.md",
    "specs/improves/001-audit.md",
    "specs/quality-review/summary.txt"
  ]);
  assert.deepEqual(snapshot.extensions.map(extension => [extension.id, extension.adapter]), [
    ["custom-audit", "generic"],
    ["improve", "improve"],
    ["quality-review", "generic"]
  ]);
  assert.doesNotMatch(JSON.stringify(snapshot), /must stay with feature source/);
});

test("reads installed Spec Kit extensions and recognizes Improve without generated prompts", async context => {
  const root = await createTempProject(context);
  await writeFixtureFile(root, ".specify/extensions.yml", "installed:\n- brownfield\n- improve\nsettings:\n  telemetry: false\n");

  const snapshot = await collectSpecKitFiles(root);

  assert.deepEqual(snapshot.installedExtensions.map(extension => extension.id), ["brownfield", "improve"]);
  assert.deepEqual(snapshot.extensions.find(extension => extension.id === "improve"), {
    id: "improve", name: "Improve", paths: ["specs/improves"], adapter: "improve"
  });
  assert.deepEqual(snapshot.files, []);
});

test("collects nested checklist, contract, quickstart, and configured workflow artifacts safely", async context => {
  const root = await createTempProject(context);
  await writeFixtureFile(root, "specs/003-orders/spec.md", "# Orders");
  await writeFixtureFile(root, "specs/003-orders/quickstart.md", "# Start here");
  await writeFixtureFile(root, "specs/003-orders/checklists/requirements.md", "# Quality");
  await writeFixtureFile(root, "specs/003-orders/checklists/review/api.md", "# API review");
  await writeFixtureFile(root, "specs/003-orders/contracts/openapi.yaml", "openapi: 3.1.0");
  await writeFixtureFile(root, "specs/003-orders/contracts/proto/order.proto", "syntax = \"proto3\";");
  await writeFixtureFile(root, "outside/linked-target/hidden.yaml", "must not be followed");
  try {
    await symlink(
      path.join(root, "outside/linked-target"),
      path.join(root, "specs/003-orders/contracts/linked-directory"),
      process.platform === "win32" ? "junction" : "dir"
    );
  } catch (error) {
    if (!new Set(["EPERM", "EACCES", "ENOTSUP"]).has(error.code)) throw error;
  }
  await writeFixtureFile(root, "specs/003-orders/contracts/ignored.xml", "<secret />");
  await writeFixtureFile(root, ".specify/workflows/speckit/workflow.yml", "steps:\n  - id: review-spec\n    type: gate");
  await writeFixtureFile(root, ".specify/workflows/readme.txt", "not workflow config");
  await writeFixtureFile(root, "specs/003-orders/contracts/README.md", "outside extension example");

  const snapshot = await collectSpecKitFiles(root);

  assert.deepEqual(snapshot.files.map(file => file.path), [
    ".specify/workflows/speckit/workflow.yml",
    "specs/003-orders/checklists/requirements.md",
    "specs/003-orders/checklists/review/api.md",
    "specs/003-orders/contracts/README.md",
    "specs/003-orders/contracts/openapi.yaml",
    "specs/003-orders/contracts/proto/order.proto",
    "specs/003-orders/quickstart.md",
    "specs/003-orders/spec.md"
  ]);
  assert.equal(isRecognizedSpecKitPath("specs/003-orders/contracts/nested/openapi.json"), true);
  assert.equal(isRecognizedSpecKitPath("specs/003-orders/contracts/nested/openapi.xml"), false);
  assert.equal(isRecognizedSpecKitPath(".specify/workflows/speckit/workflow.yml"), true);
  assert.equal(isRecognizedSpecKitPath(".specify/workflows/../../secret.yml"), false);
});

test("collects a constitution-only project and ignores non-Markdown siblings", async context => {
  const root = await createTempProject(context);
  await writeFixtureFile(root, "constitution.md", "# Principles");
  await writeFixtureFile(root, "specs/README.txt", "not markdown");

  const snapshot = await collectSpecKitFiles(root);

  assert.equal(snapshot.files.length, 1);
  assert.equal(snapshot.files[0].path, "constitution.md");
});

test("preview server binds to loopback and serves an embedded read-only snapshot", async context => {
  const snapshot = {
    name: "Preview Fixture",
    files: [{ path: "specs/001-checkout/spec.md", content: "# Checkout\n\n- FR-001: Confirm order." }]
  };
  const server = createSpecLensServer({ snapshot });
  context.after(() => new Promise(resolve => server.close(() => resolve())));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  const origin = `http://127.0.0.1:${address.port}`;

  assert.equal(address.address, "127.0.0.1");
  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-type"), /text\/html/);
  assert.match(await page.text(), /Preview Fixture/);

  const app = await fetch(`${origin}/app.js`);
  assert.equal(app.status, 200);
  assert.match(app.headers.get("content-type"), /javascript/);
  assert.equal((await fetch(`${origin}/app.js`, { method: "HEAD" })).status, 200);
  assert.equal((await fetch(`${origin}/app.js`, { method: "POST" })).status, 405);
  assert.equal((await fetch(`${origin}/README.md`)).status, 404);
  assert.equal((await fetch(`${origin}/%2e%2e%2fREADME.md`)).status, 403);
});

test("local preview can edit a generic extension artifact in its declared output root", async context => {
  const projectRoot = await createTempProject(context);
  const artifactPath = "reports/quality/findings.md";
  await writeFixtureFile(projectRoot, artifactPath, "# Before");
  const snapshot = {
    name: "Editable extension fixture",
    files: [
      { path: "specs/001-checkout/spec.md", content: "# Checkout" },
      { path: artifactPath, content: "# Before" }
    ],
    extensions: [{ id: "quality-review", name: "Quality Review", paths: ["reports/quality"] }]
  };
  const server = createSpecLensServer({ projectRoot, snapshot });
  context.after(() => new Promise(resolve => server.close(() => resolve())));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/documents/save`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: `http://127.0.0.1:${server.address().port}`
    },
    body: JSON.stringify({ path: artifactPath, expectedContent: "# Before", content: "# After" })
  });

  assert.equal(response.status, 200);
  const saved = await response.json();
  assert.equal(saved.ok, true);
  assert.equal(saved.path, artifactPath);
  assert.equal(saved.content, "# After");
  assert.equal(saved.lastModified, Math.max(0, Math.trunc((await stat(path.join(projectRoot, artifactPath))).mtimeMs)));
  assert.equal(await readFile(path.join(projectRoot, artifactPath), "utf8"), "# After");
});

test("defaults to preview and resolves the selected project and port", () => {
  assert.deepEqual(parseCliArguments([], process.cwd()), {
    command: "preview",
    projectPath: process.cwd(),
    port: 4400
  });
  assert.deepEqual(parseCliArguments(["preview", "--project", ".", "--port=0"], process.cwd()), {
    command: "preview",
    projectPath: process.cwd(),
    port: 0
  });
});

test("agent setup installs traceability and diagram skills with Claude instructions idempotently", async context => {
  const project = await createTempProject(context);
  const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const skillPath = path.join(project, ".claude", "skills", "speckit-traceability", "SKILL.md");
  const diagramSkillPath = path.join(project, ".claude", "skills", "speclens-diagrams", "SKILL.md");
  const instructionsPath = path.join(project, ".claude", "CLAUDE.md");
  const originalInstructions = "# Project instructions\n\nUse the existing conventions.\n";
  await writeFixtureFile(project, ".claude/CLAUDE.md", originalInstructions);

  assert.deepEqual(parseCliArguments(["agent", "setup", "--project", project], process.cwd()), {
    command: "agent-setup",
    projectPath: project
  });
  assert.throws(() => parseCliArguments(["agent", "setup", "--port", "4400"], process.cwd()), /not available with agent setup/i);

  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };
  const first = await runCli(["agent", "setup", "--project", project], { stdout, stderr });
  const installedSkill = await readFile(skillPath, "utf8");
  const installedDiagramSkill = await readFile(diagramSkillPath, "utf8");
  const expectedSkill = await readFile(path.join(packageRoot, ".agents", "skills", "speckit-traceability", "SKILL.md"), "utf8");
  const expectedDiagramSkill = await readFile(path.join(packageRoot, ".agents", "skills", "speclens-diagrams", "SKILL.md"), "utf8");
  const installedInstructions = await readFile(instructionsPath, "utf8");

  assert.equal(first.exitCode, 0, stderr.value);
  assert.equal(first.setup.skillChanged, true);
  assert.equal(first.setup.instructionsChanged, true);
  assert.equal(installedSkill, expectedSkill);
  assert.equal(installedDiagramSkill, expectedDiagramSkill);
  assert.ok(installedInstructions.startsWith(originalInstructions));
  assert.match(installedInstructions, /@skills\/speckit-traceability\/SKILL\.md/);
  assert.match(installedInstructions, /@skills\/speclens-diagrams\/SKILL\.md/);
  assert.match(stdout.value, /Open Claude Code in this project/);

  stdout.value = "";
  stderr.value = "";
  const second = await runCli(["agent", "setup", "--project", project], { stdout, stderr });
  const repeatedInstructions = await readFile(instructionsPath, "utf8");
  assert.equal(second.exitCode, 0, stderr.value);
  assert.equal(second.setup.skillChanged, false);
  assert.equal(second.setup.instructionsChanged, false);
  assert.equal(repeatedInstructions, installedInstructions);
  assert.equal((repeatedInstructions.match(/@skills\/speckit-traceability\/SKILL\.md/g) || []).length, 1);
  assert.equal((repeatedInstructions.match(/@skills\/speclens-diagrams\/SKILL\.md/g) || []).length, 1);
});

test("agent setup preserves a conflicting skill and does not add a partial import", async context => {
  const project = await createTempProject(context);
  const conflictingSkill = "# A project-owned traceability skill\n";
  const originalInstructions = "# Project instructions\n";
  await writeFixtureFile(project, ".claude/skills/speckit-traceability/SKILL.md", conflictingSkill);
  await writeFixtureFile(project, ".claude/CLAUDE.md", originalInstructions);
  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };

  const result = await runCli(["agent", "setup", "--project", project], { stdout, stderr });

  assert.equal(result.exitCode, 1);
  assert.match(stderr.value, /different skill already exists/i);
  assert.equal(await readFile(path.join(project, ".claude/skills/speckit-traceability/SKILL.md"), "utf8"), conflictingSkill);
  assert.equal(await readFile(path.join(project, ".claude/CLAUDE.md"), "utf8"), originalInstructions);
});

test("CLI preview prints a local URL and serves the selected project", async context => {
  const projectRoot = await createTempProject(context);
  await writeFixtureFile(projectRoot, "specs/001-checkout/spec.md", "# CLI Checkout\n\n- FR-001: Confirm the order.");
  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };
  const result = await runCli(["preview", "--project", projectRoot, "--port", "0"], {
    workingDirectory: projectRoot,
    stdout,
    stderr
  });
  assert.equal(result.exitCode, 0, stderr.value);
  assert.ok(result.server);
  context.after(() => new Promise(resolve => result.server.close(() => resolve())));

  const page = await fetch(result.url);
  const html = await page.text();
  assert.equal(page.status, 200);
  assert.match(html, /CLI Checkout/);
  assert.match(html, /speclens-project-snapshot/);
  assert.match(stdout.value, /1 feature/);
});

test("CLI preview and static build include local specification history", { skip: !gitAvailable }, async context => {
  const project = await createTempProject(context);
  await writeFixtureFile(project, "specs/001-checkout/spec.md", "# Checkout\n\n- FR-001: Place an order.\n");
  runGit(project, ["init"]);
  runGit(project, ["config", "user.name", "CLI History Test"]);
  runGit(project, ["config", "user.email", "cli-history@example.invalid"]);
  runGit(project, ["add", "--all"]);
  runGit(project, ["commit", "-m", "Add checkout specification"]);

  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };
  const preview = await runCli(["preview", "--project", project, "--port", "0"], {
    workingDirectory: project,
    stdout,
    stderr
  });
  if (preview.server) context.after(() => new Promise(resolve => preview.server.close(() => resolve())));
  assert.equal(preview.exitCode, 0, stderr.value);
  assert.equal(preview.snapshot.history.status, "available");
  assert.equal(preview.snapshot.history.revisions[0].subject, "Add checkout specification");
  assert.match(preview.snapshot.history.revisions[0].changes[0].patch, /\+\# Checkout/);

  const outputPath = path.join(project, "static site");
  const build = await runCli(["build", "--project", project, "--out", outputPath], {
    workingDirectory: project,
    stdout,
    stderr
  });
  assert.equal(build.exitCode, 0, stderr.value);
  assert.equal(build.snapshot.history.status, "available");
  const indexHtml = await readFile(path.join(outputPath, "index.html"), "utf8");
  assert.match(indexHtml, /Add checkout specification/);
  const embeddedSnapshot = indexHtml.match(/<script id="speclens-project-snapshot" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(embeddedSnapshot);
  assert.deepEqual(JSON.parse(embeddedSnapshot).history, build.snapshot.history);
  assert.ok((await readdir(outputPath)).includes("git-history.js"));
});

test("CLI preview remains available when a supported project has no Git repository", async context => {
  const project = await createTempProject(context);
  await writeFixtureFile(project, "specs/001-checkout/spec.md", "# Checkout");
  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };
  const preview = await runCli(["preview", "--project", project, "--port", "0"], {
    workingDirectory: project,
    stdout,
    stderr
  });
  if (preview.server) context.after(() => new Promise(resolve => preview.server.close(() => resolve())));

  assert.equal(preview.exitCode, 0, stderr.value);
  assert.equal(preview.snapshot.history.status, "unavailable");
  assert.match(preview.snapshot.history.reason, /not inside a Git repository/i);
  assert.match(await (await fetch(preview.url)).text(), /Checkout/);
});

test("build creates an allowlisted static portal from the selected project", async context => {
  const parent = await mkdtemp(path.join(os.tmpdir(), "speclens export "));
  context.after(() => rm(parent, { recursive: true, force: true }));
  const projectRoot = path.join(parent, "Northstar workspace");
  const outputPath = path.join(parent, "site export");
  await writeFixtureFile(projectRoot, ".specify/memory/constitution.md", "# Private principles");
  await writeFixtureFile(projectRoot, "specs/001-checkout/spec.md", "# CLI Checkout\n\n- FR-001: Confirm the order.");
  await writeFixtureFile(projectRoot, "specs/001-checkout/notes.md", "UNRELATED_NOTE=must_not_ship");
  await writeFixtureFile(projectRoot, ".env", "UNRELATED_SECRET=must_not_ship");
  await mkdir(outputPath);
  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };

  const result = await runCli(["build", "--project", projectRoot, "--out", outputPath], {
    workingDirectory: parent,
    stdout,
    stderr
  });

  assert.equal(result.exitCode, 0, stderr.value);
  assert.equal(result.outputPath, outputPath);
  assert.match(stdout.value, /static portal/i);
  const indexHtml = await readFile(path.join(outputPath, "index.html"), "utf8");
  assert.match(indexHtml, /speclens-project-snapshot/);
  assert.match(indexHtml, /CLI Checkout/);
  assert.doesNotMatch(indexHtml, /UNRELATED_NOTE|UNRELATED_SECRET/);
  assert.ok((await readdir(path.join(outputPath, "packages", "core"))).includes("index.js"));
  assert.ok((await readdir(outputPath)).includes("app.js"));

  const server = createSpecLensServer({ root: outputPath });
  context.after(() => new Promise(resolve => server.close(() => resolve())));
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const page = await fetch(`http://127.0.0.1:${server.address().port}`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /CLI Checkout/);
});

test("build refuses a non-empty output without changing it and defaults to speclens-site", async context => {
  const parent = await mkdtemp(path.join(os.tmpdir(), "speclens protected export "));
  context.after(() => rm(parent, { recursive: true, force: true }));
  const outputPath = path.join(parent, "existing site");
  await mkdir(outputPath);
  await writeFile(path.join(outputPath, "keep.txt"), "authored content", "utf8");
  const snapshot = {
    name: "Fixture",
    files: [{ path: "specs/001-checkout/spec.md", content: "# Checkout" }]
  };

  await assert.rejects(buildStaticPortal(snapshot, outputPath), /not empty/i);
  assert.deepEqual(await readdir(outputPath), ["keep.txt"]);
  assert.equal(await readFile(path.join(outputPath, "keep.txt"), "utf8"), "authored content");
  assert.equal(parseCliArguments(["build"], parent).outputPath, path.join(parent, "speclens-site"));
});

test("CLI help and version describe the supported commands and package", async () => {
  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };
  const helpResult = await runCli(["--help"], { stdout, stderr });
  const versionResult = await runCli(["--version"], { stdout, stderr });

  assert.equal(helpResult.exitCode, 0);
  assert.match(stdout.value, /speclens build/);
  assert.match(stdout.value, /--project/);
  assert.match(stdout.value, /specs\/\<feature\>\//);
  assert.equal(versionResult.exitCode, 0);
  assert.match(stdout.value, /SpecLens v0\.1\.0/);
});

test("the package command starts when npm resolves its CLI entry through a directory link", async context => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "speclens cli link "));
  context.after(() => rm(directory, { recursive: true, force: true }));
  const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const linkedPackage = path.join(directory, "speclens package");
  await symlink(packageRoot, linkedPackage, process.platform === "win32" ? "junction" : "dir");

  const output = execFileSync(process.execPath, [path.join(linkedPackage, "cli.js"), "--version"], {
    cwd: directory,
    encoding: "utf8",
    windowsHide: true
  });

  assert.match(output, /^SpecLens v0\.1\.0\s*$/);
});

test("CLI returns actionable errors for invalid options and missing projects", async context => {
  const parent = await mkdtemp(path.join(os.tmpdir(), "speclens cli errors "));
  context.after(() => rm(parent, { recursive: true, force: true }));
  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };

  const invalidOption = await runCli(["preview", "--port", "4400.5"], { workingDirectory: parent, stdout, stderr });
  assert.equal(invalidOption.exitCode, 2);
  assert.match(stderr.value, /port must be an integer/i);
  assert.throws(() => parseCliArguments(["unknown-command"], parent), /Unknown command/);
  assert.throws(() => parseCliArguments(["--unknown"], parent), /Unknown option/);
  assert.throws(() => parseCliArguments(["preview", "--project"], parent), /requires a value/);
  assert.throws(() => parseCliArguments(["build", "--port", "4400"], parent), /only available with the preview/);

  stderr.value = "";
  const missingProject = await runCli(["preview", "--project", path.join(parent, "missing")], { workingDirectory: parent, stdout, stderr });
  assert.equal(missingProject.exitCode, 1);
  assert.match(stderr.value, /cannot read project directory/i);

  const emptyProject = path.join(parent, "empty project");
  const outputPath = path.join(parent, "empty export");
  await mkdir(emptyProject);
  stderr.value = "";
  const noDocuments = await runCli(["build", "--project", emptyProject, "--out", outputPath], { workingDirectory: parent, stdout, stderr });
  assert.equal(noDocuments.exitCode, 1);
  assert.match(stderr.value, /no recognized Spec Kit documents/i);
  await assert.rejects(readFile(path.join(outputPath, "index.html")), { code: "ENOENT" });

  const project = path.join(parent, "valid project");
  const protectedOutput = path.join(parent, "protected export");
  await writeFixtureFile(project, "specs/001-checkout/spec.md", "# Checkout");
  await mkdir(protectedOutput);
  await writeFile(path.join(protectedOutput, "keep.txt"), "authored content", "utf8");
  stderr.value = "";
  const blockedBuild = await runCli(["build", "--project", project, "--out", protectedOutput], { workingDirectory: parent, stdout, stderr });
  assert.equal(blockedBuild.exitCode, 1);
  assert.match(stderr.value, /not empty/i);
  assert.deepEqual(await readdir(protectedOutput), ["keep.txt"]);
});

test("CLI reports a port conflict and suggests a replacement", async context => {
  const root = await createTempProject(context);
  await writeFixtureFile(root, "specs/001-checkout/spec.md", "# Checkout");
  const blocker = createServer();
  await new Promise((resolve, reject) => {
    blocker.once("error", reject);
    blocker.listen(0, "127.0.0.1", resolve);
  });
  context.after(() => new Promise(resolve => blocker.close(() => resolve())));
  const port = blocker.address().port;
  const stdout = { value: "", write(value) { this.value += value; } };
  const stderr = { value: "", write(value) { this.value += value; } };

  const result = await runCli(["preview", "--project", root, "--port", String(port)], {
    workingDirectory: root,
    stdout,
    stderr
  });

  assert.equal(result.exitCode, 1);
  assert.match(stderr.value, new RegExp(`Port ${port} is already in use`));
  assert.match(stderr.value, /--port <number>/);
});
