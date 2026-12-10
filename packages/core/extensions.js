const TEXT_ARTIFACT_EXTENSIONS = new Set([
  ".adoc", ".c", ".cfg", ".conf", ".cpp", ".cs", ".css", ".csv", ".go", ".graphql", ".gql",
  ".h", ".hpp", ".html", ".ini", ".java", ".js", ".json", ".jsonl", ".jsx", ".kt", ".log",
  ".md", ".markdown", ".mjs", ".php", ".proto", ".py", ".rb", ".rs", ".rst", ".sh", ".sql",
  ".swift", ".text", ".toml", ".ts", ".tsx", ".txt", ".xml", ".yaml", ".yml"
]);

const BLOCKED_PATH_SEGMENTS = new Set([".git", "node_modules"]);
const SAFE_ID = /^[a-z0-9][a-z0-9-]*$/;

function normalizedRelativePath(value) {
  if (typeof value !== "string" || !value || value.includes("\\") || value.startsWith("/")) return "";
  const segments = value.split("/");
  if (segments.some(segment => !segment || segment === "." || segment === ".." || segment.includes(":") || BLOCKED_PATH_SEGMENTS.has(segment.toLowerCase()) || /[*?\[\]]/.test(segment))) return "";
  return segments.join("/");
}

export function normalizeExtensionDefinitions(definitions = []) {
  if (!Array.isArray(definitions)) throw new TypeError("SpecLens extensions must be a list.");
  const ids = new Set();
  return definitions.map((definition, index) => {
    if (!definition || typeof definition !== "object" || Array.isArray(definition)) {
      throw new TypeError(`SpecLens extension ${index + 1} must be an object.`);
    }
    const id = typeof definition.id === "string" ? definition.id.trim().toLowerCase() : "";
    if (!SAFE_ID.test(id)) throw new TypeError(`SpecLens extension ${index + 1} needs a lowercase id using letters, numbers, and hyphens.`);
    if (ids.has(id)) throw new TypeError(`SpecLens extension id "${id}" is duplicated.`);
    ids.add(id);

    const name = typeof definition.name === "string" && definition.name.trim() ? definition.name.trim() : id;
    const paths = Array.isArray(definition.paths) ? definition.paths : [];
    if (!paths.length) throw new TypeError(`SpecLens extension "${id}" must declare at least one artifact path.`);
    const normalizedPaths = [...new Set(paths.map(normalizedRelativePath))];
    if (normalizedPaths.some(path => !path)) throw new TypeError(`SpecLens extension "${id}" contains an unsafe artifact path.`);

    const adapter = typeof definition.adapter === "string" && definition.adapter.trim()
      ? definition.adapter.trim().toLowerCase()
      : "generic";
    if (!SAFE_ID.test(adapter)) throw new TypeError(`SpecLens extension "${id}" has an invalid adapter id.`);
    return { id, name, paths: normalizedPaths.sort(), adapter };
  }).sort((left, right) => left.id.localeCompare(right.id));
}

function safeExtensionId(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/g, "");
}

function isFeatureArtifactPath(filePath) {
  return /^specs\/[^/]+\/(?:spec|plan|tasks|research|data-model|api-contract|quickstart)\.md$/i.test(filePath)
    || /^specs\/[^/]+\/checklists\/(?:[^/]+\/)*[^/]+\.md$/i.test(filePath)
    || /^specs\/[^/]+\/contracts\/(?:[^/]+\/)*[^/]+\.(?:md|yaml|yml|json|proto)$/i.test(filePath);
}

