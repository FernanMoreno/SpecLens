import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { isRecognizedSpecKitPath } from "./project-data.js";
import { normalizeExtensionDefinitions } from "./packages/core/extensions.js";

const execFileAsync = promisify(execFile);
export const SPEC_HISTORY_LIMIT = 50;
const supportedDocuments = ["spec.md", "plan.md", "tasks.md", "research.md", "data-model.md", "api-contract.md"];

function escapeGlobPrefix(prefix) {
  return prefix.replace(/[\\*?\[\]]/g, "\\$&");
}

function getHistoryPathspecs(prefix, extensions) {
  const escapedPrefix = escapeGlobPrefix(prefix);
  const extensionRoots = new Set(["specs/improves", ...extensions.flatMap(extension => extension.paths)]);
  return [
    `:(icase,literal)${escapedPrefix}.specify/memory/constitution.md`,
    `:(icase,literal)${escapedPrefix}constitution.md`,
    ...supportedDocuments.map(filename => `:(icase,glob)${escapedPrefix}specs/*/${filename}`),
    ...[...extensionRoots].map(root => `:(icase,glob)${escapedPrefix}${root}/**`)
  ];
}

async function runGit(projectDirectory, args, gitExecutable) {
  const environment = {
    ...process.env,
    GIT_OPTIONAL_LOCKS: "0",
    GIT_TERMINAL_PROMPT: "0"
  };
  return execFileAsync(gitExecutable, ["-C", projectDirectory, "--no-pager", ...args], {
    encoding: "utf8",
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024,
    env: environment
  }).then(result => result.stdout);
}

function unavailableReason(error) {
  if (error?.code === "ENOENT") return "Git is not installed or is not available on PATH.";
  const detail = `${error?.stderr || ""} ${error?.message || ""}`;
  if (/not a git repository/i.test(detail)) return "This project is not inside a Git repository.";
  if (/shallow|missing object|bad object|not a valid object/i.test(detail)) {
    return "Git history could not be fully read from this local checkout.";
  }
  return "Git history could not be read from this local project.";
}

function unavailableHistory(reason) {
  return { status: "unavailable", reason, limit: SPEC_HISTORY_LIMIT, hasMore: false, revisions: [] };
}

function parseCommitMetadata(output, expectedHash) {
  const fields = output.split("\u0000");
  if (fields.length < 5) throw new Error("Git returned incomplete commit metadata.");
  const [hash, parents, authoredAt, author] = fields;
  const subject = fields.slice(4).join("\u0000").replace(/[\r\n]+$/, "");
  if (hash !== expectedHash) throw new Error("Git returned a different commit than requested.");
  const parentHashes = parents.trim() ? parents.trim().split(/\s+/) : [];
  return {
    hash,
    shortHash: hash.slice(0, 7),
    parentHash: parentHashes[0] || null,
    author: author.replace(/[\r\n]+$/, ""),
    authoredAt: authoredAt.replace(/[\r\n]+$/, ""),
    subject,
    isMerge: parentHashes.length > 1
  };
}

function parseNameStatus(output) {
  const tokens = output.split("\u0000");
  const records = [];
  for (let index = 0; index < tokens.length;) {
    const status = tokens[index++];
    if (!status) continue;
    if (/^[RC]\d+$/.test(status)) {
      const previousPath = tokens[index++];
      const currentPath = tokens[index++];
      if (previousPath && currentPath) records.push({ status: status[0], previousPath, currentPath });
      continue;
    }
    const filePath = tokens[index++];
    if (filePath) records.push({ status: status[0], filePath });
  }
  return records;
}

function relativeToProject(filePath, prefix, extensions) {
  const normalized = filePath.replace(/\\/g, "/");
  if (prefix && !normalized.startsWith(prefix)) return null;
  const relativePath = prefix ? normalized.slice(prefix.length) : normalized;
  return isRecognizedSpecKitPath(relativePath, extensions) ? relativePath : null;
}

