import { inferExtensionDefinitions, isExtensionArtifactPath, normalizeExtensionDefinitions, normalizeInstalledExtensions } from "./packages/core/extensions.js";

export const PROJECT_SNAPSHOT_ELEMENT_ID = "speclens-project-snapshot";

const SNAPSHOT_MARKER = "<!-- SPECLENS_PROJECT_SNAPSHOT -->";
const supportedPathPattern = /^(?:\.specify\/memory\/constitution\.md|constitution\.md|\.specify\/workflows\/(?:[^/]+\/)*workflow\.ya?ml|specs\/[^/]+\/(?:spec|plan|tasks|research|data-model|api-contract|quickstart)\.md|specs\/[^/]+\/checklists\/(?:[^/]+\/)*[^/]+\.md|specs\/[^/]+\/contracts\/(?:[^/]+\/)*[^/]+\.(?:md|yaml|yml|json|proto))$/i;

export function isRecognizedSpecKitPath(filePath, extensions = []) {
  if (typeof filePath !== "string" || !filePath || filePath.includes("\\") || filePath.startsWith("/")) return false;
  const pathSegments = filePath.split("/");
  if (pathSegments.some(segment => !segment || segment === "." || segment === ".." || [".git", "node_modules"].includes(segment.toLowerCase()))) return false;
  return supportedPathPattern.test(filePath) || isExtensionArtifactPath(filePath, extensions);
}

const isGitObjectId = value => typeof value === "string" && /^[0-9a-f]{40,64}$/.test(value);

function normalizeDocumentChange(change, index, seenChanges, extensions) {
  if (!change || typeof change !== "object" || Array.isArray(change)) {
    throw new TypeError(`History document change ${index + 1} must be an object.`);
  }
  const { status, previousPath, currentPath, patch } = change;
  if (!["added", "deleted", "modified", "renamed"].includes(status)) {
    throw new TypeError(`History document change ${index + 1} has an unsupported change status.`);
  }
  if (previousPath !== null && !isRecognizedSpecKitPath(previousPath, extensions)) {
    throw new TypeError(`History document change ${index + 1} has an invalid previous path; use a supported project-relative path.`);
  }
  if (currentPath !== null && !isRecognizedSpecKitPath(currentPath, extensions)) {
    throw new TypeError(`History document change ${index + 1} has an invalid current path; use a supported project-relative path.`);
  }
  const pathsAreValid = status === "added"
    ? previousPath === null && currentPath !== null
    : status === "deleted"
      ? previousPath !== null && currentPath === null
      : status === "modified"
        ? previousPath !== null && previousPath === currentPath
        : previousPath !== null && currentPath !== null && previousPath.toLowerCase() !== currentPath.toLowerCase();
  if (!pathsAreValid) throw new TypeError(`History ${status} change has inconsistent before/after paths.`);
  if (typeof patch !== "string") throw new TypeError("History document change patch must be a string.");

  const key = `${previousPath?.toLowerCase() || ""}\u0000${currentPath?.toLowerCase() || ""}`;
  if (seenChanges.has(key)) throw new TypeError("Duplicate history document change paths are not allowed.");
  seenChanges.add(key);
  return { status, previousPath, currentPath, patch };
}

function normalizeRevision(revision, index, seenHashes, extensions) {
  if (!revision || typeof revision !== "object" || Array.isArray(revision)) {
    throw new TypeError(`Specification revision ${index + 1} must be an object.`);
  }
  const { hash, shortHash, parentHash, author, authoredAt, subject, isMerge } = revision;
  if (!isGitObjectId(hash)) throw new TypeError("Specification revision commit hash must be a full lowercase Git object ID.");
  if (seenHashes.has(hash)) throw new TypeError(`Duplicate specification revision hash: ${hash}.`);
  seenHashes.add(hash);
  if (typeof shortHash !== "string" || shortHash.length < 7 || !hash.startsWith(shortHash)) {
    throw new TypeError("Specification revision short hash must be a prefix of its commit hash.");
  }
  if (parentHash !== null && !isGitObjectId(parentHash)) {
    throw new TypeError("Specification revision parent hash must be null or a full lowercase Git object ID.");
  }
  if (typeof author !== "string") throw new TypeError("Specification revision author must be a string.");
  if (typeof authoredAt !== "string" || !Number.isFinite(Date.parse(authoredAt))) {
    throw new TypeError("Specification revision authoredAt must be an ISO-8601 date.");
  }
  if (typeof subject !== "string") throw new TypeError("Specification revision subject must be a string.");
  if (typeof isMerge !== "boolean") throw new TypeError("Specification revision isMerge must be a boolean.");
  if (!Array.isArray(revision.changes) || revision.changes.length === 0) {
    throw new TypeError("A specification revision must contain at least one recognized document change.");
  }
  const seenChanges = new Set();
  const changes = revision.changes.map((change, changeIndex) => normalizeDocumentChange(change, changeIndex, seenChanges, extensions));

  return { hash, shortHash, parentHash, author, authoredAt, subject, isMerge, changes };
}

