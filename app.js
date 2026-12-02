import { sampleProject, docLabels } from "./sample-data.js";
import { extractApiOperations, extractDataModelDiagrams, extractTraceabilityLinks, parseSpecKitProject, validateSpecKitProject } from "./packages/core/index.js";
import { readProjectSnapshot } from "./project-data.js";

const app = globalThis.document?.querySelector("#app") || null;
const folderInput = globalThis.document?.querySelector("#folder-input") || null;

export const state = {
  project: createInitialProject(),
  page: "overview",
  featureSlug: "authentication",
  doc: "spec",
  traceabilityFeature: sampleProject.features[0]?.slug || "*",
  traceabilityView: "map",
  architectureFeature: sampleProject.features.find(feature => feature.docs?.["data-model"])?.slug || sampleProject.features[0]?.slug || "*",
  taskFeatureScope: "*",
  taskCompletionFilter: "all",
  historyFeature: "*",
  historyDocument: "*",
  historyRevisionHash: "",
  query: "",
  requirementFilter: "All",
  selectedRequirement: null,
  sourceLine: null,
  sourcePath: "",
  dark: false,
  toast: ""
};

function createInitialProject() {
  const snapshot = readProjectSnapshot();
  return snapshot ? parseProjectSnapshot(snapshot) : createExampleProject();
}

function createExampleProject() {
  const files = [{ path: ".specify/memory/constitution.md", content: sampleProject.constitution }];
  for (const feature of sampleProject.features) {
    for (const [type, content] of Object.entries(feature.docs || {})) {
      files.push({ path: `specs/${feature.slug}/${type}.md`, content });
    }
  }
  const model = parseSpecKitProject({ name: sampleProject.name, files });
  const fixtureFeatures = new Map(sampleProject.features.map(feature => [feature.slug, feature]));
  return {
    ...model,
    source: sampleProject.source,
    features: model.features.map(feature => ({
      ...feature,
      updated: fixtureFeatures.get(feature.slug)?.updated || "In workspace",
      accent: fixtureFeatures.get(feature.slug)?.accent || "sage"
    }))
  };
}

const icons = {
  overview: '<path d="M3 3h7v8H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 15h7v6H3z"/>',
  constitution: '<path d="M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Z"/><path d="m9 12 2 2 4-4"/>',
  features: '<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="7" cy="5" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="10" cy="19" r="2"/>',
  traceability: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="m8.6 10.7 6.8-3.4M8.6 13.3l6.8 3.4"/>',
  requirements: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
  architecture: '<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/><rect x="14" y="3" width="7" height="6" rx="1"/><path d="M6.5 9v4h11V9M17.5 13v2"/>',
  history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M3 10h18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  moon: '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>'
};