/** Infer generic extension roots from non-feature folders under specs/. */
export function inferExtensionDefinitions(files = [], definitions = [], additionalRoots = []) {
  const configured = normalizeExtensionDefinitions(definitions);
  const configuredById = new Map(configured.map(definition => [definition.id, { ...definition, paths: [...definition.paths] }]));
  const featureDirectories = new Set();
  const candidates = new Map();

  for (const file of files) {
    if (typeof file?.path !== "string") continue;
    const path = normalizedRelativePath(file.path);
    const match = path.match(/^specs\/([^/]+)\//i);
    if (path && match && (/^\d{3,}-.+/.test(match[1]) || isFeatureArtifactPath(path))) featureDirectories.add(match[1].toLowerCase());
  }

  const addRoot = rootValue => {
    const root = normalizedRelativePath(rootValue);
    const match = root.match(/^specs\/([^/]+)$/i);
    if (!match || featureDirectories.has(match[1].toLowerCase())) return;
    const baseId = match[1].toLowerCase() === "improves" ? "improve" : safeExtensionId(match[1]);
    if (!baseId) return;
    if (configuredById.has(baseId)) {
      const configuredExtension = configuredById.get(baseId);
      if (!configuredExtension.paths.includes(root)) configuredExtension.paths.push(root);
      if (baseId === "improve") configuredExtension.adapter = "improve";
      return;
    }
    let id = baseId;
    let suffix = 2;
    while (candidates.has(id) && !candidates.get(id).paths.includes(root)) id = `${baseId}-${suffix++}`;
    const candidate = candidates.get(id) || {
      id,
      name: id === "improve" ? "Improve" : `${match[1].replace(/[-_]+/g, " ").replace(/\b\w/g, character => character.toUpperCase())}${id === baseId ? "" : ` (${suffix - 1})`}`,
      paths: [],
      adapter: id === "improve" ? "improve" : "generic"
    };
    if (!candidate.paths.includes(root)) candidate.paths.push(root);
    candidates.set(id, candidate);
  };

  for (const root of additionalRoots) addRoot(root);

  for (const file of files) {
    if (typeof file?.path !== "string" || !hasSafeTextExtension(file.path)) continue;
    const path = normalizedRelativePath(file.path);
    const match = path.match(/^specs\/([^/]+)\//i);
    if (!path || !match || featureDirectories.has(match[1].toLowerCase())) continue;
    if (configured.some(definition => definition.paths.some(root => path.toLowerCase().startsWith(`${root.toLowerCase()}/`)))) continue;
    addRoot(`specs/${match[1]}`);
  }

  return normalizeExtensionDefinitions([...configuredById.values(), ...candidates.values()]);
}

export function parseExtensionDefinitions(content) {
  if (content == null || String(content).trim() === "") return [];
  let config;
  try {
    config = JSON.parse(String(content));
  } catch (error) {
    throw new Error(".speclens.json must contain valid JSON.", { cause: error });
  }
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError(".speclens.json must contain a JSON object.");
  }
  if (config.version !== 1) throw new TypeError(".speclens.json must set version to 1.");
  return normalizeExtensionDefinitions(config.extensions || []);
}

export function normalizeInstalledExtensions(values = []) {
  if (!Array.isArray(values)) throw new TypeError("Installed Spec Kit extensions must be a list.");
  const extensions = new Map();
  for (const [index, value] of values.entries()) {
    const id = typeof value === "string" ? value.trim().toLowerCase()
      : value && typeof value.id === "string" ? value.id.trim().toLowerCase() : "";
    if (!SAFE_ID.test(id)) throw new TypeError(`Installed Spec Kit extension ${index + 1} has an invalid id.`);
    const name = value && typeof value === "object" && typeof value.name === "string" && value.name.trim()
      ? value.name.trim()
      : id.replace(/[-_]+/g, " ").replace(/\b\w/g, character => character.toUpperCase());
    extensions.set(id, { id, name });
  }
  return [...extensions.values()].sort((left, right) => left.id.localeCompare(right.id));
}

/** Read the installed ID list from Spec Kit's small `installed:` YAML section. */
export function parseInstalledExtensions(content) {
  if (content == null || String(content).trim() === "") return [];
  const lines = String(content).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
  const ids = [];
  let readingInstalled = false;
  for (const line of lines) {
    if (!readingInstalled) {
      const header = line.match(/^installed\s*:\s*(.*?)\s*$/i);
      if (!header) continue;
      readingInstalled = true;
      const inline = header[1].match(/^\[([\s\S]*)\]$/);
      if (inline) {
        ids.push(...inline[1].split(",").map(item => item.trim().replace(/^(?:['"])(.*)(?:['"])$/, "$1")).filter(Boolean));
        break;
      }
      continue;
    }
    if (/^\S/.test(line) && !/^\s*-\s+/.test(line)) break;
    const item = line.match(/^\s*-\s+([a-z0-9][a-z0-9-]*)(?:\s+#.*)?\s*$/i);
    if (item) ids.push(item[1]);
  }
  return normalizeInstalledExtensions(ids);
}

function hasSafeTextExtension(filePath) {
  const name = filePath.split("/").at(-1);
  const extension = name.includes(".") ? name.slice(name.lastIndexOf(".")).toLowerCase() : "";
  return TEXT_ARTIFACT_EXTENSIONS.has(extension);
}

export function isSupportedExtensionTextPath(filePath) {
  const relativePath = normalizedRelativePath(filePath);
  return Boolean(relativePath && hasSafeTextExtension(relativePath));
}

export function isExtensionArtifactPath(filePath, definitions = []) {
  const relativePath = normalizedRelativePath(filePath);
  if (!relativePath || !isSupportedExtensionTextPath(relativePath)) return false;
  const loweredPath = relativePath.toLowerCase();
  if (/^specs\/improves\/[^/]+\.md$/i.test(relativePath)) return true;
  return definitions.some(definition => definition.paths.some(root => loweredPath.startsWith(`${root.toLowerCase()}/`)));
}

function definitionForPath(filePath, definitions) {
  const loweredPath = filePath.toLowerCase();
  return definitions
    .flatMap(definition => definition.paths.map(root => ({ definition, root })))
    .filter(({ root }) => loweredPath.startsWith(`${root.toLowerCase()}/`))
    .sort((left, right) => right.root.length - left.root.length)[0]?.definition;
}

function firstMarkdownHeading(content) {
  return String(content).match(/^#\s+([^\r\n]+)$/m)?.[1]?.trim() || "";
}

function extensionFor(filePath) {
  return filePath.split("/").at(-1).match(/\.([^.]+)$/)?.[1]?.toLowerCase() || "text";
}

function parseYamlFrontmatter(content) {
  const lines = String(content).replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
  if (lines[0]?.trim() !== "---") return {};
  const closingIndex = lines.findIndex((line, index) => index > 0 && line.trim() === "---");
  if (closingIndex < 0) return {};

  const metadata = {};
  let activeListKey = "";
  for (const line of lines.slice(1, closingIndex)) {
    const listItem = line.match(/^\s+-\s+(.+?)\s*$/);
    if (listItem && activeListKey) {
      metadata[activeListKey].push(stripYamlScalar(listItem[1]));
      continue;
    }
    const entry = line.match(/^([a-z][a-z0-9_-]*):(?:\s*(.*))?$/i);
    if (!entry) {
      activeListKey = "";
      continue;
    }
    const key = entry[1].toLowerCase();
    const value = (entry[2] || "").trim();
    if (!value) {
      metadata[key] = [];
      activeListKey = key;
    } else {
      metadata[key] = value.startsWith("[") && value.endsWith("]")
        ? value.slice(1, -1).split(",").map(item => stripYamlScalar(item)).filter(Boolean)
        : stripYamlScalar(value);
      activeListKey = "";
    }
  }
  return metadata;
}

function stripYamlScalar(value) {
  const text = String(value).trim();
  if ((text.startsWith("\"") && text.endsWith("\"")) || (text.startsWith("'") && text.endsWith("'"))) return text.slice(1, -1);
  return text.replace(/\s+#.*$/, "").trim();
}

function parseImproveArtifact(artifact) {
  const frontmatter = parseYamlFrontmatter(artifact.content);
  const status = typeof frontmatter.status === "string" ? frontmatter.status.toUpperCase() : "";
  const acceptedStatuses = new Set(["TODO", "DONE", "REJECTED"]);
  const depends = Array.isArray(frontmatter.depends)
    ? frontmatter.depends
    : typeof frontmatter.depends === "string" && frontmatter.depends ? [frontmatter.depends] : [];
  return {
    status: acceptedStatuses.has(status) ? status : "",
    priority: typeof frontmatter.priority === "string" ? frontmatter.priority : "",
    plannedAt: typeof frontmatter.planned_at === "string" ? frontmatter.planned_at : "",
    depends,
    category: typeof frontmatter.category === "string" ? frontmatter.category : ""
  };
}

const builtInAdapters = [
  {
    id: "improve",
    label: "Improve",
    matches: artifact => /^specs\/improves\/[^/]+\.md$/i.test(artifact.path),
    parse: parseImproveArtifact
  },
  {
    id: "generic",
    label: "Generic text",
    matches: () => true,
    parse: () => ({ status: "", priority: "", plannedAt: "", depends: [], category: "" })
  }
];

const registeredAdapters = new Map();

export function registerExtensionAdapter(adapter) {
  if (!adapter || typeof adapter !== "object" || !SAFE_ID.test(adapter.id || "")
    || typeof adapter.label !== "string" || !adapter.label.trim() || typeof adapter.matches !== "function" || typeof adapter.parse !== "function") {
    throw new TypeError("An extension adapter needs a lowercase id, label, matches function, and parse function.");
  }
  if (builtInAdapters.some(builtIn => builtIn.id === adapter.id)) {
    throw new TypeError(`The built-in extension adapter "${adapter.id}" cannot be replaced.`);
  }
  if (registeredAdapters.has(adapter.id)) throw new TypeError(`The extension adapter "${adapter.id}" is already registered.`);
  registeredAdapters.set(adapter.id, adapter);
  return () => registeredAdapters.delete(adapter.id);
}

export function parseExtensionArtifacts(files, definitions = [], adapters = []) {
  const normalizedDefinitions = normalizeExtensionDefinitions(definitions);
  const availableAdapters = [...adapters, ...registeredAdapters.values(), ...builtInAdapters];
  const sortedFiles = [...files].filter(file => isExtensionArtifactPath(file.path, normalizedDefinitions))
    .sort((left, right) => left.path.localeCompare(right.path));

  return sortedFiles.map(file => {
    const definition = definitionForPath(file.path, normalizedDefinitions);
    const inferredImprove = /^specs\/improves\/[^/]+\.md$/i.test(file.path);
    const requestedAdapter = definition?.adapter || (inferredImprove ? "improve" : "generic");
    const adapterInput = { path: file.path, content: file.content, format: extensionFor(file.path) };
    const adapter = availableAdapters.find(candidate => candidate.id === requestedAdapter)
      || availableAdapters.find(candidate => candidate.matches(adapterInput))
      || builtInAdapters.at(-1);
    const id = definition?.id || (inferredImprove ? "improve" : "unclassified");
    const name = definition?.name || (inferredImprove ? "Improve" : "Unclassified artifacts");
    const artifact = {
      id: `${id}:${file.path}`,
      extensionId: id,
      extensionName: name,
      adapterId: adapter.id,
      adapterLabel: adapter.label || adapter.id,
      title: firstMarkdownHeading(file.content) || file.path.split("/").at(-1).replace(/\.[^.]+$/, ""),
      path: file.path,
      format: extensionFor(file.path),
      content: file.content,
      source: { path: file.path, line: 1 }
    };
    const parsed = adapter.parse(artifact) || {};
    return {
      ...artifact,
      status: typeof parsed.status === "string" ? parsed.status : "",
      priority: typeof parsed.priority === "string" ? parsed.priority : "",
      plannedAt: typeof parsed.plannedAt === "string" ? parsed.plannedAt : "",
      depends: Array.isArray(parsed.depends) ? parsed.depends.map(String) : [],
      category: typeof parsed.category === "string" ? parsed.category : ""
    };
  });
}