function normalizeHistorySnapshot(history, extensions) {
  if (!history || typeof history !== "object" || Array.isArray(history)) {
    throw new TypeError("ProjectSnapshot.history must be a Git history object when provided.");
  }
  const { status, reason, limit, hasMore } = history;
  if (!["available", "empty", "unavailable"].includes(status)) {
    throw new TypeError("HistorySnapshot.status must be available, empty, or unavailable.");
  }
  if (status === "unavailable") {
    if (typeof reason !== "string" || !reason.trim()) throw new TypeError("Unavailable history requires a non-empty reason.");
  } else if (reason !== null) {
    throw new TypeError("Available or empty history reason must be null.");
  }
  if (limit !== 50) throw new TypeError("HistorySnapshot.limit must be 50.");
  if (typeof hasMore !== "boolean") throw new TypeError("HistorySnapshot.hasMore must be a boolean.");
  if (!Array.isArray(history.revisions)) throw new TypeError("HistorySnapshot.revisions must be a list.");
  if (history.revisions.length > limit) throw new TypeError("HistorySnapshot cannot contain more revisions than its limit.");
  if (history.revisions.length < limit && hasMore) throw new TypeError("HistorySnapshot.hasMore requires a full revision window.");
  if (status === "available" && history.revisions.length === 0) {
    throw new TypeError("Available history requires at least one revision.");
  }
  if (status !== "available" && (history.revisions.length > 0 || hasMore)) {
    throw new TypeError(`${status} history cannot contain revisions or indicate more history.`);
  }

  const seenHashes = new Set();
  const revisions = history.revisions.map((revision, index) => normalizeRevision(revision, index, seenHashes, extensions));
  return { status, reason, limit, hasMore, revisions };
}

function normalizeProjectSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    throw new TypeError("A project snapshot must be an object.");
  }

  const name = typeof snapshot.name === "string" ? snapshot.name.trim() : "";
  if (!name) throw new TypeError("A project name is required.");
  const configuredExtensions = normalizeExtensionDefinitions(snapshot.extensions || []);
  const installedExtensions = normalizeInstalledExtensions(snapshot.installedExtensions || []);
  if (!Array.isArray(snapshot.files) || (!snapshot.files.length && !installedExtensions.length)) {
    throw new TypeError("A project snapshot must contain at least one recognized document or installed extension.");
  }
  const extensions = inferExtensionDefinitions(snapshot.files, configuredExtensions);
  if (installedExtensions.some(extension => extension.id === "improve")
    && !extensions.some(extension => extension.id === "improve")) {
    extensions.push({ id: "improve", name: "Improve", paths: ["specs/improves"], adapter: "improve" });
    extensions.sort((left, right) => left.id.localeCompare(right.id));
  }

  const seenPaths = new Set();
  const files = snapshot.files.map((file, index) => {
    if (!file || typeof file !== "object" || Array.isArray(file)) {
      throw new TypeError(`Project file ${index + 1} must be an object.`);
    }
    const filePath = file.path;
    if (typeof filePath !== "string" || !filePath || filePath.includes("\\") || filePath.startsWith("/")) {
      throw new TypeError(`Project file ${index + 1} must have a normalized relative path.`);
    }
    if (!isRecognizedSpecKitPath(filePath, extensions)) {
      throw new TypeError(`Project file ${index + 1} must use a supported project-relative path.`);
    }
    if (typeof file.content !== "string") {
      throw new TypeError(`Project file ${filePath} must have string content.`);
    }
    const normalizedPath = filePath.toLowerCase();
    if (seenPaths.has(normalizedPath)) throw new TypeError(`Duplicate project file path: ${filePath}.`);
    seenPaths.add(normalizedPath);

    if (file.lastModified !== undefined && (!Number.isFinite(file.lastModified) || file.lastModified < 0)) {
      throw new TypeError(`Project file ${filePath} has an invalid modification time.`);
    }

    return {
      path: filePath,
      content: file.content,
      ...(file.lastModified !== undefined ? { lastModified: file.lastModified } : {})
    };
  }).sort((left, right) => left.path < right.path ? -1 : left.path > right.path ? 1 : 0);

  const history = snapshot.history === undefined ? undefined : normalizeHistorySnapshot(snapshot.history, extensions);
  return { name, files, extensions, installedExtensions, ...(history ? { history } : {}) };
}

export function serializeProjectSnapshot(snapshot) {
  return JSON.stringify(normalizeProjectSnapshot(snapshot)).replace(/[<>&\u2028\u2029]/g, character => ({
    "<": "\\u003c",
    ">": "\\u003e",
    "&": "\\u0026",
    "\u2028": "\\u2028",
    "\u2029": "\\u2029"
  })[character]);
}

export function embedProjectSnapshot(html, snapshot) {
  if (typeof html !== "string") throw new TypeError("HTML content must be a string.");
  const markerOccurrences = html.split(SNAPSHOT_MARKER).length - 1;
  if (markerOccurrences !== 1) throw new Error("The index.html snapshot marker must appear exactly once.");
  const json = serializeProjectSnapshot(snapshot);
  const script = `<script id="${PROJECT_SNAPSHOT_ELEMENT_ID}" type="application/json">${json}</script>`;
  return html.replace(SNAPSHOT_MARKER, script);
}

export function readProjectSnapshot(documentRoot = globalThis.document) {
  const element = documentRoot?.getElementById?.(PROJECT_SNAPSHOT_ELEMENT_ID);
  if (!element) return null;
  let snapshot;
  try {
    snapshot = JSON.parse(element.textContent || "");
  } catch (error) {
    throw new Error("The embedded SpecLens project snapshot is not valid JSON.", { cause: error });
  }
  return normalizeProjectSnapshot(snapshot);
}