function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.file}</svg>`;
}

function escapeHtml(text = "") {
  return String(text).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function inlineMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/\[(.+?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  return html;
}

function slugify(text) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function storySourceButton(story, line, label, featureSlug = "") {
  const source = story.source || {};
  const targetFeature = story.featureSlug || featureSlug;
  if (!line || !source.path || !targetFeature) return "";
  return `<button class="story-source-button" data-story-open="true" data-story-feature="${escapeHtml(targetFeature)}" data-story-path="${escapeHtml(source.path)}" data-story-line="${Number(line)}">${escapeHtml(label)}</button>`;
}

function apiOperationSourceButton(operation, featureSlug = "") {
  const source = operation.source || {};
  const line = Number(source.line);
  const targetFeature = operation.featureSlug || featureSlug;
  if (!line || !source.path || !targetFeature) return "";
  return `<button class="api-source-button" data-api-open="true" data-api-feature="${escapeHtml(targetFeature)}" data-api-path="${escapeHtml(source.path)}" data-api-line="${line}">Open line ${line}</button>`;
}

function renderApiOperationCard(operation, { focusLine = null, featureSlug = "" } = {}) {
  const source = operation.source || {};
  const line = Number(source.line);
  const focused = focusLine === line;
  const title = String(operation.title || "").trim();
  const articleId = slugify(`${operation.method || ""} ${operation.path || ""} ${title}`);
  const cardClass = `api-operation-card${focused ? " source-line-focus" : ""}`;
  const cardFocus = focused ? ' tabindex="-1" aria-current="location"' : "";
  const body = operation.body
    ? renderMarkdown(operation.body, { focusLine, lineOffset: line, featureSlug })
    : `<p class="api-operation-empty">No additional operation details are written in the source.</p>`;
  return `<article id="${articleId}" class="${cardClass}" data-source-line="${line}"${cardFocus}><div class="api-operation-top"><span class="api-operation-label">API OPERATION</span><span class="api-method">${escapeHtml(operation.method || "")}</span><code class="api-path">${escapeHtml(operation.path || "")}</code>${apiOperationSourceButton(operation, featureSlug)}</div>${title ? `<h3>${escapeHtml(title)}</h3>` : ""}<div class="api-operation-body">${body}</div></article>`;
}

function renderUserStoryCard(story, { focusLine = null, featureSlug = "" } = {}) {
  const source = story.source || {};
  const line = Number(source.line);
  const heading = String(story.sourceHeading || "").replace(/^\s*#{1,6}\s+/, "").replace(/\s+#+\s*$/, "");
  const articleId = slugify(heading || story.title || story.id || "user-story");
  const focused = focusLine === line;
  const cardClass = `user-story-card${focused ? " source-line-focus" : ""}`;
  const cardFocus = focused ? ' tabindex="-1" aria-current="location"' : "";
  const priority = story.priority ? `<span class="story-priority">${escapeHtml(story.priority)} · ${story.priority === "P1" ? "High priority" : story.priority === "P2" ? "Medium priority" : "Priority"}</span>` : "";
  const narrative = story.narrative
    ? renderMarkdown(story.narrative, { focusLine, lineOffset: Math.max(0, Number(story.narrativeStartLine || line + 1) - 1) })
    : `<p class="story-empty-narrative">No narrative text is written for this story.</p>`;
  const scenarios = story.acceptanceScenarios || [];
  const notes = story.acceptanceNotes || [];
  const scenarioContent = scenarios.length
    ? scenarios.map(scenario => {
      const stepMarkup = ["given", "when", "then"].map(kind => {
        const step = scenario[kind];
        if (!step) return "";
        const stepLine = Number(step.source?.line);
        const stepFocused = focusLine === stepLine;
        return `<div class="scenario-step${stepFocused ? " source-line-focus" : ""}" data-source-line="${stepLine}"><span class="scenario-step-label">${kind.toUpperCase()}</span><span class="scenario-step-text">${inlineMarkdown(step.text || "")}</span>${storySourceButton(story, stepLine, `Open line ${stepLine}`, featureSlug)}</div>`;
      }).join("");
      return `<article class="acceptance-scenario"><div class="scenario-heading"><span>SCENARIO ${String(scenario.index).padStart(2, "0")}</span>${storySourceButton(story, scenario.source?.line, `Open line ${scenario.source?.line}`, featureSlug)}</div><div class="scenario-steps">${stepMarkup}</div></article>`;
    }).join("")
    : `<p class="story-no-scenarios">${story.acceptanceStartLine ? "No complete Given/When/Then scenario was detected in the source." : "No acceptance section is present in the source."}</p>`;
  const noteContent = notes.map(note => {
    const noteLine = Number(note.source?.line);
    const noteFocused = focusLine === noteLine;
    return `<div class="story-acceptance-note${noteFocused ? " source-line-focus" : ""}" data-source-line="${noteLine}"><span>${inlineMarkdown(note.text || "")}</span>${storySourceButton(story, noteLine, `Open line ${noteLine}`, featureSlug)}</div>`;
  }).join("");
  const requirements = (story.relatedRequirements || []).map(requirement => {
    const reqSource = requirement.source || {};
    if (!reqSource.path || !reqSource.line) return "";
    const requirementStory = { ...story, source: reqSource };
    return storySourceButton(requirementStory, reqSource.line, requirement.id, featureSlug);
  }).join("");
  const requirementSection = requirements
    ? `<section class="story-related-requirements"><div class="story-section-heading">RELATED REQUIREMENTS</div><div class="story-requirement-list">${requirements}</div></section>`
    : "";
  const acceptanceTitle = story.acceptanceTitle || "Acceptance Scenarios";
  const acceptanceLine = Number(story.acceptanceStartLine);
  const acceptanceFocused = focusLine === acceptanceLine;
  const acceptanceSection = `<section class="story-acceptance"><div class="story-section-heading${acceptanceFocused ? " source-line-focus" : ""}"${acceptanceLine ? ` data-source-line="${acceptanceLine}"` : ""}><span>${escapeHtml(acceptanceTitle)}</span>${storySourceButton(story, acceptanceLine, `Open line ${acceptanceLine}`, featureSlug)}</div>${scenarioContent}${noteContent ? `<div class="story-acceptance-notes"><span class="story-notes-label">Unstructured source text</span>${noteContent}</div>` : ""}</section>`;
  const otherContent = story.otherContent
    ? `<section class="story-other-content">${renderMarkdown(story.otherContent, { focusLine, lineOffset: Math.max(0, Number(story.otherContentStartLine || line + 1) - 1) })}</section>`
    : "";

  return `<article class="${cardClass}" data-source-line="${line}"${cardFocus}><div class="story-card-top"><span class="story-card-kind">USER STORY · ${escapeHtml(story.id || "")}</span><span class="story-generated-label">Generated ID</span>${priority}${storySourceButton(story, line, `Open line ${line}`, featureSlug)}</div><h3 id="${articleId}">${escapeHtml(story.title || "Untitled story")}</h3><div class="story-narrative">${narrative}</div>${acceptanceSection}${requirementSection}${otherContent}</article>`;
}

export function renderMarkdown(markdown = "", { focusLine = null, lineOffset = 0, stories = [], apiOperations = [], featureSlug = "" } = {}) {
  const lines = markdown.replace(/\r/g, "").split("\n");
  const out = [];
  const storiesByLine = new Map((stories || []).map(story => [Number(story.source?.line), story]));
  const apiOperationsByLine = new Map((apiOperations || []).map(operation => [Number(operation.source?.line), operation]));
  let paragraph = [];
  let listType = "";
  let code = null;
  const sourceAttributes = (lineIndex, baseClass = "") => {
    const sourceLine = lineOffset + lineIndex + 1;
    const focused = focusLine === sourceLine;
    const classes = [baseClass, focused ? "source-line-focus" : ""].filter(Boolean);
    return `data-source-line="${sourceLine}"${classes.length ? ` class="${classes.join(" ")}"` : ""}${focused ? ' tabindex="-1" aria-current="location"' : ""}`;
  };
  const flushParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${paragraph.map(({ text, index }) => `<span ${sourceAttributes(index)}>${inlineMarkdown(text)}</span>`).join(" ")}</p>`);
    }
    paragraph = [];
  };
  const closeList = () => {
    if (listType) out.push(`</${listType}>`);
    listType = "";
  };
  const renderCode = () => {
    const content = code.lines.map(({ text, index }) => `<span ${sourceAttributes(index)}>${escapeHtml(text)}</span>`).join("\n");
    out.push(`<pre ${sourceAttributes(code.openingIndex)}><code>${content}</code></pre>`);
  };

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    const story = !code ? storiesByLine.get(lineOffset + lineIndex + 1) : null;
    if (story) {
      flushParagraph(); closeList();
      out.push(renderUserStoryCard(story, { focusLine, featureSlug }));
      lineIndex = Math.min(lines.length - 1, Number(story.endLine || lineOffset + lineIndex + 1) - lineOffset - 1);
      continue;
    }
    const apiOperation = !code ? apiOperationsByLine.get(lineOffset + lineIndex + 1) : null;
    if (apiOperation) {
      flushParagraph(); closeList();
      out.push(renderApiOperationCard(apiOperation, { focusLine, featureSlug }));
      lineIndex = Math.min(lines.length - 1, Number(apiOperation.endLine || lineOffset + lineIndex + 1) - lineOffset - 1);
      continue;
    }
    if (code) {
      const closing = line.match(/^ {0,3}(`+|~+)\s*$/);
      if (closing && closing[1][0] === code.character && closing[1].length >= code.length) {
        renderCode();
        code = null;
      } else {
        code.lines.push({ text: line, index: lineIndex });
      }
      continue;
    }

    const fence = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence && !(fence[1][0] === "`" && fence[2].includes("`"))) {
      flushParagraph(); closeList();
      code = { character: fence[1][0], length: fence[1].length, lang: fence[2].trim(), lines: [], openingIndex: lineIndex };
      continue;
    }
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      flushParagraph(); closeList();
      const level = Math.min(heading[1].length + 1, 5);
      const title = heading[2].replace(/\s+#+$/, "");
      const id = slugify(title);
      out.push(`<h${level} id="${id}" ${sourceAttributes(lineIndex)}>${inlineMarkdown(title)}</h${level}>`);
      continue;
    }
    const item = line.match(/^\s*[-*+]\s+(?:\[([ xX])\]\s+)?(.*)$/);
    if (item) {
      flushParagraph();
      if (listType !== "ul") { closeList(); out.push("<ul>"); listType = "ul"; }
      const checked = item[1] ? item[1].toLowerCase() === "x" : null;
      const classes = checked === null ? "" : `task-item${checked ? " done" : ""}`;
      out.push(`<li ${sourceAttributes(lineIndex, classes)}><span>${checked === null ? "" : `<span class="task-check">${checked ? icon("check", 12) : ""}</span>`}</span><span>${inlineMarkdown(item[2])}</span></li>`);
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      flushParagraph();
      if (listType !== "ol") { closeList(); out.push("<ol>"); listType = "ol"; }
      out.push(`<li ${sourceAttributes(lineIndex)}>${inlineMarkdown(line.replace(/^\s*\d+[.)]\s+/, ""))}</li>`);
      continue;
    }
    if (/^\s*>/.test(line)) {
      flushParagraph(); closeList();
      out.push(`<blockquote ${sourceAttributes(lineIndex)}>${inlineMarkdown(line.replace(/^\s*>\s?/, ""))}</blockquote>`);
      continue;
    }
    if (/^\s*---+\s*$/.test(line)) { flushParagraph(); closeList(); out.push(`<hr ${sourceAttributes(lineIndex)}>`); continue; }
    if (!line.trim()) { flushParagraph(); closeList(); continue; }
    if (/^\s*\|/.test(line)) {
      flushParagraph(); closeList();
      const cells = line.split("|").slice(1, -1).map(cell => cell.trim());
      if (cells.every(cell => /^:?-{2,}:?$/.test(cell))) continue;
      const nextLine = lines[lineIndex + 1];
      const isHeader = nextLine && /^\s*\|/.test(nextLine) && nextLine.split("|").slice(1, -1).every(cell => /^:?-{2,}:?$/.test(cell.trim()));
      out.push(`<div ${sourceAttributes(lineIndex, `table-row${isHeader ? " table-head" : ""}`)}>${cells.map(cell => `<span>${inlineMarkdown(cell)}</span>`).join("")}</div>`);
      continue;
    }
    paragraph.push({ text: line.trim(), index: lineIndex });
  }
  flushParagraph(); closeList();
  if (code) renderCode();
  return out.join("");
}

export function getRequirements(project = state.project) {
  return project.requirements || [];
}

export function getValidationIssues(project = state.project) {
  return validateSpecKitProject(project);
}

export function getTraceabilityLinks(project = state.project) {
  return extractTraceabilityLinks(project);
}

export function getStoryRelatedRequirements(story, project = state.project) {
  return getTraceabilityLinks(project)
    .filter(link => link.featureSlug === story.featureSlug
      && link.from.type === "userStory"
      && link.to.type === "requirement"
      && link.from.source.path === story.source.path
      && link.from.source.line === story.source.line)
    .reduce((requirements, link) => {
      if (!requirements.some(requirement => requirement.source.path === link.to.source.path && requirement.source.line === link.to.source.line)) requirements.push(link.to);
      return requirements;
    }, []);
}

const TRACEABILITY_COLUMNS = [
  { type: "userStory", label: "User stories", x: 28 },
  { type: "task", label: "Tasks", x: 460 },
  { type: "requirement", label: "Requirements", x: 892 }
];
const GRAPH_NODE_WIDTH = 340;
const GRAPH_NODE_HEIGHT = 96;
const GRAPH_ROW_GAP = 126;

function graphNodeKey(node) {
  return [node.type, node.featureSlug, node.source.path, node.source.line].join("|");
}

export function getTraceabilityGraph(project = state.project, featureSlug = "*") {
  const features = (project.features || []).filter(feature => featureSlug === "*" || feature.slug === featureSlug);
  const selectedSlugs = new Set(features.map(feature => feature.slug));
  const links = getTraceabilityLinks(project).filter(link => selectedSlugs.has(link.featureSlug));
  const nodesByKey = new Map();
  const linkedRequirements = new Set();
  const addNode = (endpoint, isLinkedEndpoint = false) => {
    const key = graphNodeKey(endpoint);
    if (!nodesByKey.has(key)) nodesByKey.set(key, { ...endpoint, key });
    if (isLinkedEndpoint && endpoint.type === "requirement") linkedRequirements.add(key);
    return key;
  };

  const edgeEndpoints = links.map(link => ({ link, fromKey: addNode(link.from, true), toKey: addNode(link.to, true) }));
  for (const feature of features) {
    for (const requirement of feature.requirements || []) {
      addNode({
        type: "requirement",
        id: requirement.id,
        idOrigin: "authored",
        label: requirement.description,
        feature: requirement.feature,
        featureSlug: requirement.featureSlug,
        source: requirement.source
      });
    }
  }

  const featureOrder = new Map(features.map((feature, index) => [feature.slug, index]));
  const nodes = [];
  let maxRows = 0;
  for (const column of TRACEABILITY_COLUMNS) {
    const columnNodes = [...nodesByKey.values()]
      .filter(node => node.type === column.type)
      .sort((left, right) => (featureOrder.get(left.featureSlug) ?? 0) - (featureOrder.get(right.featureSlug) ?? 0)
        || left.source.line - right.source.line
        || left.source.path.localeCompare(right.source.path)
        || String(left.id || left.label).localeCompare(String(right.id || right.label)));
    maxRows = Math.max(maxRows, columnNodes.length);
    columnNodes.forEach((node, index) => nodes.push({
      ...node,
      x: column.x,
      y: 82 + index * GRAPH_ROW_GAP,
      unlinked: node.type === "requirement" && !linkedRequirements.has(node.key)
    }));
  }

  const positionedNodes = new Map(nodes.map(node => [node.key, node]));
  const edges = edgeEndpoints.map(({ link, fromKey, toKey }) => {
    const from = positionedNodes.get(fromKey);
    const to = positionedNodes.get(toKey);
    const startX = from.x + GRAPH_NODE_WIDTH;
    const startY = from.y + GRAPH_NODE_HEIGHT / 2;
    const endX = to.x;
    const endY = to.y + GRAPH_NODE_HEIGHT / 2;
    const curve = Math.max(48, (endX - startX) * 0.46);
    return {
      key: link.id,
      link,
      from,
      to,
      featureSlug: link.featureSlug,
      identifier: link.identifier,
      source: link.source,
      path: `M ${startX} ${startY} C ${startX + curve} ${startY}, ${endX - curve} ${endY}, ${endX} ${endY}`
    };
  });

  const width = 1260;
  const height = Math.max(300, 82 + maxRows * GRAPH_ROW_GAP + 24);
  return { featureSlug, width, height, columns: TRACEABILITY_COLUMNS, nodes, edges };
}

export function openSourceLocation(featureSlug, path, line) {
  const feature = state.project.features.find(candidate => candidate.slug === featureSlug);
  const document = feature?.documents?.find(candidate => candidate.path === path);
  const sourceLine = Number(line);
  if (!document || !Number.isInteger(sourceLine) || sourceLine < 1) return false;

  state.featureSlug = feature.slug;
  state.doc = document.type;
  state.page = "reader";
  state.sourceLine = sourceLine;
  state.sourcePath = document.path;
  state.query = "";
  state.selectedRequirement = null;
  return true;
}

export function openValidationLocation(featureSlug, path, line) {
  return openSourceLocation(featureSlug, path, line);
}

export function getStories(project = state.project) {
  return project.userStories || [];
}

export function getTaskStats(project = state.project) {
  const tasks = project.tasks || [];
  const total = tasks.length;
  const done = tasks.filter(task => task.completed).length;
  return { total, done, percent: total ? Math.round(done / total * 100) : 0 };
}

function resolveTaskScope(project, requestedScope) {
  const features = project?.features || [];
  const scope = requestedScope ?? state.taskFeatureScope;
  return scope === "*" || features.some(feature => feature.slug === scope) ? scope : "*";
}

function taskStoryGroup(task) {
  const explicitStory = task.storyId?.match(/US[-_ ]?(\d+)/i);
  const storyNumber = explicitStory?.[1] || (task.phaseStoryNumber != null ? String(task.phaseStoryNumber) : "");
  if (!storyNumber) return { key: "unlabeled", label: "Tasks without a story label" };
  const phaseTitle = task.phaseStoryNumber != null && Number(storyNumber) === Number(task.phaseStoryNumber)
    ? task.phaseStoryTitle
    : "";
  return {
    key: `story-${storyNumber}`,
    label: `User Story ${Number(storyNumber)}${phaseTitle ? ` · ${phaseTitle}` : ""}`
  };
}

function taskRowMarkup(task, feature) {
  const source = task.source || {};
  const line = Number(source.line);
  const description = String(task.description || "Untitled task");
  const metadata = [
    task.taskId ? `<span class="task-metadata task-id">${escapeHtml(task.taskId)}</span>` : "",
    task.parallelizable ? `<span class="task-metadata">Parallel</span>` : "",
    task.storyId ? `<span class="task-metadata">${escapeHtml(task.storyId.toUpperCase())}</span>` : "",
    task.phasePriority ? `<span class="task-metadata task-priority">${escapeHtml(task.phasePriority)}</span>` : "",
    task.sectionTitle ? `<span class="task-section-label">${escapeHtml(task.sectionTitle)}</span>` : ""
  ].filter(Boolean).join("");
  const statusLabel = task.completed ? "Completed in tasks.md" : "Open in tasks.md";
  const sourceAction = source.path && Number.isInteger(line) && line > 0
    ? `<button type="button" class="task-source-button" data-task-open="true" data-task-feature="${escapeHtml(feature.slug)}" data-task-path="${escapeHtml(source.path)}" data-task-line="${line}" aria-label="Open source for ${escapeHtml(description)} in ${escapeHtml(feature.name)}, line ${line}">Open line ${line} ${icon("arrow", 13)}</button>`
    : "";
  return `<article class="task-row ${task.completed ? "completed" : "open"}"><span class="task-status-mark ${task.completed ? "complete" : "pending"}" role="img" aria-label="${statusLabel}">${task.completed ? icon("check", 14) : icon("clock", 13)}</span><div class="task-row-content"><p>${escapeHtml(description)}</p>${metadata ? `<div class="task-row-metadata">${metadata}</div>` : ""}</div>${sourceAction}</article>`;
}

function taskPhaseGroupsMarkup(tasks, feature) {
  const phaseGroups = new Map();
  for (const task of tasks) {
    const hasPhase = task.phaseNumber != null || task.phaseTitle;
    const key = hasPhase ? `phase-${task.phaseNumber ?? task.phaseTitle}` : "no-phase";
    if (!phaseGroups.has(key)) {
      phaseGroups.set(key, {
        title: hasPhase ? (task.phaseTitle || `Phase ${task.phaseNumber}`) : "No phase heading",
        tasks: []
      });
    }
    phaseGroups.get(key).tasks.push(task);
  }

  return [...phaseGroups.values()].map(phase => {
    const storyGroups = new Map();
    for (const task of phase.tasks) {
      const story = taskStoryGroup(task);
      if (!storyGroups.has(story.key)) storyGroups.set(story.key, { ...story, tasks: [] });
      storyGroups.get(story.key).tasks.push(task);
    }
    const stories = [...storyGroups.values()].map(story => `<section class="task-story-group"><h4>${escapeHtml(story.label)}</h4><div class="task-list">${story.tasks.map(task => taskRowMarkup(task, feature)).join("")}</div></section>`).join("");
    return `<section class="task-phase-group"><header class="task-phase-heading"><div><span>PHASE</span><h3>${escapeHtml(phase.title)}</h3></div><small>${phase.tasks.length} ${phase.tasks.length === 1 ? "task" : "tasks"}</small></header>${stories}</section>`;
  }).join("");
}

export function renderTasksPage(project = state.project, options = {}) {
  const features = project?.features || [];
  const allTasks = project?.tasks || [];
  const scope = resolveTaskScope(project, options.featureScope);
  const requestedCompletion = options.completion ?? state.taskCompletionFilter;
  const completion = ["all", "open", "complete"].includes(requestedCompletion) ? requestedCompletion : "all";
  const visibleTasks = allTasks.filter(task =>
    (scope === "*" || task.featureSlug === scope) &&
    (completion === "all" || (completion === "complete" ? task.completed : !task.completed))
  );
  const done = visibleTasks.filter(task => task.completed).length;
  const featureOptions = [`<option value="*" ${scope === "*" ? "selected" : ""}>All features</option>`, ...features.map(feature => `<option value="${escapeHtml(feature.slug)}" ${scope === feature.slug ? "selected" : ""}>${escapeHtml(feature.name)}</option>`)].join("");
  const statusOptions = [["all", "All tasks"], ["open", "Open"], ["complete", "Completed"]].map(([value, label]) => `<button type="button" class="task-status-filter ${completion === value ? "selected" : ""}" data-task-status="${value}" aria-pressed="${completion === value}">${label}</button>`).join("");
  const scopeTasks = allTasks.filter(task => scope === "*" || task.featureSlug === scope);
  const scopeLabel = scope === "*" ? "across all features" : `in ${features.find(feature => feature.slug === scope)?.name || "the selected feature"}`;
  let content;
  if (!allTasks.length) {
    content = `<div class="task-empty-state"><span class="task-empty-icon">${icon("check", 20)}</span><h2>No tasks have been written yet</h2><p>When a feature includes checklist items in <code>tasks.md</code>, they will appear here with their phase, status, and source line.</p></div>`;
  } else if (!visibleTasks.length) {
    content = `<div class="task-empty-state compact"><h2>No tasks match these filters</h2><p>Try another feature or completion state.</p></div>`;
  } else {
    const featureGroups = features.map(feature => {
      const tasks = visibleTasks.filter(task => task.featureSlug === feature.slug);
      if (!tasks.length) return "";
      return `<section class="task-feature-group"><header class="task-feature-heading"><div><span class="task-feature-kicker">${escapeHtml(feature.id || "FEATURE")}</span><h2>${escapeHtml(feature.name)}</h2></div><small>${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}</small></header>${taskPhaseGroupsMarkup(tasks, feature)}</section>`;
    }).join("");
    content = featureGroups;
  }

  return `<main class="page-content task-explorer-page"><div class="page-intro simple-intro"><div><div class="eyebrow">VISUAL INTELLIGENCE</div><h1>Tasks</h1><p>Explore the work already described in your Spec Kit task files.</p></div><span class="subtle-tag">READ ONLY · SOURCE-BACKED</span></div><div class="task-explorer-note">${icon("spark", 16)}<span>Task text, groups, and completion state come from each feature’s <code>tasks.md</code>. SpecLens does not modify tasks or infer story links.</span></div><section class="task-explorer-controls" aria-label="Task filters"><label class="task-feature-control"><span>Feature</span><select data-task-feature aria-label="Filter tasks by feature">${featureOptions}</select></label><div class="task-status-switch" role="group" aria-label="Filter tasks by completion status">${statusOptions}</div></section><section class="task-explorer-summary" aria-live="polite"><div><strong>${visibleTasks.length} visible</strong><span>of ${scopeTasks.length} ${scopeTasks.length === 1 ? "task" : "tasks"} ${scopeLabel}</span></div><span>${done} complete · ${visibleTasks.length - done} open</span></section><div class="task-groups">${content}</div><p class="task-explorer-footnote">${allTasks.length ? "Each row preserves the source wording and checkbox state." : "Add checklist tasks to a feature tasks.md file to populate this view."}</p></main>`;
}

function currentFeature() {
  return state.project.features.find(feature => feature.slug === state.featureSlug) || state.project.features[0];
}

function pageTitle() {
  const labels = { overview: "Overview", constitution: "Constitution", features: "Features", tasks: "Tasks", traceability: "Traceability", requirements: "Requirements", architecture: "Architecture", history: "History", reader: currentFeature()?.name || "Feature" };
  return labels[state.page] || "Overview";
}

function sidebar() {
  const links = [
    ["overview", "Overview", "overview"], ["constitution", "Constitution", "constitution"], ["features", "Features", "features"],
    ["tasks", "Tasks", "check"], ["requirements", "Requirements", "requirements"], ["traceability", "Traceability", "traceability"], ["architecture", "Architecture", "architecture"], ["history", "History", "history"]
  ];
  return `<aside class="sidebar">
    <div class="brand"><div class="brand-mark"><span></span><i></i></div><span>Spec<span class="brand-light">Lens</span></span><span class="version">PREVIEW</span></div>
    <button class="project-switch" data-action="open-folder"><span class="project-avatar">${escapeHtml(state.project.name.slice(0, 1).toUpperCase())}</span><span class="project-switch-copy"><strong>${escapeHtml(state.project.name)}</strong><small>${escapeHtml(state.project.source || "Local project")}</small></span><span class="switch-chevron">⌄</span></button>
    <div class="nav-caption">WORKSPACE</div>
    <nav>${links.map(([page, label, glyph]) => `<button class="nav-link ${state.page === page || (state.page === "reader" && page === "features") ? "active" : ""}" data-page="${page}" aria-label="${escapeHtml(label)}">${icon(glyph, 17)}<span>${label}</span>${page === "requirements" ? `<span class="nav-count">${getRequirements().length}</span>` : ""}</button>`).join("")}</nav>
    <div class="sidebar-bottom"><div class="local-badge"><span class="pulse"></span><span><strong>Local workspace</strong><small>Your specs stay on this device</small></span></div><button class="sidebar-help" data-action="about">${icon("spark", 16)} What is SpecLens?</button><div class="profile"><div class="profile-avatar">S</div><span><strong>SpecLens Preview</strong><small>Read only</small></span><span class="profile-dots">···</span></div></div>
  </aside>`;
}

function header() {
  return `<header class="topbar"><div class="breadcrumbs"><span>${escapeHtml(state.project.name)}</span>${icon("chevron", 14)}<strong>${escapeHtml(pageTitle())}</strong></div><div class="top-actions"><div class="search-wrap">${icon("search", 16)}<input id="global-search" type="search" placeholder="Search specs..." autocomplete="off" value="${escapeHtml(state.query)}"><kbd>⌘ K</kbd><div id="search-results" class="search-results hidden"></div></div><button class="icon-button" data-action="theme" aria-label="Toggle theme">${icon(state.dark ? "sun" : "moon", 17)}</button><button class="open-project" data-action="open-folder">${icon("folder", 16)}<span>Open project</span></button></div></header>`;
}

function metricCard(label, value, detail, glyph, tone) {
  return `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon ${tone}">${icon(glyph, 17)}</span></div><div class="metric-value">${value}</div><div class="metric-detail">${detail}</div></article>`;
}

function featureCard(feature, compact = false) {
  const docs = Object.keys(feature.docs || {}).length;
  return `<button class="feature-card ${compact ? "compact" : ""}" data-feature="${escapeHtml(feature.slug)}"><span class="feature-card-top"><span class="feature-id">${escapeHtml(feature.id || "SPEC")}</span><span class="progress-number">${feature.progress || 0}%</span></span><strong>${escapeHtml(feature.name)}</strong><span class="feature-description">${escapeHtml(feature.description || "Specification in progress.")}</span><span class="progress-track"><i style="width:${Math.max(0, Math.min(100, feature.progress || 0))}%"></i></span><span class="feature-card-foot"><span>${docs} ${docs === 1 ? "document" : "documents"}</span><span>${icon("arrow", 14)}</span></span></button>`;
}

export function renderDocumentMap(project = state.project) {
  const features = project?.features || [];
  const documentTypes = Object.entries(docLabels);
  if (!features.length) {
    return `<section class="section-block document-map"><div class="section-heading"><div><h2>Specification documents</h2><p>Supported artifacts detected across the project.</p></div></div><div class="document-map-empty"><span>${icon("file", 19)}</span><strong>No recognized feature documents</strong><p>Open a Spec Kit project to see its specification files here.</p></div></section>`;
  }

  const featureCards = features.map(feature => {
    const available = new Set([
      ...Object.keys(feature.docs || {}),
      ...(feature.documents || []).map(document => document.type)
    ]);
    const presentCount = documentTypes.filter(([type]) => available.has(type)).length;
    const artifacts = documentTypes.map(([type, label]) => {
      if (available.has(type)) {
        return `<button type="button" class="doc-map-artifact present" data-feature="${escapeHtml(feature.slug)}" data-doc="${escapeHtml(type)}" aria-label="Open ${escapeHtml(label)} for ${escapeHtml(feature.name)}"><span class="doc-map-state-icon" aria-hidden="true">✓</span><span class="doc-map-artifact-copy"><strong>${escapeHtml(label)}</strong><small>Available</small></span></button>`;
      }
      return `<span class="doc-map-artifact absent" aria-label="${escapeHtml(label)} not present for ${escapeHtml(feature.name)}"><span class="doc-map-state-icon" aria-hidden="true">—</span><span class="doc-map-artifact-copy"><strong>${escapeHtml(label)}</strong><small>Not present</small></span></span>`;
    }).join("");
    return `<article class="document-map-feature"><header class="document-map-feature-heading"><span class="feature-id">${escapeHtml(feature.id || "FEATURE")}</span><strong>${escapeHtml(feature.name)}</strong><small>${presentCount} ${presentCount === 1 ? "document" : "documents"} detected</small></header><div class="document-map-artifacts">${artifacts}</div></article>`;
  }).join("");

  return `<section class="section-block document-map"><div class="section-heading"><div><h2>Specification documents</h2><p>Find the source documents written for each feature.</p></div><span class="subtle-tag">SUPPORTED ARTIFACTS</span></div><div class="document-map-note">${icon("spark", 15)}<span>The map lists document types SpecLens recognizes. Companion documents are optional; “Not present” is not an error.</span></div><div class="document-map-grid">${featureCards}</div></section>`;
}

function overviewPage() {
  const reqs = getRequirements(), stories = getStories(), task = getTaskStats();
  const recent = state.project.features.slice(0, 3);
  return `<main class="page-content overview-page"><div class="page-intro"><div><div class="eyebrow"><span class="eyebrow-dot"></span> PROJECT OVERVIEW</div><h1>Understand what<br>you’re building.</h1><p>A clear view of your product, shaped by the specs your team already writes.</p></div><button class="quiet-button" data-action="open-folder">${icon("folder", 16)} Load a project</button></div>
    <section class="metrics-grid">${metricCard("FEATURES", state.project.features.length, "Across your project", "features", "mint")}${metricCard("REQUIREMENTS", reqs.length, "Extracted from specifications", "requirements", "blue")}${metricCard("USER STORIES", stories.length, "Across all features", "file", "amber")}${metricCard("TASKS COMPLETE", `${task.percent}%`, `${task.done} of ${task.total} tasks checked`, "check", "violet")}</section>
    <section class="section-block"><div class="section-heading"><div><h2>Features</h2><p>Explore the capabilities taking shape.</p></div><button class="text-button" data-page="features">View all ${icon("arrow", 15)}</button></div><div class="feature-grid">${state.project.features.map(feature => featureCard(feature)).join("")}</div></section>${renderDocumentMap(state.project)}
    <section class="overview-lower"><div class="section-block recent-block"><div class="section-heading"><div><h2>Recently touched</h2><p>Latest feature activity from the workspace.</p></div><span class="subtle-tag">LOCAL FILES</span></div><div class="recent-list">${recent.map((feature, i) => `<button class="recent-row" data-feature="${escapeHtml(feature.slug)}"><span class="recent-file-icon">${icon("file", 16)}</span><span class="recent-copy"><strong>${escapeHtml(feature.name)}</strong><small>${escapeHtml(Object.keys(feature.docs || {}).map(key => docLabels[key] || key).join(" · "))}</small></span><span class="recent-time">${escapeHtml(feature.updated || (i === 0 ? "Recently updated" : "In workspace"))}</span>${icon("chevron", 15)}</button>`).join("")}</div></div>
      <aside class="constitution-note"><div class="note-icon">${icon("constitution", 18)}</div><span class="eyebrow">PROJECT PRINCIPLES</span><h3>Built with intention.</h3><p>${escapeHtml(((state.project.constitution?.content || "").match(/^##\s+(.+)$/m) || [null, "Your project principles"])[1])} and the rest of your constitution are ready to explore.</p><button class="text-button" data-page="constitution">Read the constitution ${icon("arrow", 14)}</button></aside></section>
    <div class="page-footnote">${icon("spark", 13)} Specs are the source of truth. SpecLens is the window.</div></main>`;
}

function featuresPage() {
  return `<main class="page-content"><div class="page-intro simple-intro"><div><div class="eyebrow">SPECIFICATION MAP</div><h1>Features</h1><p>Each feature is a small window into the product’s intent and implementation.</p></div><button class="quiet-button" data-action="open-folder">${icon("folder", 16)} Load a project</button></div><div class="feature-grid feature-grid-large">${state.project.features.map(feature => featureCard(feature)).join("")}</div></main>`;
}

function featurePage() {
  const feature = currentFeature();
  if (!feature) return featuresPage();
  const docs = Object.keys(feature.docs || {});
  const doc = feature.docs?.[state.doc] || "";
  const toc = [...doc.matchAll(/^#{1,4}\s+(.+)$/gm)].map(match => match[1].trim());
  const storyMatches = feature.userStories || [];
  const visualStories = storyMatches.map(story => ({
    ...story,
    relatedRequirements: getStoryRelatedRequirements(story)
  }));
  const apiOperations = state.doc === "api-contract"
    ? extractApiOperations(state.project).filter(operation => operation.featureSlug === feature.slug)
    : [];
  const reqMatches = feature.requirements || [];
  return `<main class="page-content feature-page"><div class="feature-hero"><div class="feature-crumb"><button data-page="features">Features</button>${icon("chevron", 14)}<span>${escapeHtml(feature.id || "SPEC-${feature.slug}")}</span></div><div class="feature-title-row"><div><div class="feature-title-meta"><span class="feature-id">${escapeHtml(feature.id || "SPEC")}</span><span class="status-pill ${feature.progress === 100 ? "complete" : "in-progress"}"><i></i>${feature.progress === 100 ? "Complete" : "In progress"}</span></div><h1>${escapeHtml(feature.name)}</h1><p>${escapeHtml(feature.description || "")}</p></div><button class="quiet-button" data-action="open-folder">${icon("folder", 15)} Open source folder</button></div><div class="feature-summary"><span>${icon("file", 15)} ${docs.length} documents</span><span>${icon("requirements", 15)} ${reqMatches.length} requirements</span><span>${icon("spark", 15)} ${storyMatches.length} user stories</span><span class="feature-progress-label">Progress <b>${feature.progress || 0}%</b></span></div><div class="progress-track hero-track"><i style="width:${feature.progress || 0}%"></i></div></div>
    <div class="reader-layout"><section class="reader-main"><div class="doc-tabs">${docs.map(key => `<button class="doc-tab ${key === state.doc ? "selected" : ""}" data-doc="${escapeHtml(key)}">${icon("file", 15)}${escapeHtml(docLabels[key] || key)}</button>`).join("")}</div>${state.sourceLine ? `<div class="source-line-notice" role="status">${icon("spark", 15)} Opened source location · line <strong>${state.sourceLine}</strong> · <code>${escapeHtml(state.sourcePath)}</code></div>` : ""}<article class="markdown-reader">${doc ? renderMarkdown(doc, { focusLine: state.sourceLine, stories: state.doc === "spec" ? visualStories : [], apiOperations, featureSlug: feature.slug }) : `<div class="empty-state">This feature has no ${escapeHtml(docLabels[state.doc] || state.doc)} document yet.</div>`}</article><div class="source-footer">${icon("file", 14)} Source: <code>${escapeHtml(state.sourcePath || `specs/${feature.slug}/${state.doc}.md`)}</code><span> · </span>${state.sourceLine ? `Line ${state.sourceLine} · ` : ""}Read-only view</div></section><aside class="reader-aside"><div class="aside-card toc-card"><div class="aside-title">ON THIS PAGE</div>${toc.length ? toc.map(title => `<a href="#${slugify(title)}">${escapeHtml(title)}</a>`).join("") : `<span class="muted">No headings found</span>`}</div><div class="aside-card"><div class="aside-title">AT A GLANCE</div><div class="aside-stat"><span>Requirements</span><strong>${reqMatches.length}</strong></div><div class="aside-stat"><span>User stories</span><strong>${storyMatches.length}</strong></div><div class="aside-stat"><span>Completion</span><strong>${feature.progress || 0}%</strong></div></div><div class="aside-tip">${icon("spark", 16)}<span>Reading stays close to the original. Your Markdown remains the source of truth.</span></div></aside></div></main>`;
}

function constitutionPage() {
  const constitution = state.project.constitution?.content || "";
  const sourceNotice = state.sourceLine && state.sourcePath ? `<div class="source-line-notice" role="status">${icon("spark", 15)} Opened source location · line <strong>${state.sourceLine}</strong> · <code>${escapeHtml(state.sourcePath)}</code></div>` : "";
  return `<main class="page-content constitution-page"><div class="page-intro simple-intro"><div><div class="eyebrow">PROJECT GOVERNANCE</div><h1>Constitution</h1><p>The principles and constraints that guide every decision in this project.</p></div><span class="status-pill complete"><i></i>Source document</span></div><div class="constitution-layout"><div class="constitution-cover"><div class="cover-mark">${icon("constitution", 26)}</div><span class="eyebrow">PROJECT CONSTITUTION</span><h2>${escapeHtml(state.project.name)}</h2><p>Engineering principles</p><div class="cover-rule"></div><small>Loaded directly from your project</small></div><article class="markdown-reader constitution-reader">${sourceNotice}${constitution ? renderMarkdown(constitution, { focusLine: state.sourceLine }) : `<div class="empty-state">No constitution.md was found. Add one to your Spec Kit memory folder.</div>`}</article></div></main>`;
}

export function renderValidationPanel(issues = getValidationIssues()) {
  const kindLabels = {
    DUPLICATE_REQUIREMENT_ID: "Duplicate ID",
    UNRESOLVED_REQUIREMENT_REFERENCE: "Unresolved reference"
  };
  const rows = issues.map(issue => {
    const sources = issue.sources?.length ? issue.sources : [issue.source];
    return `<article class="validation-issue"><div class="validation-issue-heading"><span class="validation-kind">${escapeHtml(kindLabels[issue.code] || issue.code)}</span><code class="req-id">${escapeHtml(issue.identifier)}</code><span class="validation-feature">${escapeHtml(issue.feature)}</span></div><p>${escapeHtml(issue.message)}</p><div class="validation-locations">${sources.map(source => `<button class="validation-source" data-validation-open="true" data-validation-feature="${escapeHtml(issue.featureSlug)}" data-validation-path="${escapeHtml(source.path)}" data-validation-line="${source.line}"><span>${escapeHtml(source.path)}</span><strong>Line ${source.line}</strong><span class="validation-open-label">Open line ${icon("arrow", 13)}</span></button>`).join("")}</div></article>`;
  }).join("");

  return `<section class="validation-panel" aria-labelledby="validation-title"><div class="validation-panel-heading"><div><div class="eyebrow">TRACEABILITY CHECK</div><h2 id="validation-title">Specification validation</h2><p>Requirement IDs are checked within each feature.</p></div><span class="validation-count ${issues.length ? "has-issues" : "clean"}">${issues.length} ${issues.length === 1 ? "issue" : "issues"}</span></div>${issues.length ? `<div class="validation-list">${rows}</div>` : `<div class="validation-clean">${icon("check", 17)}<span>No duplicate IDs or unresolved references were found.</span></div>`}</section>`;
}

function traceabilitySourceButton(featureSlug, source, label, className = "traceability-source") {
  return `<button class="${className}" data-traceability-open="true" data-traceability-feature="${escapeHtml(featureSlug)}" data-traceability-path="${escapeHtml(source.path)}" data-traceability-line="${source.line}"><span>${escapeHtml(label)}</span><strong>Line ${source.line}</strong><span class="traceability-open-label">Open source ${icon("arrow", 13)}</span></button>`;
}

function traceabilityEndpoint(node, role) {
  const identifier = node.id || (node.type === "task" ? "Task" : "Story");
  const typeLabel = node.type === "userStory" ? "USER STORY" : node.type.toUpperCase();
  return `<div class="traceability-endpoint ${escapeHtml(node.type)}"><span class="traceability-node-type">${typeLabel}</span><code>${escapeHtml(identifier)}</code><strong>${escapeHtml(node.label)}</strong><small>${escapeHtml(node.feature)}</small>${traceabilitySourceButton(node.featureSlug, node.source, `Open ${role} · ${node.source.path}`, "traceability-endpoint-open")}</div>`;
}

function renderTraceabilityEvidencePage(project = state.project) {
  const links = getTraceabilityLinks(project);
  const requirements = project.requirements || [];
  const linkedRequirements = new Set(links
    .flatMap(link => [link.from, link.to])
    .filter(node => node.type === "requirement")
    .map(node => `${node.featureSlug}|${node.source.path}|${node.source.line}`));
  const unlinked = requirements.filter(requirement => !linkedRequirements.has(`${requirement.featureSlug}|${requirement.source.path}|${requirement.source.line}`));
  const linkedCount = requirements.length - unlinked.length;
  const linkCards = links.map(link => `<article class="traceability-card"><div class="traceability-card-top"><span class="traceability-relation">EXPLICIT REFERENCE</span><span class="traceability-feature">${escapeHtml(link.feature)}</span></div><div class="traceability-edge">${traceabilityEndpoint(link.from, "source")}<div class="traceability-connector" aria-label="references">${icon("arrow", 16)}<span>references</span></div>${traceabilityEndpoint(link.to, "target")}</div><div class="traceability-evidence"><span class="traceability-evidence-label">REFERENCE WRITTEN HERE</span>${traceabilitySourceButton(link.featureSlug, link.source, `${link.identifier} · ${link.source.path}`, "traceability-source")}</div></article>`).join("");
  const unlinkedRows = unlinked.map(requirement => `<article class="unlinked-requirement"><div><code class="req-id">${escapeHtml(requirement.id)}</code><p>${escapeHtml(requirement.description)}</p><small>${escapeHtml(requirement.feature)}</small></div>${traceabilitySourceButton(requirement.featureSlug, requirement.source, `Open definition · ${requirement.source.path}`, "traceability-source")}</article>`).join("");

  return `<main class="page-content traceability-page"><div class="page-intro simple-intro"><div><div class="eyebrow">VISUAL INTELLIGENCE</div><h1>Traceability</h1><p>Follow the explicit references between requirements, user stories, and implementation tasks.</p></div><span class="subtle-tag">DOCUMENT SOURCES</span></div><div class="traceability-note">${icon("spark", 16)}<span>Only identifiers written in the documents create relationships. Similar wording and proximity do not imply a link.</span></div><section class="traceability-metrics"><article><span>EXPLICIT LINKS</span><strong>${links.length}</strong><small>Across all features</small></article><article><span>REQUIREMENTS WITH LINKS</span><strong>${linkedCount}</strong><small>Direct references found</small></article><article><span>REQUIREMENTS WITHOUT LINKS</span><strong>${unlinked.length}</strong><small>Defined, not referenced</small></article></section><section class="traceability-section"><div class="section-heading"><div><h2>Explicit relationships</h2><p>Each connection includes its source line.</p></div><span class="counter-chip">${links.length} ${links.length === 1 ? "link" : "links"}</span></div>${links.length ? `<div class="traceability-list">${linkCards}</div>` : `<div class="traceability-empty">${icon("traceability", 22)}<strong>No explicit relationships have been authored.</strong><p>Similar wording doesn't create relationships. Add requirement IDs to a story or task, or a story ID to a task, to create a connection.</p></div>`}</section><section class="traceability-section unlinked-section"><div class="section-heading"><div><h2>Requirements without explicit links</h2><p>These requirements have no direct story or task reference in their feature documents.</p></div><span class="counter-chip">${unlinked.length} ${unlinked.length === 1 ? "requirement" : "requirements"}</span></div>${unlinked.length ? `<div class="unlinked-list">${unlinkedRows}</div>` : `<div class="traceability-empty compact-empty"><span>Every requirement has at least one explicit link.</span></div>`}</section></main>`;
}

function resolveTraceabilityScope(project, requestedScope) {
  const slugs = (project.features || []).map(feature => feature.slug);
  const scope = requestedScope ?? state.traceabilityFeature;
  return scope === "*" || slugs.includes(scope) ? scope : slugs[0] || "*";
}

function traceabilityViewControls(project, scope, view) {
  const options = [`<option value="*" ${scope === "*" ? "selected" : ""}>All features</option>`, ...(project.features || []).map(feature => `<option value="${escapeHtml(feature.slug)}" ${scope === feature.slug ? "selected" : ""}>${escapeHtml(feature.name)}</option>`)].join("");
  return `<div class="traceability-controls"><label class="traceability-scope-control"><span>Feature scope</span><select data-traceability-scope aria-label="Feature scope">${options}</select></label><div class="traceability-view-switch" role="group" aria-label="Traceability view"><button type="button" class="${view === "map" ? "selected" : ""}" data-traceability-view="map" aria-pressed="${view === "map"}">${icon("traceability", 15)}Map</button><button type="button" class="${view === "evidence" ? "selected" : ""}" data-traceability-view="evidence" aria-pressed="${view === "evidence"}">${icon("file", 15)}Evidence</button></div></div>`;
}

function graphNodeMarkup(node, scope) {
  const typeLabel = node.type === "userStory" ? "USER STORY" : node.type.toUpperCase();
  const identifier = node.id || (node.type === "task" ? "Task" : "Story");
  const featureLabel = scope === "*" ? `<small>${escapeHtml(node.feature)}</small>` : "";
  const stateLabel = node.unlinked ? `<span class="traceability-node-state">No direct link</span>` : "";
  const ariaLabel = `Open ${typeLabel.toLowerCase()} ${identifier}: ${node.label} in ${node.feature}, line ${node.source.line}`;
  return `<button type="button" class="traceability-map-node ${escapeHtml(node.type)} ${node.unlinked ? "unlinked" : ""}" style="left:${node.x}px;top:${node.y}px" data-traceability-open="true" data-traceability-feature="${escapeHtml(node.featureSlug)}" data-traceability-path="${escapeHtml(node.source.path)}" data-traceability-line="${node.source.line}" aria-label="${escapeHtml(ariaLabel)}"><span class="traceability-map-node-type">${typeLabel}${stateLabel}</span><code>${escapeHtml(identifier)}</code><strong>${escapeHtml(node.label)}</strong>${featureLabel}<span class="traceability-map-source">${escapeHtml(node.source.path)} · line ${node.source.line}</span></button>`;
}

function graphEdgeMarkup(edge) {
  const middleX = (edge.from.x + GRAPH_NODE_WIDTH + edge.to.x) / 2;
  const middleY = (edge.from.y + edge.to.y + GRAPH_NODE_HEIGHT) / 2 - 7;
  const label = `${edge.identifier}: ${edge.from.feature} ${edge.from.type} to ${edge.to.type}`;
  const ariaLabel = `Open evidence for ${edge.identifier}, ${edge.from.type} ${edge.from.label} to ${edge.to.type} ${edge.to.label}, ${edge.source.path} line ${edge.source.line}`;
  return `<g class="traceability-graph-edge" data-traceability-edge="true" data-traceability-open="true" data-traceability-feature="${escapeHtml(edge.featureSlug)}" data-traceability-path="${escapeHtml(edge.source.path)}" data-traceability-line="${edge.source.line}" role="button" tabindex="0" aria-label="${escapeHtml(ariaLabel)}"><title>${escapeHtml(label)} · ${escapeHtml(edge.source.path)} line ${edge.source.line}</title><path class="traceability-edge-visible" d="${edge.path}" marker-end="url(#traceability-arrow)"/><path class="traceability-edge-hit" d="${edge.path}"/><text x="${middleX}" y="${middleY}">${escapeHtml(edge.identifier)}</text></g>`;
}

function traceabilityGraphMarkup(graph, scope) {
  const columnHeaders = graph.columns.map(column => `<div class="traceability-graph-column-label" style="left:${column.x}px">${escapeHtml(column.label)}</div>`).join("");
  const edgeMarkup = graph.edges.map(graphEdgeMarkup).join("");
  const nodeMarkup = graph.nodes.map(node => graphNodeMarkup(node, scope)).join("");
  if (!graph.nodes.length) return `<div class="traceability-empty">${icon("traceability", 22)}<strong>No explicit relationships have been authored.</strong><p>Load a feature specification to see requirements and their documented relationships.</p></div>`;
  const emptyEdges = graph.edges.length ? "" : `<div class="traceability-map-empty-note">No explicit relationships have been authored. Requirements appear as isolated nodes; no edges are inferred.</div>`;
  return `<div class="traceability-graph-scroll" role="region" aria-label="Scrollable traceability graph" tabindex="0"><div class="traceability-graph-scene" role="group" aria-label="Traceability graph. Only explicit references are shown." style="width:${graph.width}px;height:${graph.height}px">${columnHeaders}<svg class="traceability-graph-svg" width="${graph.width}" height="${graph.height}" viewBox="0 0 ${graph.width} ${graph.height}" role="img" aria-label="Explicit relationship edges"><defs><marker id="traceability-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z"/></marker></defs>${edgeMarkup}</svg>${nodeMarkup}</div></div>${emptyEdges}<div class="traceability-graph-legend"><span><i class="story-mark"></i>User story</span><span><i class="task-mark"></i>Task</span><span><i class="requirement-mark"></i>Requirement</span><span><i class="unlinked-mark"></i>Requirement without direct links</span></div>`;
}

export function renderTraceabilityPage(project = state.project, options = {}) {
  const scope = resolveTraceabilityScope(project, options.scope);
  const view = options.view || state.traceabilityView || "map";
  const scopedFeatures = scope === "*" ? (project.features || []) : (project.features || []).filter(feature => feature.slug === scope);
  const scopedProject = {
    ...project,
    features: scopedFeatures,
    requirements: (project.requirements || []).filter(requirement => scope === "*" || requirement.featureSlug === scope)
  };
  const graph = getTraceabilityGraph(project, scope);
  const linkedRequirements = graph.nodes.filter(node => node.type === "requirement" && !node.unlinked).length;
  const unlinkedRequirements = graph.nodes.filter(node => node.type === "requirement" && node.unlinked).length;
  const controls = traceabilityViewControls(project, scope, view);

  if (view === "evidence") {
    const markup = renderTraceabilityEvidencePage(scopedProject);
    return markup.replace('DOCUMENT SOURCES</span></div><div class="traceability-note">', `DOCUMENT SOURCES</span></div>${controls}<div class="traceability-note">`);
  }

  return `<main class="page-content traceability-page"><div class="page-intro simple-intro"><div><div class="eyebrow">VISUAL INTELLIGENCE</div><h1>Traceability</h1><p>Explore the relationships written in your specifications.</p></div><span class="subtle-tag">EXPLICIT LINKS ONLY</span></div>${controls}<div class="traceability-note">${icon("spark", 16)}<span>Only identifiers written in the documents create edges. Similar wording, document order, and multi-step paths do not imply a relationship.</span></div><section class="traceability-metrics"><article><span>EXPLICIT LINKS</span><strong>${graph.edges.length}</strong><small>${scope === "*" ? "Across all features" : "In selected feature"}</small></article><article><span>REQUIREMENTS WITH LINKS</span><strong>${linkedRequirements}</strong><small>Direct references found</small></article><article><span>REQUIREMENTS WITHOUT LINKS</span><strong>${unlinkedRequirements}</strong><small>Shown as isolated nodes</small></article></section><section class="traceability-section"><div class="section-heading"><div><h2>Relationship map</h2><p>Activate a node to open its definition; activate an edge to inspect its evidence.</p></div><span class="counter-chip">${graph.nodes.length} ${graph.nodes.length === 1 ? "node" : "nodes"} · ${graph.edges.length} ${graph.edges.length === 1 ? "edge" : "edges"}</span></div><div class="traceability-graph-panel">${traceabilityGraphMarkup(graph, scope)}</div></section></main>`;
}

function requirementsPage() {
  const all = getRequirements();
  const issues = getValidationIssues();
  const filtered = all.filter(req => (state.requirementFilter === "All" || req.type === state.requirementFilter) && (!state.query || `${req.id} ${req.description} ${req.feature}`.toLowerCase().includes(state.query.toLowerCase())));
  return `<main class="page-content requirements-page"><div class="page-intro simple-intro"><div><div class="eyebrow">TRACEABILITY</div><h1>Requirements</h1><p>One searchable view of what the product must do, wherever it’s documented.</p></div><span class="counter-chip">${all.length} found</span></div>${renderValidationPanel(issues)}<section class="requirements-panel"><div class="requirements-toolbar"><div class="filter-pills">${["All", "Functional", "Non-functional"].map(filter => `<button class="filter-pill ${state.requirementFilter === filter ? "active" : ""}" data-filter="${filter}">${filter}</button>`).join("")}</div><div class="table-search">${icon("search", 15)}<input id="requirement-search" type="search" placeholder="Filter requirements..." value="${escapeHtml(state.query)}"></div></div><div class="req-table"><div class="req-row req-header"><span>ID</span><span>REQUIREMENT</span><span>FEATURE</span><span>TYPE</span><span></span></div>${filtered.length ? filtered.map(req => `<button class="req-row" data-requirement="${escapeHtml(req.id)}"><span><code class="req-id">${escapeHtml(req.id)}</code></span><span class="req-description">${escapeHtml(req.description)}</span><span class="req-feature">${escapeHtml(req.feature)}</span><span><span class="type-chip ${req.type === "Functional" ? "functional" : "nonfunctional"}">${req.type}</span></span><span>${icon("chevron", 15)}</span></button>`).join("") : `<div class="table-empty">No requirements match this filter.</div>`}</div><div class="table-foot">Showing ${filtered.length} of ${all.length} requirements <span>Derived from specification text</span></div></section><div class="info-banner">${icon("spark", 16)} <span>Requirement IDs are read from your Markdown. SpecLens keeps each item linked to its source feature.</span></div></main>${state.selectedRequirement ? requirementDialog(state.selectedRequirement) : ""}`;
}

function requirementDialog(id) {
  const req = getRequirements().find(item => item.id === id);
  if (!req) return "";
  return `<div class="modal-backdrop" data-action="close-requirement"><section class="requirement-dialog" role="dialog" aria-modal="true"><button class="icon-button modal-close" data-action="close-requirement">${icon("close", 17)}</button><span class="eyebrow">${req.type.toUpperCase()} REQUIREMENT</span><code class="req-id large">${escapeHtml(req.id)}</code><h2>${escapeHtml(req.description)}</h2><p>Defined in <strong>${escapeHtml(req.feature)}</strong></p><button class="primary-button" data-open-feature="${escapeHtml(req.featureSlug)}">Open specification ${icon("arrow", 15)}</button></section></div>`;
}

const MODEL_NODE_WIDTH = 224;
const MODEL_COLUMN_GAP = 52;
const MODEL_ROW_GAP = 42;

export function getDataModelDiagramLayout(diagram) {
  const columnHeights = [0, 0, 0];
  const nodes = (diagram?.entities || []).map((entity, index) => {
    const column = index % 3;
    const height = 66 + Math.max(entity.attributes?.length || 0, 1) * 24;
    const node = {
      ...entity,
      column,
      x: 24 + column * (MODEL_NODE_WIDTH + MODEL_COLUMN_GAP),
      y: 58 + columnHeights[column],
      width: MODEL_NODE_WIDTH,
      height
    };
    columnHeights[column] += height + MODEL_ROW_GAP;
    return node;
  });
  const nodeByName = new Map(nodes.map(node => [node.name, node]));
  const edges = (diagram?.relationships || []).map(relationship => {
    const from = nodeByName.get(relationship.fromEntity);
    const to = nodeByName.get(relationship.toEntity);
    if (!from || !to) return null;
    let startX, startY, endX, endY, path;
    if (from.name === to.name) {
      startX = from.x + from.width * .37;
      endX = from.x + from.width * .63;
      startY = endY = from.y;
      path = `M${startX} ${startY} C${startX - 18} ${startY - 34},${endX + 18} ${endY - 34},${endX} ${endY}`;
    } else if (from.column === to.column) {
      const top = from.y < to.y ? from : to;
      const bottom = top === from ? to : from;
      startX = top.x + top.width / 2;
      endX = bottom.x + bottom.width / 2;
      startY = top.y + top.height;
      endY = bottom.y;
      const curve = Math.max(30, (endY - startY) / 3);
      path = `M${startX} ${startY} C${startX} ${startY + curve},${endX} ${endY - curve},${endX} ${endY}`;
    } else {
      const left = from.x < to.x ? from : to;
      const right = left === from ? to : from;
      startX = left.x + left.width;
      endX = right.x;
      startY = left.y + left.height / 2;
      endY = right.y + right.height / 2;
      const curve = Math.max(48, (endX - startX) / 2);
      path = `M${startX} ${startY} C${startX + curve} ${startY},${endX - curve} ${endY},${endX} ${endY}`;
    }
    return {
      ...relationship,
      path,
      labelX: (startX + endX) / 2,
      labelY: (startY + endY) / 2 - 7
    };
  }).filter(Boolean);
  const height = Math.max(220, ...columnHeights.map(value => value ? value - MODEL_ROW_GAP : 0)) + 96;
  const width = 48 + MODEL_NODE_WIDTH * 3 + MODEL_COLUMN_GAP * 2;
  return { nodes, edges, width, height };
}

function resolveArchitectureScope(project, requestedScope) {
  const features = project?.features || [];
  const scope = requestedScope ?? state.architectureFeature;
  return scope === "*" || features.some(feature => feature.slug === scope)
    ? scope
    : features[0]?.slug || "*";
}

function modelScopeControls(project, scope) {
  const options = [`<option value="*" ${scope === "*" ? "selected" : ""}>All features</option>`, ...(project.features || []).map(feature => `<option value="${escapeHtml(feature.slug)}" ${scope === feature.slug ? "selected" : ""}>${escapeHtml(feature.name)}</option>`)].join("");
  return `<section class="traceability-controls architecture-controls"><label>Model scope<select aria-label="Model scope" data-model-scope>${options}</select></label><span>Only authored entity-relationship diagrams are visualized.</span></section>`;
}

function modelSourceButton(featureSlug, source, label, className = "model-source-action") {
  return `<button class="${className}" data-model-open="true" data-model-feature="${escapeHtml(featureSlug)}" data-model-path="${escapeHtml(source.path)}" data-model-line="${source.line}" aria-label="${escapeHtml(label)}">${escapeHtml(label)}</button>`;
}

function modelEntityMarkup(node, feature) {
  const attributes = node.attributes.length
    ? `<div class="model-attributes">${node.attributes.map(attribute => `<div class="model-attribute"><code>${escapeHtml(attribute.name)}</code><span>${escapeHtml(attribute.type)}</span>${attribute.key ? `<em>${escapeHtml(attribute.key)}</em>` : ""}${attribute.description ? `<small>${escapeHtml(attribute.description)}</small>` : ""}</div>`).join("")}</div>`
    : `<div class="model-attribute-empty">No attributes declared</div>`;
  const label = `Open entity ${node.name} in ${feature} at ${node.source.path}, line ${node.source.line}`;
  return `<button class="model-entity" style="left:${node.x}px;top:${node.y}px;width:${node.width}px;min-height:${node.height}px" data-model-open="true" data-model-feature="${escapeHtml(node.featureSlug)}" data-model-path="${escapeHtml(node.source.path)}" data-model-line="${node.source.line}" aria-label="${escapeHtml(label)}"><span class="model-entity-eyebrow">ENTITY</span><strong>${escapeHtml(node.name)}</strong>${attributes}</button>`;
}

function modelRelationshipLabel(relationship) {
  return `${relationship.fromEntity} ${relationship.fromCardinality} ${relationship.connector} ${relationship.toCardinality} ${relationship.toEntity}${relationship.label ? ` · ${relationship.label}` : ""}`;
}

function modelDiagramMarkup(diagram) {
  const featureName = escapeHtml(diagram.feature);
  const sourceAction = modelSourceButton(diagram.featureSlug, diagram.source, `Open source · ${diagram.source.path} · line ${diagram.source.line}`);
  if (!diagram.supported) {
    const lineLabel = diagram.unsupportedLines.length ? `Unsupported syntax on line${diagram.unsupportedLines.length === 1 ? "" : "s"} ${diagram.unsupportedLines.join(", ")}.` : "The diagram could not be fully interpreted.";
    return `<section class="model-state model-unsupported" aria-labelledby="model-${escapeHtml(diagram.id)}"><div><span class="model-state-kicker">UNSUPPORTED ER DIAGRAM</span><h2 id="model-${escapeHtml(diagram.id)}">${featureName} · ${escapeHtml(diagram.title)}</h2><p>${escapeHtml(lineLabel)} No partial model is shown; the original diagram remains readable.</p></div>${sourceAction}</section>`;
  }

  const layout = getDataModelDiagramLayout(diagram);
  const edgeMarkup = layout.edges.map(edge => `<g class="model-edge ${edge.connector === ".." ? "dashed" : ""}" aria-hidden="true"><path d="${edge.path}"/><text x="${edge.labelX}" y="${edge.labelY}">${edge.label ? escapeHtml(edge.label) : ""}</text></g>`).join("");
  const nodeMarkup = layout.nodes.map(node => modelEntityMarkup(node, diagram.feature)).join("");
  const relationships = diagram.relationships.length
    ? `<div class="model-relationship-list" aria-label="Relationships">${diagram.relationships.map(relationship => {
      const label = modelRelationshipLabel(relationship);
      return `<button class="model-relationship" data-model-open="true" data-model-feature="${escapeHtml(diagram.featureSlug)}" data-model-path="${escapeHtml(relationship.source.path)}" data-model-line="${relationship.source.line}" aria-label="Open relationship ${escapeHtml(label)} in ${featureName}, line ${relationship.source.line}"><span class="model-relationship-name"><strong>${escapeHtml(relationship.fromEntity)}</strong><code>${escapeHtml(relationship.fromCardinality)} ${escapeHtml(relationship.connector)} ${escapeHtml(relationship.toCardinality)}</code><strong>${escapeHtml(relationship.toEntity)}</strong></span><small>${escapeHtml(relationship.label || "Relationship")} · ${escapeHtml(relationship.source.path)} · line ${relationship.source.line}</small></button>`;
    }).join("")}</div>`
    : `<p class="model-no-relationships">No relationships are declared in this diagram.</p>`;

  return `<section class="model-diagram" aria-labelledby="model-${escapeHtml(diagram.id)}"><header class="model-diagram-header"><div><span class="model-state-kicker">${featureName}</span><h2 id="model-${escapeHtml(diagram.id)}">${escapeHtml(diagram.title)}</h2><small>${layout.nodes.length} ${layout.nodes.length === 1 ? "entity" : "entities"} · ${diagram.relationships.length} ${diagram.relationships.length === 1 ? "relationship" : "relationships"}</small></div>${sourceAction}</header><div class="model-canvas-scroll" role="region" aria-label="Scrollable data model diagram for ${featureName}" tabindex="0"><div class="model-canvas" style="width:${layout.width}px;height:${layout.height}px"><svg class="model-canvas-edges" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" aria-hidden="true">${edgeMarkup}</svg>${nodeMarkup}</div></div><div class="model-relationship-heading">AUTHORED RELATIONSHIPS</div>${relationships}</section>`;
}

export function renderArchitecturePage(project = state.project, options = {}) {
  const scope = resolveArchitectureScope(project, options.scope);
  const features = project?.features || [];
  const scopedFeatures = scope === "*" ? features : features.filter(feature => feature.slug === scope);
  const diagrams = extractDataModelDiagrams(project).filter(diagram => scope === "*" || diagram.featureSlug === scope);
  const modelDocs = scopedFeatures.flatMap(feature => (feature.documents || []).filter(document => document.type === "data-model").map(document => ({ feature, document })));
  const diagramMarkup = diagrams.length
    ? diagrams.map(modelDiagramMarkup).join("")
    : `<section class="model-state model-empty"><div><span class="model-state-kicker">NO VISUAL MODEL</span><h2>${scope === "*" ? "No supported data models found" : `${escapeHtml(scopedFeatures[0]?.name || "Selected feature")} has no visual model`}</h2><p>${modelDocs.length ? "No supported Mermaid erDiagram was found. The original data model can still be read below." : "This scope has no data model document yet. SpecLens does not infer entities or relationships from plan text or prose."}</p></div>${modelDocs.map(({ feature, document }) => modelSourceButton(feature.slug, { path: document.path, line: 1 }, `Open source · ${document.path}`)).join("")}</section>`;
  const sourceDocs = scopedFeatures.flatMap(feature => ["data-model", "plan"].filter(type => feature.docs?.[type]).map(type => ({ feature, type })));
  const sourceMarkup = sourceDocs.length
    ? `<section class="section-block architecture-sources"><div class="section-heading"><div><h2>Source documents</h2><p>Open a data model or technical plan in its original context.</p></div></div><div class="source-plan-grid">${sourceDocs.map(({ feature, type }) => `<button class="source-plan" data-feature="${escapeHtml(feature.slug)}" data-doc="${type}"><span class="recent-file-icon">${icon("file", 16)}</span><span><strong>${escapeHtml(feature.name)}</strong><small>${escapeHtml(docLabels[type] || type)}</small></span>${icon("arrow", 14)}</button>`).join("")}</div></section>`
    : "";
  return `<main class="page-content architecture-page"><div class="page-intro simple-intro"><div><div class="eyebrow">VISUAL INTELLIGENCE</div><h1>Architecture</h1><p>Explore the entities and relationships documented for your features.</p></div><span class="subtle-tag">SOURCE-BACKED MODELS</span></div>${modelScopeControls(project, scope)}<div class="architecture-note">${icon("spark", 16)} <span>Only entities, attributes, and relationships written in a supported ER diagram are shown. Every model action opens its source.</span></div><div class="model-diagrams">${diagramMarkup}</div>${sourceMarkup}</main>`;
}

function architecturePage() {
  return renderArchitecturePage();
}

const historyDocumentLabels = {
  constitution: "Constitution",
  spec: "Specification",
  plan: "Plan",
  tasks: "Tasks",
  research: "Research",
  "data-model": "Data model",
  "api-contract": "API contract"
};

function historyPathFeature(path) {
  return path?.match(/^specs\/([^/]+)\//i)?.[1] || (path ? "@constitution" : null);
}

function historyPathDocument(path) {
  const file = path?.split("/").at(-1)?.toLowerCase() || "";
  return file === "constitution.md" ? "constitution" : file.replace(/\.md$/i, "");
}

function revisionMatchesHistoryFilters(revision, featureSlug, documentType) {
  return revision.changes.some(change => {
    const featureMatches = featureSlug === "*" || [change.previousPath, change.currentPath].some(path => historyPathFeature(path) === featureSlug);
    const documentMatches = documentType === "*" || [change.previousPath, change.currentPath].some(path => historyPathDocument(path) === documentType);
    return featureMatches && documentMatches;
  });
}

function historyFilterControls(project, revisions, featureSlug, documentType) {
  const featureNames = new Map((project.features || []).map(feature => [feature.slug, feature.name]));
  const changedFeatures = new Set([...featureNames.keys(), ...revisions.flatMap(revision => revision.changes.flatMap(change => [change.previousPath, change.currentPath].map(historyPathFeature).filter(Boolean)))]);
  const featureOptions = [...changedFeatures].sort((a, b) => a.localeCompare(b)).map(slug => {
    const label = slug === "@constitution" ? "Constitution" : featureNames.get(slug) || slug;
    return `<option value="${escapeHtml(slug)}" ${featureSlug === slug ? "selected" : ""}>${escapeHtml(label)}</option>`;
  }).join("");
  const changedDocuments = new Set(revisions.flatMap(revision => revision.changes.flatMap(change => [change.previousPath, change.currentPath].map(historyPathDocument).filter(Boolean))));
  const documentOptions = [...changedDocuments].sort((a, b) => a.localeCompare(b)).map(type => `<option value="${escapeHtml(type)}" ${documentType === type ? "selected" : ""}>${escapeHtml(historyDocumentLabels[type] || type)}</option>`).join("");
  return `<section class="history-controls" aria-label="History filters"><label><span>Feature</span><select data-history-feature aria-label="Filter history by feature"><option value="*" ${featureSlug === "*" ? "selected" : ""}>All features</option>${featureOptions}</select></label><label><span>Document</span><select data-history-document aria-label="Filter history by document"><option value="*" ${documentType === "*" ? "selected" : ""}>All documents</option>${documentOptions}</select></label></section>`;
}

function renderHistoryDiffLine(line) {
  const className = line.startsWith("+") ? "diff-add" : line.startsWith("-") ? "diff-remove" : line.startsWith("@@") ? "diff-hunk" : line.startsWith(" ") ? "diff-context" : "diff-meta";
  return `<span class="history-diff-line ${className}">${escapeHtml(line) || " "}</span>`;
}

function visibleHistoryDiffLines(patch) {
  let insideHunk = false;
  return patch.split(/\r?\n/).filter((line, index, all) => {
    if (index === all.length - 1 && line === "") return false;
    if (line.startsWith("@@")) insideHunk = true;
    if (line === "\\ No newline at end of file") return false;
    if (/^Binary files .* differ$/.test(line)) return false;
    if (!insideHunk && /^(?:diff --git |new file mode |deleted file mode |old mode |new mode |index |similarity index |rename from |rename to |copy from |copy to |--- |\+\+\+ )/.test(line)) return false;
    return true;
  });
}

function renderHistoryChange(change, project) {
  const path = change.currentPath || change.previousPath;
  const previous = change.previousPath ? `<code>${escapeHtml(change.previousPath)}</code>` : "";
  const current = change.currentPath ? `<code>${escapeHtml(change.currentPath)}</code>` : "";
  const paths = change.status === "renamed"
    ? `<div class="history-change-paths"><span>Before</span>${previous}<span>After</span>${current}</div>`
    : change.status === "added"
      ? `<div class="history-change-paths"><span>Before</span><code>Not present</code><span>After</span>${current}</div>`
      : change.status === "deleted"
        ? `<div class="history-change-paths"><span>Before</span>${previous}<span>After</span><code>Deleted</code></div>`
        : `<div class="history-change-paths">${escapeHtml(path)}</div>`;
  const type = historyPathDocument(path);
  const featureSlug = historyPathFeature(path);
  const feature = project.features?.find(item => item.slug === featureSlug);
  const isConstitution = Boolean(change.currentPath && /^(?:\.specify\/memory\/constitution\.md|constitution\.md)$/i.test(change.currentPath) && project.constitution?.path === change.currentPath);
  const hasCurrentFile = Boolean(change.currentPath && (isConstitution || feature?.documents?.some(document => document.path === change.currentPath)));
  const openAction = hasCurrentFile
    ? `<button class="history-open-source" ${isConstitution ? "data-history-constitution=\"true\"" : `data-history-source="true" data-feature="${escapeHtml(featureSlug)}" data-history-path="${escapeHtml(change.currentPath)}"`}>Open current file ${icon("arrow", 13)}</button>`
    : "";
  const visibleLines = visibleHistoryDiffLines(change.patch);
  const diff = visibleLines.length
    ? `<pre class="history-diff" aria-label="Text diff">${visibleLines.map(renderHistoryDiffLine).join("")}</pre>`
    : `<p class="history-diff-empty">No textual diff is available for this document.</p>`;
  return `<article class="history-change"><header><span class="history-change-status ${escapeHtml(change.status)}">${escapeHtml(change.status)}</span>${paths}${openAction}</header>${diff}</article>`;
}

function renderSelectedRevision(revision, project, visibleChanges) {
  if (!revision) return `<section class="history-detail history-detail-empty"><h2>No revisions match these filters</h2><p>Try a different feature or document.</p></section>`;
  const baseline = revision.parentHash
    ? `${revision.isMerge ? "Merge · first parent" : "First parent"} ${escapeHtml(revision.parentHash.slice(0, 7))}`
    : "Initial revision · empty baseline";
  const date = Number.isFinite(Date.parse(revision.authoredAt)) ? new Date(revision.authoredAt).toLocaleString() : revision.authoredAt;
  const changes = visibleChanges.length
    ? visibleChanges.map(change => renderHistoryChange(change, project)).join("")
    : `<p class="history-diff-empty">This revision has no documents in the current filter.</p>`;
  return `<section class="history-detail" aria-label="Selected revision"><header class="history-detail-heading"><div><span class="eyebrow">REVISION ${escapeHtml(revision.shortHash)}</span><h2>${escapeHtml(revision.subject || "Untitled revision")}</h2><p>${escapeHtml(revision.author)} · ${escapeHtml(date)}</p></div><span class="history-baseline">${baseline}</span></header><div class="history-detail-changes">${changes}</div></section>`;
}

export function renderHistoryPage(project = state.project, options = {}) {
  const history = project?.history;
  const intro = `<div class="page-intro simple-intro"><div><div class="eyebrow">SPEC EVOLUTION</div><h1>History</h1><p>Follow committed changes to the specification documents Spec Kit creates.</p></div><span class="subtle-tag">LOCAL GIT SNAPSHOT</span></div>`;
  if (!history) {
    return `<main class="page-content history-page">${intro}<div class="history-callout">${icon("clock", 18)}<div><strong>Git history is available in the local CLI preview.</strong><p>Folder loading does not include Git history. Run <code>node cli.js preview --project &lt;directory&gt;</code> to inspect committed specification changes.</p></div></div></main>`;
  }
  if (history.status === "unavailable") {
    return `<main class="page-content history-page">${intro}<div class="history-callout">${icon("clock", 18)}<div><strong>Specification history is unavailable.</strong><p>${escapeHtml(history.reason)} Start SpecLens from a local checkout with <code>node cli.js preview --project &lt;directory&gt;</code>. Current files and the other views remain available.</p></div></div></main>`;
  }
  if (history.status === "empty") {
    return `<main class="page-content history-page">${intro}<div class="history-callout">${icon("clock", 18)}<div><strong>No committed Spec Kit changes were found.</strong><p>History includes committed constitution and feature documents only. Uncommitted edits remain visible in the current source views.</p></div></div></main>`;
  }

  const featureSlug = options.featureSlug ?? state.historyFeature;
  const documentType = options.documentType ?? state.historyDocument;
  const candidates = history.revisions.filter(revision => revisionMatchesHistoryFilters(revision, featureSlug, documentType));
  const requestedHash = options.revisionHash ?? state.historyRevisionHash;
  const selected = candidates.find(revision => revision.hash === requestedHash) || candidates[0] || null;
  const visibleChanges = selected?.changes.filter(change => {
    const featureMatches = featureSlug === "*" || [change.previousPath, change.currentPath].some(path => historyPathFeature(path) === featureSlug);
    const documentMatches = documentType === "*" || [change.previousPath, change.currentPath].some(path => historyPathDocument(path) === documentType);
    return featureMatches && documentMatches;
  }) || [];
  const countText = `${candidates.length} ${candidates.length === 1 ? "revision" : "revisions"} shown from the newest ${history.limit}`;
  const olderNotice = history.hasMore ? `<p class="history-window-note">Showing the newest ${history.limit} specification revisions. Older specification revisions are available in Git history.</p>` : "";
  const revisionList = candidates.length
    ? candidates.map(revision => {
      const visiblePaths = [...new Set(revision.changes.flatMap(change => [change.previousPath, change.currentPath].filter(path => path && (featureSlug === "*" || historyPathFeature(path) === featureSlug) && (documentType === "*" || historyPathDocument(path) === documentType))))];
      return `<button type="button" class="history-revision ${selected?.hash === revision.hash ? "selected" : ""}" data-history-revision="${escapeHtml(revision.hash)}" aria-pressed="${selected?.hash === revision.hash}"><span class="timeline-dot ${selected?.hash === revision.hash ? "current" : ""}"></span><span class="history-copy"><strong>${escapeHtml(revision.subject || "Untitled revision")}${revision.isMerge ? ` <span class="history-merge">MERGE</span>` : ""}</strong><small>${escapeHtml(revision.author)} · ${escapeHtml(Number.isFinite(Date.parse(revision.authoredAt)) ? new Date(revision.authoredAt).toLocaleDateString() : revision.authoredAt)}</small><span class="history-revision-paths">${visiblePaths.map(escapeHtml).join(" · ")}</span></span><code>${escapeHtml(revision.shortHash)}</code></button>`;
    }).join("")
    : `<div class="history-list-empty">No revisions match these filters.</div>`;
  return `<main class="page-content history-page">${intro}<div class="history-note">${icon("spark", 16)}<span>Only committed Spec Kit documents are shown. Code-only commits and uncommitted edits are excluded; the repository stays read-only.</span></div>${olderNotice}${historyFilterControls(project, history.revisions, featureSlug, documentType)}<div class="history-workspace"><section class="history-timeline" aria-label="Specification revision timeline"><div class="history-heading"><span>RECENT SPEC ACTIVITY</span><span class="subtle-tag">${escapeHtml(countText)}</span></div>${revisionList}</section>${renderSelectedRevision(selected, project, visibleChanges)}</div></main>`;
}

function historyPage() {
  return renderHistoryPage();
}

function pageBody() {
  switch (state.page) {
    case "features": return featuresPage();
    case "tasks": return renderTasksPage();
    case "reader": return featurePage();
    case "constitution": return constitutionPage();
    case "requirements": return requirementsPage();
    case "traceability": return renderTraceabilityPage();
    case "architecture": return architecturePage();
    case "history": return historyPage();
    default: return overviewPage();
  }
}

function render() {
  document.body.classList.toggle("dark", state.dark);
  app.innerHTML = `${sidebar()}<div class="app-main">${header()}${pageBody()}</div>${state.toast ? `<div class="toast">${icon("check", 16)}${escapeHtml(state.toast)}</div>` : ""}`;
  if (state.page === "reader" && state.sourceLine) {
    app.querySelector(`[data-source-line="${state.sourceLine}"].source-line-focus`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }
}

function allSearchItems() {
  const items = [];
  for (const feature of state.project.features) {
    items.push({ title: feature.name, detail: "Feature", featureSlug: feature.slug, page: "reader", doc: "spec" });
    for (const [doc, text] of Object.entries(feature.docs || {})) {
      for (const heading of text.matchAll(/^#{1,4}\s+(.+)$/gm)) items.push({ title: heading[1].trim(), detail: `${feature.name} · ${docLabels[doc] || doc}`, featureSlug: feature.slug, page: "reader", doc });
    }
  }
  for (const req of getRequirements()) items.push({ title: req.id, detail: `${req.feature} · ${req.description}`, featureSlug: req.featureSlug, page: "requirements", requirement: req.id });
  items.push({ title: "Project Constitution", detail: "Project principles", page: "constitution" });
  return items;
}

function updateSearchResults() {
  const input = document.querySelector("#global-search");
  const box = document.querySelector("#search-results");
  if (!input || !box) return;
  state.query = input.value;
  const q = input.value.trim().toLowerCase();
  if (!q) { box.classList.add("hidden"); return; }
  const results = allSearchItems().filter(item => `${item.title} ${item.detail}`.toLowerCase().includes(q)).slice(0, 7);
  box.innerHTML = results.length ? results.map((item, index) => `<button class="search-result" data-search-index="${index}"><span class="result-icon">${icon(item.page === "requirements" ? "requirements" : item.title === "Project Constitution" ? "constitution" : "file", 15)}</span><span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.detail)}</small></span>${icon("arrow", 13)}</button>`).join("") : `<div class="search-empty">No matches in this project.</div>`;
  box._results = results;
  box.classList.remove("hidden");
}

function openSearchResult(index) {
  const box = document.querySelector("#search-results");
  const item = box?._results?.[index];
  if (!item) return;
  state.page = item.page;
  if (item.featureSlug) state.featureSlug = item.featureSlug;
  if (item.doc) state.doc = item.doc;
  if (item.requirement) state.selectedRequirement = item.requirement;
  state.sourceLine = null;
  state.sourcePath = "";
  state.query = "";
  render();
}

function showToast(message) {
  state.toast = message;
  render();
  setTimeout(() => { if (state.toast === message) { state.toast = ""; render(); } }, 2800);
}

export async function parseProject(files) {
  const selected = [...files];
  if (!selected.length) return null;
  const firstPath = (selected[0].webkitRelativePath || selected[0].name || "Local project").replace(/\\/g, "/");
  const rootName = firstPath.split("/")[0] || "Local project";
  const markdownFiles = selected.filter(file => /\.md$/i.test(file.name || file.webkitRelativePath || ""));
  const projectFiles = await Promise.all(markdownFiles.map(async file => {
    const fullPath = (file.webkitRelativePath || file.name).replace(/\\/g, "/");
    const segments = fullPath.split("/");
    const relativePath = segments.length > 1 ? segments.slice(1).join("/") : fullPath;
    return {
      path: relativePath,
      content: await file.text(),
      ...(Number.isFinite(file.lastModified) ? { lastModified: file.lastModified } : {})
    };
  }));
  return parseProjectSnapshot({ name: rootName, files: projectFiles });
}

export function parseProjectSnapshot(snapshot) {
  const model = parseSpecKitProject({ name: snapshot.name, files: snapshot.files });
  return {
    ...model,
    ...(snapshot.history !== undefined ? { history: snapshot.history } : {}),
    source: model.features.length ? "Local Spec Kit project" : "Local Markdown project",
    features: model.features.map(feature => ({
      ...feature,
      updated: Number.isFinite(feature.lastModified) ? `File date ${new Date(feature.lastModified).toLocaleDateString()}` : "Current workspace"
    }))
  };
}

if (app) app.addEventListener("click", async event => {
  const target = event.target.closest("button, a, [data-action], [data-traceability-open]");
  if (!target) {
    if (event.target.classList.contains("modal-backdrop")) { state.selectedRequirement = null; render(); }
    return;
  }
  if (target.dataset.action === "open-folder") { folderInput.click(); return; }
  if (target.dataset.action === "theme") { state.dark = !state.dark; render(); return; }
  if (target.dataset.action === "about") { showToast("SpecLens turns local specs into a visual project guide."); return; }
  if (target.dataset.action === "close-requirement") { state.selectedRequirement = null; render(); return; }
  if (target.dataset.validationOpen) {
    if (openValidationLocation(target.dataset.validationFeature, target.dataset.validationPath, target.dataset.validationLine)) render();
    return;
  }
  if (target.dataset.traceabilityOpen) {
    if (openSourceLocation(target.dataset.traceabilityFeature, target.dataset.traceabilityPath, target.dataset.traceabilityLine)) render();
    return;
  }
  if (target.dataset.modelOpen) {
    if (openSourceLocation(target.dataset.modelFeature, target.dataset.modelPath, Number(target.dataset.modelLine))) render();
    return;
  }
  if (target.dataset.historyRevision) {
    state.historyRevisionHash = target.dataset.historyRevision;
    render();
    return;
  }
  if (target.dataset.historyConstitution) {
    state.page = "constitution";
    state.sourceLine = 1;
    state.sourcePath = state.project.constitution?.path || "";
    render();
    return;
  }
  if (target.dataset.historySource) {
    if (openSourceLocation(target.dataset.feature, target.dataset.historyPath, 1)) render();
    return;
  }
  if (target.dataset.taskOpen) {
    if (openSourceLocation(target.dataset.taskFeature, target.dataset.taskPath, Number(target.dataset.taskLine))) render();
    return;
  }
  if (target.dataset.storyOpen) {
    if (openSourceLocation(target.dataset.storyFeature, target.dataset.storyPath, Number(target.dataset.storyLine))) render();
    return;
  }
  if (target.dataset.apiOpen) {
    if (openSourceLocation(target.dataset.apiFeature, target.dataset.apiPath, Number(target.dataset.apiLine))) render();
    return;
  }
  if (target.dataset.traceabilityView) {
    state.traceabilityView = target.dataset.traceabilityView === "evidence" ? "evidence" : "map";
    render();
    return;
  }
  if (target.dataset.taskStatus) {
    state.taskCompletionFilter = ["all", "open", "complete"].includes(target.dataset.taskStatus) ? target.dataset.taskStatus : "all";
    render();
    return;
  }
  if (target.dataset.page) { state.page = target.dataset.page; state.query = ""; state.selectedRequirement = null; state.sourceLine = null; state.sourcePath = ""; render(); return; }
  if (target.dataset.feature || target.dataset.openFeature) {
    state.featureSlug = target.dataset.feature || target.dataset.openFeature;
    state.page = "reader";
    state.doc = target.dataset.doc || "spec";
    state.sourceLine = null;
    state.sourcePath = "";
    state.query = "";
    state.selectedRequirement = null;
    render();
    return;
  }
  if (target.dataset.doc) { state.doc = target.dataset.doc; state.sourceLine = null; state.sourcePath = ""; render(); return; }
  if (target.dataset.filter) { state.requirementFilter = target.dataset.filter; render(); return; }
  if (target.dataset.requirement) { state.selectedRequirement = target.dataset.requirement; render(); return; }
  if (target.dataset.searchIndex !== undefined) { openSearchResult(Number(target.dataset.searchIndex)); }
});

if (app) app.addEventListener("input", event => {
  if (event.target.id === "global-search") updateSearchResults();
  if (event.target.id === "requirement-search") {
    state.query = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const input = document.querySelector("#requirement-search");
    input?.focus(); input?.setSelectionRange(cursor, cursor);
  }
});

if (app) app.addEventListener("change", event => {
  if (event.target.matches("[data-traceability-scope]")) {
    state.traceabilityFeature = event.target.value;
    render();
  }
  if (event.target.matches("[data-model-scope]")) {
    state.architectureFeature = event.target.value;
    render();
  }
  if (event.target.matches("[data-task-feature]")) {
    state.taskFeatureScope = event.target.value;
    render();
  }
  if (event.target.matches("[data-history-feature]")) {
    state.historyFeature = event.target.value;
    state.historyRevisionHash = "";
    render();
  }
  if (event.target.matches("[data-history-document]")) {
    state.historyDocument = event.target.value;
    state.historyRevisionHash = "";
    render();
  }
});

if (app) app.addEventListener("keydown", event => {
  const graphEdge = event.target.closest?.("[data-traceability-edge]");
  if (graphEdge && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    if (openSourceLocation(graphEdge.dataset.traceabilityFeature, graphEdge.dataset.traceabilityPath, graphEdge.dataset.traceabilityLine)) render();
    return;
  }
  if (event.target.id === "global-search" && event.key === "Enter") {
    const first = document.querySelector("#search-results .search-result");
    if (first) openSearchResult(0);
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#global-search")?.focus();
  }
  if (event.key === "Escape" && state.selectedRequirement) { state.selectedRequirement = null; render(); }
});

if (folderInput) folderInput.addEventListener("change", async event => {
  const project = await parseProject(event.target.files);
  if (!project) return;
  if (!project.features.length) {
    showToast("No specs/<feature>/spec.md files found. Showing the example project.");
    return;
  }
  state.project = project;
  state.page = "overview";
  state.featureSlug = project.features[0].slug;
  state.traceabilityFeature = project.features[0].slug;
  state.architectureFeature = project.features.find(feature => feature.docs?.["data-model"])?.slug || project.features[0].slug;
  state.taskFeatureScope = "*";
  state.taskCompletionFilter = "all";
  state.historyFeature = "*";
  state.historyDocument = "*";
  state.historyRevisionHash = "";
  state.traceabilityView = "map";
  state.doc = "spec";
  state.sourceLine = null;
  state.sourcePath = "";
  state.query = "";
  state.selectedRequirement = null;
  render();
  showToast(`Loaded ${project.features.length} feature${project.features.length === 1 ? "" : "s"} from ${project.name}.`);
  event.target.value = "";
});

if (app) render();
