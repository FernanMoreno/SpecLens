import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { collectSpecHistory } from "../git-history.js";

const gitAvailable = spawnSync("git", ["--version"], { stdio: "ignore", windowsHide: true }).status === 0;

function runGit(directory, args) {
  return execFileSync("git", args, {
    cwd: directory,
    encoding: "utf8",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"]
  }).trim();
}

async function createRepository(context) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "speclens history fixture "));
  context.after(() => rm(directory, { recursive: true, force: true }));
  runGit(directory, ["init"]);
  runGit(directory, ["config", "user.name", "SpecLens Test Author"]);
  runGit(directory, ["config", "user.email", "speclens-tests@example.invalid"]);
  return directory;
}

async function writeRepositoryFile(directory, relativePath, content) {
  const absolutePath = path.join(directory, ...relativePath.split("/"));
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, content, "utf8");
}

function commitAll(directory, subject) {
  runGit(directory, ["add", "--all"]);
  runGit(directory, ["commit", "-m", subject]);
  return runGit(directory, ["rev-parse", "HEAD"]);
}

test("collects only recognized specification revisions with source paths and commit metadata", { skip: !gitAvailable }, async context => {
  const directory = await createRepository(context);
  await writeRepositoryFile(directory, ".specify/memory/constitution.md", "# Principles\n");
  await writeRepositoryFile(directory, "specs/001-checkout/spec.md", "# Checkout\n\n- FR-001: Place an order.\n");
  await writeRepositoryFile(directory, "README.md", "Unrelated docs\n");
  const initialHash = commitAll(directory, "Create checkout specification");

  await writeRepositoryFile(directory, "app.js", "export const app = true;\n");
  commitAll(directory, "Change only the application code");

  await writeRepositoryFile(directory, "specs/001-checkout/plan.md", "# Checkout plan\n\n- Confirm payment.\n");
  await writeRepositoryFile(directory, "app.js", "export const app = false;\n");
  const latestHash = commitAll(directory, "Plan checkout implementation");

  const history = await collectSpecHistory(directory);

  assert.equal(history.status, "available");
  assert.equal(history.reason, null);
  assert.equal(history.limit, 50);
  assert.equal(history.hasMore, false);
  assert.deepEqual(history.revisions.map(revision => revision.hash), [latestHash, initialHash]);
  assert.equal(history.revisions[0].shortHash, latestHash.slice(0, history.revisions[0].shortHash.length));
  assert.equal(history.revisions[0].author, "SpecLens Test Author");
  assert.ok(Number.isFinite(Date.parse(history.revisions[0].authoredAt)));
  assert.equal(history.revisions[0].subject, "Plan checkout implementation");
  assert.deepEqual(history.revisions[0].changes.map(change => change.currentPath || change.previousPath), [
    "specs/001-checkout/plan.md"
  ]);
  assert.deepEqual(history.revisions[1].changes.map(change => change.currentPath || change.previousPath).sort(), [
    ".specify/memory/constitution.md",
    "specs/001-checkout/spec.md"
  ]);
  assert.ok(history.revisions.every(revision => revision.changes.length > 0));
});

test("collects Improve and generic extension history when their roots are declared", { skip: !gitAvailable }, async context => {
  const directory = await createRepository(context);
  await writeRepositoryFile(directory, "specs/001-checkout/spec.md", "# Checkout\n");
  await writeRepositoryFile(directory, "specs/improves/001-audit.md", "# Improve prompt\n");
  await writeRepositoryFile(directory, "reports/quality/findings.json", "{\"status\":\"open\"}\n");
  const firstHash = commitAll(directory, "Add extension outputs");
  await writeRepositoryFile(directory, "reports/quality/findings.json", "{\"status\":\"done\"}\n");
  const latestHash = commitAll(directory, "Update quality review");

  const history = await collectSpecHistory(directory, {
    extensions: [{ id: "quality-review", name: "Quality Review", paths: ["reports/quality"] }]
  });

  assert.equal(history.status, "available");
  assert.deepEqual(history.revisions.map(revision => revision.hash), [latestHash, firstHash]);
  assert.deepEqual(history.revisions[0].changes.map(change => change.currentPath || change.previousPath), [
    "reports/quality/findings.json"
  ]);
  assert.deepEqual(history.revisions[1].changes.map(change => change.currentPath || change.previousPath).sort(), [
    "reports/quality/findings.json",
    "specs/001-checkout/spec.md",
    "specs/improves/001-audit.md"
  ]);
});