function normalizeChanges(records, prefix, extensions) {
  const changes = [];
  const seen = new Set();
  for (const record of records) {
    let status;
    let previousPath = null;
    let currentPath = null;

    if (record.status === "R") {
      const previous = relativeToProject(record.previousPath, prefix, extensions);
      const current = relativeToProject(record.currentPath, prefix, extensions);
      if (previous && current) {
        status = "renamed";
        previousPath = previous;
        currentPath = current;
      } else if (previous) {
        status = "deleted";
        previousPath = previous;
      } else if (current) {
        status = "added";
        currentPath = current;
      } else continue;
    } else {
      const relativePath = relativeToProject(record.filePath, prefix, extensions);
      if (!relativePath) continue;
      if (record.status === "A") {
        status = "added";
        currentPath = relativePath;
      } else if (record.status === "D") {
        status = "deleted";
        previousPath = relativePath;
      } else {
        status = "modified";
        previousPath = relativePath;
        currentPath = relativePath;
      }
    }

    const key = `${previousPath?.toLowerCase() || ""}\u0000${currentPath?.toLowerCase() || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    changes.push({ status, previousPath, currentPath, patch: "" });
  }
  return changes;
}

async function collectChangePatch(projectDirectory, revision, change, gitExecutable) {
  const paths = [...new Set([change.previousPath, change.currentPath].filter(Boolean))];
  const options = ["--no-ext-diff", "--no-textconv", "--unified=3", "--diff-algorithm=myers"];
  let args;
  if (revision.parentHash) {
    args = ["diff", ...options, "--find-renames=50%", revision.parentHash, revision.hash, "--", ...paths];
  } else {
    args = ["show", "--root", "--format=", ...options, "--find-renames=50%", revision.hash, "--", ...paths];
  }
  return runGit(projectDirectory, args, gitExecutable);
}

async function collectRevision(projectDirectory, hash, prefix, pathspecs, gitExecutable, extensions) {
  const metadataOutput = await runGit(projectDirectory, [
    "show", "-s", "--format=%H%x00%P%x00%aI%x00%an%x00%s", hash
  ], gitExecutable);
  const revision = parseCommitMetadata(metadataOutput, hash);

  const diffArgs = ["diff-tree", "--no-commit-id", "-r", "--name-status", "-z", "--find-renames=50%"];
  if (revision.parentHash) diffArgs.push(revision.parentHash, hash);
  else diffArgs.push("--root", hash);
  diffArgs.push("--", ...pathspecs);

  const nameStatus = await runGit(projectDirectory, diffArgs, gitExecutable);
  revision.changes = normalizeChanges(parseNameStatus(nameStatus), prefix, extensions);
  for (const change of revision.changes) {
    change.patch = await collectChangePatch(projectDirectory, revision, change, gitExecutable);
  }
  return revision.changes.length ? revision : null;
}

/** Read the selected project's local, committed Spec Kit history without writing to Git. */
export async function collectSpecHistory(projectDirectory, { gitExecutable = "git", extensions = [] } = {}) {
  if (typeof projectDirectory !== "string" || !projectDirectory) {
    return unavailableHistory("A project directory is required to read Git history.");
  }

  try {
    const normalizedExtensions = normalizeExtensionDefinitions(extensions);
    await runGit(projectDirectory, ["rev-parse", "--show-toplevel"], gitExecutable);
    const prefix = (await runGit(projectDirectory, ["rev-parse", "--show-prefix"], gitExecutable))
      .trim()
      .replace(/\\/g, "/");
    const pathspecs = getHistoryPathspecs(prefix, normalizedExtensions);
    const logOutput = await runGit(projectDirectory, [
      "log", "--date-order", "--find-renames=50%", "--format=%H", "--max-count=51", "--", ...pathspecs
    ], gitExecutable);
    const hashes = logOutput.split(/\r?\n/).map(value => value.trim()).filter(value => /^[0-9a-f]{40,64}$/.test(value));
    if (!hashes.length) return { status: "empty", reason: null, limit: SPEC_HISTORY_LIMIT, hasMore: false, revisions: [] };

    const hasMore = hashes.length > SPEC_HISTORY_LIMIT;
    const revisions = [];
    for (const hash of hashes.slice(0, SPEC_HISTORY_LIMIT)) {
      const revision = await collectRevision(projectDirectory, hash, prefix, pathspecs, gitExecutable, normalizedExtensions);
      if (revision) revisions.push(revision);
    }
    if (!revisions.length) return { status: "empty", reason: null, limit: SPEC_HISTORY_LIMIT, hasMore: false, revisions: [] };
    return { status: "available", reason: null, limit: SPEC_HISTORY_LIMIT, hasMore, revisions };
  } catch (error) {
    return unavailableHistory(unavailableReason(error));
  }
}