test("returns the newest fifty specification revisions and signals an older revision", { skip: !gitAvailable }, async context => {
  const directory = await createRepository(context);
  const relativePath = "specs/001-checkout/tasks.md";

  for (let index = 0; index < 51; index += 1) {
    await writeRepositoryFile(directory, relativePath, `# Tasks\n\n- [ ] Task ${index}\n`);
    commitAll(directory, `Update checkout task ${index}`);
  }

  const history = await collectSpecHistory(directory);

  assert.equal(history.status, "available");
  assert.equal(history.revisions.length, 50);
  assert.equal(history.limit, 50);
  assert.equal(history.hasMore, true);
  assert.equal(history.revisions[0].subject, "Update checkout task 50");
  assert.equal(history.revisions[49].subject, "Update checkout task 1");
});

test("collects root, modified, renamed, deleted, added, and merge patches against the first parent", { skip: !gitAvailable }, async context => {
  const directory = await createRepository(context);
  const specPath = "specs/001-checkout/spec.md";
  await writeRepositoryFile(directory, specPath, "# Checkout\n\n- FR-001: Place an order.\n");
  const rootHash = commitAll(directory, "Create checkout specification");

  await writeRepositoryFile(directory, specPath, "# Checkout\n\n- FR-001: Place a secure order.\n");
  const modifyHash = commitAll(directory, "Clarify checkout requirement");

  runGit(directory, ["mv", specPath, "specs/001-checkout/plan.md"]);
  const renameHash = commitAll(directory, "Rename checkout spec as plan");

  const mainBranch = runGit(directory, ["symbolic-ref", "--short", "HEAD"]);
  runGit(directory, ["switch", "-c", "history-side"]);
  await writeRepositoryFile(directory, "specs/001-checkout/tasks.md", "# Tasks\n\n- [ ] Verify checkout\n");
  await writeRepositoryFile(directory, "specs/001-checkout/notes.md", "UNSUPPORTED_SIDE_CONTENT=private\n");
  const sideHash = commitAll(directory, "Add checkout tasks");

  runGit(directory, ["switch", mainBranch]);
  await writeRepositoryFile(directory, "specs/001-checkout/api-contract.md", "# Checkout API\n\nPOST /checkout\n");
  const firstParentHash = commitAll(directory, "Add checkout API contract");
  runGit(directory, ["merge", "--no-ff", "history-side", "-m", "Merge checkout tasks"]);
  const mergeHash = runGit(directory, ["rev-parse", "HEAD"]);
  await unlink(path.join(directory, "specs/001-checkout/plan.md"));
  const deleteHash = commitAll(directory, "Remove checkout plan");
  const history = await collectSpecHistory(directory);

  const byHash = new Map(history.revisions.map(revision => [revision.hash, revision]));
  const root = byHash.get(rootHash);
  const modified = byHash.get(modifyHash);
  const renamed = byHash.get(renameHash);
  const side = byHash.get(sideHash);
  const merge = byHash.get(mergeHash);
  const deleted = byHash.get(deleteHash);

  assert.equal(history.status, "available");
  assert.equal(root.changes[0].status, "added");
  assert.match(root.changes[0].patch, /\+\# Checkout/);
  assert.match(modified.changes[0].patch, /-\- FR-001: Place an order/);
  assert.match(modified.changes[0].patch, /\+- FR-001: Place a secure order/);
  assert.deepEqual(renamed.changes.map(change => [change.status, change.previousPath, change.currentPath]), [[
    "renamed", specPath, "specs/001-checkout/plan.md"
  ]]);
  assert.match(renamed.changes[0].patch, /rename from specs\/001-checkout\/spec\.md/);
  assert.equal(side.changes[0].currentPath, "specs/001-checkout/tasks.md");
  assert.doesNotMatch(JSON.stringify(history), /UNSUPPORTED_SIDE_CONTENT|notes\.md/);
  assert.equal(merge.isMerge, true);
  assert.equal(merge.parentHash, firstParentHash);
  assert.deepEqual(merge.changes.map(change => change.currentPath || change.previousPath), ["specs/001-checkout/tasks.md"]);
  assert.match(merge.changes[0].patch, /\+- \[ \] Verify checkout/);
  assert.deepEqual(deleted.changes.map(change => [change.status, change.previousPath, change.currentPath]), [[
    "deleted", "specs/001-checkout/plan.md", null
  ]]);
  assert.match(deleted.changes[0].patch, /-\# Checkout/);
});

test("reports missing Git, non-repositories, empty history, and dirty checkouts without writes", { skip: !gitAvailable }, async context => {
  const nonRepository = await mkdtemp(path.join(os.tmpdir(), "speclens no git repo "));
  context.after(() => rm(nonRepository, { recursive: true, force: true }));
  const outsideGit = await collectSpecHistory(nonRepository);
  assert.equal(outsideGit.status, "unavailable");
  assert.match(outsideGit.reason, /not inside a Git repository/i);

  const missingGit = await collectSpecHistory(nonRepository, { gitExecutable: "speclens-missing-git-command" });
  assert.equal(missingGit.status, "unavailable");
  assert.match(missingGit.reason, /not installed|not available/i);

  const emptyDirectory = await createRepository(context);
  await writeRepositoryFile(emptyDirectory, "README.md", "Repository without Spec Kit changes.\n");
  commitAll(emptyDirectory, "Add repository readme");
  assert.equal((await collectSpecHistory(emptyDirectory)).status, "empty");

  const directory = await createRepository(context);
  const specPath = "specs/001-checkout/spec.md";
  await writeRepositoryFile(directory, specPath, "# Checkout\n\n- FR-001: Place an order.\n");
  commitAll(directory, "Add checkout spec");
  await writeRepositoryFile(directory, specPath, "# Checkout\n\n- FR-001: Uncommitted wording.\n");
  runGit(directory, ["status", "--porcelain"]);
  const indexBefore = await readFile(path.join(directory, ".git", "index"));
  const statusBefore = runGit(directory, ["status", "--porcelain"]);
  const headBefore = runGit(directory, ["rev-parse", "HEAD"]);
  const refsBefore = runGit(directory, ["show-ref", "--head"]);

  const history = await collectSpecHistory(directory);

  const indexAfter = await readFile(path.join(directory, ".git", "index"));
  assert.equal(history.status, "available");
  assert.equal(history.revisions.length, 1);
  assert.doesNotMatch(history.revisions[0].changes[0].patch, /Uncommitted wording/);
  assert.deepEqual(indexAfter, indexBefore);
  assert.equal(runGit(directory, ["status", "--porcelain"]), statusBefore);
  assert.equal(runGit(directory, ["rev-parse", "HEAD"]), headBefore);
  assert.equal(runGit(directory, ["show-ref", "--head"]), refsBefore);
});

test("keeps renamed documents within the recognized path scope", { skip: !gitAvailable }, async context => {
  const directory = await createRepository(context);
  const specPath = "specs/001-checkout/spec.md";
  const privateText = "PRIVATE_CONTENT_FROM_UNSUPPORTED_PATH";
  await writeRepositoryFile(directory, specPath, "# Public checkout spec\n");
  commitAll(directory, "Create checkout spec");

  runGit(directory, ["mv", specPath, "specs/001-checkout/notes.md"]);
  await writeRepositoryFile(directory, "specs/001-checkout/notes.md", privateText);
  const removalHash = commitAll(directory, "Move spec outside supported files");
  runGit(directory, ["mv", "specs/001-checkout/notes.md", "specs/001-checkout/research.md"]);
  const additionHash = commitAll(directory, "Move notes into supported research file");

  const history = await collectSpecHistory(directory);
  const removal = history.revisions.find(revision => revision.hash === removalHash);
  const addition = history.revisions.find(revision => revision.hash === additionHash);

  assert.deepEqual(removal.changes.map(change => [change.status, change.previousPath, change.currentPath]), [[
    "deleted", specPath, null
  ]]);
  assert.doesNotMatch(JSON.stringify(removal), /PRIVATE_CONTENT_FROM_UNSUPPORTED_PATH|notes\.md/);
  assert.deepEqual(addition.changes.map(change => [change.status, change.previousPath, change.currentPath]), [[
    "added", null, "specs/001-checkout/research.md"
  ]]);
  assert.match(addition.changes[0].patch, /\+PRIVATE_CONTENT_FROM_UNSUPPORTED_PATH/);
});
