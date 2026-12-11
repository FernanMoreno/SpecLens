import { docLabels } from "./document-labels.js";
import { extractApiOperations, extractMermaidDiagrams, extractTraceabilityLinks, parseSpecKitProject, validateSpecKitProject } from "./packages/core/index.js";
import { inferExtensionDefinitions, isSupportedExtensionTextPath, parseExtensionDefinitions, parseInstalledExtensions } from "./packages/core/extensions.js";
import { isRecognizedSpecKitPath, readProjectSnapshot } from "./project-data.js";

const app = globalThis.document?.querySelector("#app") || null;
const folderInput = globalThis.document?.querySelector("#folder-input") || null;
const serverEditApiEnabled = globalThis.document?.querySelector('meta[name="speclens-edit-api"]')?.content === "enabled";
let activeProjectWriteMode = serverEditApiEnabled ? "server" : "readonly";
let editApiEnabled = activeProjectWriteMode !== "readonly";
let projectDirectoryHandle = null;
let projectFileHandles = new Map();
let loadedSnapshot = null;

export const state = {
  project: createInitialProject(),
  page: "overview",
  featureSlug: "",
  doc: "spec",
  traceabilityFeature: "*",
  traceabilityView: "map",
  diagramFeature: "*",
  selectedDiagramId: "",
  taskFeatureScope: "*",
  taskCompletionFilter: "all",
  userStoryFeatureScope: "*",
  clarificationFeatureScope: "*",
  checklistFeatureScope: "*",
  contractFeatureScope: "*",
  extensionScope: "",
  historyFeature: "*",
  historyDocument: "*",
  historyRevisionHash: "",
  query: "",
  requirementFilter: "All",
  requirementPage: 0,
  selectedRequirement: null,
  sourceLine: null,
  sourcePath: "",
  editorPath: "",
  editorOriginal: "",
  editorValue: "",
  editorLine: null,
  editorPlainText: false,
  editorError: "",
  editorSaving: false,
  editorNeedsFocus: false,
  editorReturnPage: "",
  editorReturnFeature: "",
  editorReturnDoc: "",
  sourceReturnPage: "",
  aboutOpen: false,
  dark: false,
  toast: "",
  errorNotice: null
};

function createInitialProject() {
  const snapshot = readProjectSnapshot();
  loadedSnapshot = snapshot;
  if (snapshot) return parseProjectSnapshot(snapshot);
  return {
    ...parseSpecKitProject({ name: "No project selected", files: [] }),
    source: "No project loaded"
  };
}

const icons = {
  overview: '<path d="M3 3h7v8H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 15h7v6H3z"/>',
  constitution: '<path d="M12 3 4 7v5c0 5 3.4 8 8 9 4.6-1 8-4 8-9V7l-8-4Z"/><path d="m9 12 2 2 4-4"/>',
  features: '<path d="M4 5h16M4 12h16M4 19h16"/><circle cx="7" cy="5" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="10" cy="19" r="2"/>',
  kpis: '<path d="M4 19V5m0 14h17"/><path d="m7 15 4-4 3 2 6-7"/><circle cx="20" cy="6" r="1.5"/>',
  traceability: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="m8.6 10.7 6.8-3.4M8.6 13.3l6.8 3.4"/>',
  requirements: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
  architecture: '<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/><rect x="14" y="3" width="7" height="6" rx="1"/><path d="M6.5 9v4h11V9M17.5 13v2"/>',
  history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  workflow: '<path d="M5 4h14M5 12h14M5 20h14"/><circle cx="5" cy="4" r="2"/><circle cx="19" cy="12" r="2"/><circle cx="5" cy="20" r="2"/>',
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

function parseMarkdownHeadings(markdown = "") {
  const headings = [];
  const lines = String(markdown).replace(/\r/g, "").split("\n");
  let fence = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (fence) {
      const closing = line.match(/^ {0,3}(`+|~+)\s*$/);
      if (closing && closing[1][0] === fence.character && closing[1].length >= fence.length) fence = null;
      continue;
    }

    const opening = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (opening && !(opening[1][0] === "`" && opening[2].includes("`"))) {
      fence = { character: opening[1][0], length: opening[1].length };
      continue;
    }

    const match = line.match(/^ {0,3}(#{1,4})[\t ]+(.+?)\s*$/);
    if (!match) continue;
    const title = match[2].replace(/[\t ]+#+[\t ]*$/, "").trim();
    const baseId = slugify(title) || "section";
    headings.push({ line: index + 1, level: match[1].length, title, baseId });
  }

  return headings;
}

export function extractMarkdownHeadings(markdown = "", idOverrides = new Map()) {
  const usedIds = new Set();
  return parseMarkdownHeadings(markdown).map(({ baseId, ...heading }) => {
    const overriddenId = idOverrides.get(heading.line);
    const base = slugify(overriddenId || baseId) || "section";
    let id = base;
    let suffix = 2;
    while (usedIds.has(id)) id = `${base}-${suffix++}`;
    usedIds.add(id);
    return { ...heading, id };
  });
}

function storySourceButton(story, line, label, featureSlug = "") {
  const source = story.source || {};
  const targetFeature = story.featureSlug || featureSlug;
  if (!line || !source.path || !targetFeature) return "";
  return `<button type="button" class="story-source-button" data-story-open="true" data-story-feature="${escapeHtml(targetFeature)}" data-story-path="${escapeHtml(source.path)}" data-story-line="${Number(line)}" aria-label="Open ${escapeHtml(source.path)} at line ${Number(line)}">${escapeHtml(label)}</button>`;
}

function apiOperationSourceButton(operation, featureSlug = "") {
  const source = operation.source || {};
  const line = Number(source.line);
  const targetFeature = operation.featureSlug || featureSlug;
  if (!line || !source.path || !targetFeature) return "";
  return `<button class="api-source-button" data-api-open="true" data-api-feature="${escapeHtml(targetFeature)}" data-api-path="${escapeHtml(source.path)}" data-api-line="${line}">Open line ${line}</button>`;
}

function renderApiOperationCard(operation, { focusLine = null, featureSlug = "", headingId = null, headingIds = null } = {}) {
  const source = operation.source || {};
  const line = Number(source.line);
  const focused = focusLine === line;
  const title = String(operation.title || "").trim();
  const articleId = headingId || slugify(`${operation.method || ""} ${operation.path || ""} ${title}`);
  const cardClass = `api-operation-card${focused ? " source-line-focus" : ""}`;
  const cardFocus = focused ? ' tabindex="-1" aria-current="location"' : "";
  const body = operation.body
    ? renderMarkdown(operation.body, { focusLine, lineOffset: line, featureSlug, headingIds })
    : `<p class="api-operation-empty">No additional operation details are written in the source.</p>`;
  return `<article id="${articleId}" class="${cardClass}" data-source-line="${line}"${cardFocus}><div class="api-operation-top"><span class="api-operation-label">API OPERATION</span><span class="api-method">${escapeHtml(operation.method || "")}</span><code class="api-path">${escapeHtml(operation.path || "")}</code>${apiOperationSourceButton(operation, featureSlug)}</div>${title ? `<h3>${escapeHtml(title)}</h3>` : ""}<div class="api-operation-body">${body}</div></article>`;
}

function renderSourceText(text = "", focusLine = null) {
  const lines = String(text).replace(/\r/g, "").split("\n");
  const content = lines.map((line, index) => {
    const sourceLine = index + 1;
    const focused = focusLine === sourceLine;
    return `<span data-source-line="${sourceLine}"${focused ? ' class="source-line-focus" tabindex="-1" aria-current="location"' : ""}>${escapeHtml(line)}</span>`;
  }).join("\n");
  return `<pre class="source-text-reader"><code>${content}</code></pre>`;
}

function renderUserStoryCard(story, { focusLine = null, featureSlug = "", showSourceLinks = true, collapseAcceptance = false, compactSummary = false, headingId = null, headingIds = null } = {}) {
  const source = story.source || {};
  const line = Number(source.line);
  const heading = String(story.sourceHeading || "").replace(/^\s*#{1,6}\s+/, "").replace(/\s+#+\s*$/, "");
  const articleId = headingId || slugify(heading || story.title || story.id || "user-story");
  const focused = focusLine === line;
  const cardClass = `user-story-card${focused ? " source-line-focus" : ""}`;
  const cardFocus = focused ? ' tabindex="-1" aria-current="location"' : "";
  const priority = story.priority ? `<span class="story-priority">${escapeHtml(story.priority)} · ${story.priority === "P1" ? "High priority" : story.priority === "P2" ? "Medium priority" : "Priority"}</span>` : "";
  const narrative = story.narrative
    ? renderMarkdown(story.narrative, { focusLine, lineOffset: Math.max(0, Number(story.narrativeStartLine || line + 1) - 1), headingIds })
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
        const meaning = { given: "Starting context", when: "Action or event", then: "Expected result" }[kind];
        return `<div class="scenario-step${stepFocused ? " source-line-focus" : ""}" data-source-line="${stepLine}"><span class="scenario-step-label"><strong>${kind.toUpperCase()}</strong><small>${meaning}</small></span><span class="scenario-step-text">${inlineMarkdown(step.text || "")}</span></div>`;
      }).join("");
      const scenarioLine = Number(scenario.source?.line);
      const scenarioFocused = focusLine === scenarioLine;
      const sourceControl = showSourceLinks
        ? storySourceButton(story, scenarioLine, `View source · line ${scenarioLine}`, featureSlug)
        : scenarioLine ? `<span class="story-source-location">Source · line ${scenarioLine}</span>` : "";
      return `<article class="acceptance-scenario${scenarioFocused ? " source-line-focus" : ""}" data-source-line="${scenarioLine}"${scenarioFocused ? ' tabindex="-1" aria-current="location"' : ""}><div class="scenario-heading"><span>SCENARIO ${String(scenario.index).padStart(2, "0")}</span>${sourceControl}</div><div class="scenario-steps">${stepMarkup}</div></article>`;
    }).join("")
    : `<p class="story-no-scenarios">${story.acceptanceStartLine ? "No complete Given/When/Then scenario was detected in the source." : "No acceptance section is present in the source."}</p>`;
  const noteContent = notes.map(note => {
    const noteLine = Number(note.source?.line);
    const noteFocused = focusLine === noteLine;
    const sourceControl = showSourceLinks
      ? storySourceButton(story, noteLine, `Go to line ${noteLine}`, featureSlug)
      : noteLine ? `<span class="story-source-location">Source · line ${noteLine}</span>` : "";
    return `<div class="story-acceptance-note${noteFocused ? " source-line-focus" : ""}" data-source-line="${noteLine}"><span>${inlineMarkdown(note.text || "")}</span>${sourceControl}</div>`;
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
  const acceptanceSection = `<section class="story-acceptance"><div class="story-section-heading${acceptanceFocused ? " source-line-focus" : ""}"${acceptanceLine ? ` data-source-line="${acceptanceLine}"` : ""}><span>${escapeHtml(acceptanceTitle)}</span></div>${scenarioContent}${noteContent ? `<div class="story-acceptance-notes"><span class="story-notes-label">Unstructured source text</span>${noteContent}</div>` : ""}</section>`;
  const otherContent = story.otherContent
    ? `<section class="story-other-content">${renderMarkdown(story.otherContent, { focusLine, lineOffset: Math.max(0, Number(story.otherContentStartLine || line + 1) - 1), headingIds })}</section>`
    : "";
  const storyDetails = collapseAcceptance
    ? `<details class="story-explorer-details"${focusLine && focusLine > line && focusLine <= Number(story.endLine || 0) ? " open" : ""}><summary><span>Acceptance scenarios</span><small>${scenarios.length}</small>${icon("chevron", 15)}</summary>${acceptanceSection}${requirementSection}${otherContent}</details>`
    : `${acceptanceSection}${requirementSection}${otherContent}`;
  const fullCard = `<article class="${cardClass}" data-source-line="${line}"${cardFocus}><div class="story-card-top"><div class="story-card-identity"><span class="story-card-kind">USER STORY · ${escapeHtml(story.id || "")}</span><span class="story-generated-label">Generated ID</span>${priority}</div><div class="story-card-actions">${showSourceLinks ? storySourceButton(story, line, "View source", featureSlug) : ""}${editSourceControl(source.path, line, "Edit story")}</div></div><h3 id="${articleId}">${escapeHtml(story.title || "Untitled story")}</h3><div class="story-narrative">${narrative}</div>${storyDetails}</article>`;
  if (!compactSummary) return fullCard;

  const excerpt = String(story.narrative || "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_~#>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const shortExcerpt = excerpt.length > 180 ? `${excerpt.slice(0, 177).trimEnd()}…` : excerpt;
  const summaryPriority = story.priority
    ? `<span class="story-explorer-priority">${escapeHtml(story.priority)}</span>`
    : "";
  const summaryExcerpt = shortExcerpt
    ? `<span class="story-explorer-summary-excerpt">${escapeHtml(shortExcerpt)}</span>`
    : `<span class="story-explorer-summary-excerpt empty">No story description</span>`;
  const disclosureOpen = focusLine && focusLine >= line && focusLine <= Number(story.endLine || line);
  return `<details class="story-explorer-disclosure" data-source-line="${line}"${disclosureOpen ? " open" : ""}><summary><span class="story-explorer-summary-copy"><span class="story-explorer-summary-meta"><span class="story-card-kind">USER STORY · ${escapeHtml(story.id || "")}</span>${summaryPriority}</span><span class="story-explorer-summary-title">${escapeHtml(story.title || "Untitled story")}</span>${summaryExcerpt}</span><span class="story-explorer-summary-side"><span>${scenarios.length} ${scenarios.length === 1 ? "scenario" : "scenarios"}</span>${icon("chevron", 16)}</span></summary>${fullCard}</details>`;
}

export function renderMarkdown(markdown = "", { focusLine = null, lineOffset = 0, stories = [], apiOperations = [], featureSlug = "", showStorySourceLinks = true, headingIds = null } = {}) {
  const lines = markdown.replace(/\r/g, "").split("\n");
  const out = [];
  const resolvedHeadingIds = headingIds || new Map(extractMarkdownHeadings(markdown).map(heading => [lineOffset + heading.line, heading.id]));
  const storiesByLine = new Map((stories || []).map(story => [Number(story.source?.line), story]));
  const apiOperationsByLine = new Map((apiOperations || []).map(operation => [Number(operation.source?.line), operation]));
  let paragraph = [];
  let listType = "";
  let listClass = "";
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
    listClass = "";
  };
  const renderCode = () => {
    const content = code.lines.map(({ text, index }) => `<span ${sourceAttributes(index)}>${escapeHtml(text)}</span>`).join("\n");
    out.push(`<pre ${sourceAttributes(code.openingIndex)}><code>${content}</code></pre>`);
  };

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    const sourceLine = lineOffset + lineIndex + 1;
    const headingId = resolvedHeadingIds.get(sourceLine) || null;
    const story = !code ? storiesByLine.get(sourceLine) : null;
    if (story) {
      flushParagraph(); closeList();
      out.push(renderUserStoryCard(story, { focusLine, featureSlug, showSourceLinks: showStorySourceLinks, headingId, headingIds: resolvedHeadingIds }));
      lineIndex = Math.min(lines.length - 1, Number(story.endLine || lineOffset + lineIndex + 1) - lineOffset - 1);
      continue;
    }
    const apiOperation = !code ? apiOperationsByLine.get(sourceLine) : null;
    if (apiOperation) {
      flushParagraph(); closeList();
      out.push(renderApiOperationCard(apiOperation, { focusLine, featureSlug, headingId, headingIds: resolvedHeadingIds }));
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
    const heading = line.match(/^ {0,3}(#{1,4})[\t ]+(.+)$/);
    if (heading) {
      flushParagraph(); closeList();
      const level = Math.min(heading[1].length + 1, 5);
      const title = heading[2].replace(/[\t ]+#+[\t ]*$/, "").trim();
      const id = headingId || slugify(title) || "section";
      out.push(`<h${level} id="${escapeHtml(id)}" ${sourceAttributes(lineIndex)}>${inlineMarkdown(title)}</h${level}>`);
      continue;
    }
    const item = line.match(/^\s*[-*+]\s+(?:\[([ xX])\]\s+)?(.*)$/);
    if (item) {
      flushParagraph();
      const requirement = !item[1] && item[2].match(/^(?:\*\*)?((?:NFR|FR|REQ)[-_]?\d+)(?:\*\*)?\s*[:–—-]\s*(.+)$/i);
      const nextListClass = requirement ? "markdown-requirement-list" : "";
      if (listType !== "ul" || listClass !== nextListClass) {
        closeList();
        out.push(`<ul${nextListClass ? ` class="${nextListClass}"` : ""}>`);
        listType = "ul";
        listClass = nextListClass;
      }
      const checked = item[1] ? item[1].toLowerCase() === "x" : null;
      const classes = checked === null ? "" : `task-item${checked ? " done" : ""}`;
      if (requirement) {
        const nonFunctional = requirement[1].toUpperCase().startsWith("NFR");
        out.push(`<li ${sourceAttributes(lineIndex, `markdown-requirement-row${nonFunctional ? " nonfunctional" : ""}`)}><code class="markdown-requirement-id">${escapeHtml(requirement[1])}</code><span class="markdown-requirement-description">${inlineMarkdown(requirement[2])}</span></li>`);
      } else {
        out.push(`<li ${sourceAttributes(lineIndex, classes)}><span>${checked === null ? "" : `<span class="task-check">${checked ? icon("check", 12) : ""}</span>`}</span><span>${inlineMarkdown(item[2])}</span></li>`);
      }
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
  { type: "userStory", label: "User stories" },
  { type: "task", label: "Tasks" },
  { type: "requirement", label: "Requirements" }
];
const GRAPH_NODE_WIDTH = 340;
const GRAPH_NODE_HEIGHT = 112;
const GRAPH_ROW_GAP = 126;
const GRAPH_COLUMN_GAP = 92;
const GRAPH_MIN_NODE_WIDTH = 220;

function graphNodeKey(node) {
  return [node.type, node.featureSlug, node.source.path, node.source.line].join("|");
}

function traceabilityAvailableWidth() {
  const main = globalThis.document?.querySelector(".app-main");
  const mainWidth = main?.clientWidth || globalThis.innerWidth || 1260;
  if (!main || !globalThis.document?.createElement || !globalThis.getComputedStyle) {
    return Math.max(320, Math.min(mainWidth, 1480) - 2);
  }

  const probe = document.createElement("main");
  probe.className = "page-content traceability-page";
  probe.style.cssText = "height:0;padding-top:0;padding-bottom:0;visibility:hidden;pointer-events:none";
  main.append(probe);
  const style = getComputedStyle(probe);
  const pageWidth = probe.clientWidth || mainWidth;
  const padding = (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0);
  probe.remove();
  return Math.max(320, pageWidth - padding - 2);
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
  const columns = TRACEABILITY_COLUMNS
    .filter(column => [...nodesByKey.values()].some(node => node.type === column.type))
    .map(column => ({ ...column }));
  const taskColumnExists = columns.some(column => column.type === "task");
  const taskNodeCount = [...nodesByKey.values()].filter(node => node.type === "task").length;
  const routedStoryRequirementCount = taskColumnExists
    ? edgeEndpoints.filter(({ link }) => link.from.type === "userStory" && link.to.type === "requirement").length
    : 0;
  const extraRouteLaneCount = Math.max(0, routedStoryRequirementCount - (taskNodeCount + 1));
  const graphTop = 82 + extraRouteLaneCount * 16;
  const availableWidth = traceabilityAvailableWidth();
  const columnGap = columns.length > 1
    ? Math.min(64, Math.max(44, Math.floor(availableWidth / 18)))
    : GRAPH_COLUMN_GAP;
  const minimumNodeWidth = Math.min(GRAPH_MIN_NODE_WIDTH, Math.max(160, Math.floor((availableWidth - 56 - (columns.length - 1) * columnGap) / Math.max(columns.length, 1))));
  const nodeWidth = columns.length
    ? Math.max(minimumNodeWidth, Math.min(GRAPH_NODE_WIDTH, Math.floor((availableWidth - 56 - (columns.length - 1) * columnGap) / columns.length)))
    : GRAPH_NODE_WIDTH;
  columns.forEach((column, index) => {
    column.x = columns.length === 1
      ? Math.max(28, Math.round((availableWidth - nodeWidth) / 2))
      : 28 + index * (nodeWidth + columnGap);
  });
  for (const column of columns) {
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
      y: graphTop + index * GRAPH_ROW_GAP,
      width: nodeWidth,
      unlinked: node.type === "requirement" && !linkedRequirements.has(node.key)
    }));
  }

  const positionedNodes = new Map(nodes.map(node => [node.key, node]));
  const taskColumn = columns.find(column => column.type === "task");
  const taskNodes = nodes.filter(node => node.type === "task").sort((left, right) => left.y - right.y);
  const edgePortOffsets = new Map();
  for (const [endpointField, keyField] of [["fromOffset", "fromKey"], ["toOffset", "toKey"]]) {
    const groups = new Map();
    for (const endpoint of edgeEndpoints) {
      const group = groups.get(endpoint[keyField]) || [];
      group.push(endpoint);
      groups.set(endpoint[keyField], group);
    }
    for (const group of groups.values()) {
      const spread = Math.min(GRAPH_NODE_HEIGHT - 32, Math.max(0, (group.length - 1) * 10));
      const step = group.length > 1 ? spread / (group.length - 1) : 0;
      group.forEach((endpoint, index) => {
        const offsets = edgePortOffsets.get(endpoint) || {};
        offsets[endpointField] = -spread / 2 + index * step;
        edgePortOffsets.set(endpoint, offsets);
      });
    }
  }
  const storyRequirementLanes = taskNodes.length
    ? [
      ...Array.from({ length: extraRouteLaneCount }, (_, index) => taskNodes[0].y - 10 - extraRouteLaneCount * 16 + index * 16),
      taskNodes[0].y - 10,
      ...taskNodes.slice(0, -1).map((node, index) => (node.y + GRAPH_NODE_HEIGHT + taskNodes[index + 1].y) / 2),
      taskNodes.at(-1).y + GRAPH_NODE_HEIGHT + 10
    ]
    : [];
  let storyRequirementRouteIndex = 0;
  const edges = edgeEndpoints.map(endpoint => {
    const { link, fromKey, toKey } = endpoint;
    const from = positionedNodes.get(fromKey);
    const to = positionedNodes.get(toKey);
    const offsets = edgePortOffsets.get(endpoint) || {};
    const startX = from.x + nodeWidth;
    const startY = from.y + GRAPH_NODE_HEIGHT / 2 + (offsets.fromOffset || 0);
    const endX = to.x;
    const endY = to.y + GRAPH_NODE_HEIGHT / 2 + (offsets.toOffset || 0);
    const curve = Math.max(12, (endX - startX) * 0.46);
    let path = `M ${startX} ${startY} C ${startX + curve} ${startY}, ${endX - curve} ${endY}, ${endX} ${endY}`;
    let labelPosition = null;
    let route = "direct";

    if (from.type === "userStory" && to.type === "requirement") {
      if (taskColumn && taskNodes.length) {
        const taskRight = taskColumn.x + nodeWidth;
        const laneY = storyRequirementLanes[storyRequirementRouteIndex] ?? (taskNodes[0].y - 10);
        storyRequirementRouteIndex += 1;
        const columnGap = Math.max(0, taskColumn.x - startX);
        const clearance = Math.min(12, Math.max(6, Math.floor(columnGap / 3)));
        const entryX = taskColumn.x - clearance;
        const exitX = taskRight + clearance;
        const exitCurveX = Math.min(endX - 2, exitX + Math.min(6, clearance - 2));
        path = `M ${startX} ${startY} L ${entryX} ${startY} Q ${entryX} ${startY} ${entryX} ${laneY} L ${exitX} ${laneY} Q ${exitX} ${endY} ${exitCurveX} ${endY} L ${endX} ${endY}`;
        labelPosition = { x: (taskColumn.x + taskRight) / 2, y: laneY < taskNodes[0].y ? laneY - 6 : laneY + 4 };
        route = "taskGutter";
      }
    }

    return {
      key: link.id,
      link,
      from,
      to,
      featureSlug: link.featureSlug,
      identifier: link.identifier,
      source: link.source,
      nodeWidth,
      startY,
      endY,
      path,
      labelPosition,
      route
    };
  });

  const width = columns.length
    ? Math.max(columns.length === 1 ? availableWidth : 0, columns.at(-1).x + nodeWidth + 28)
    : 0;
  const height = Math.max(300, graphTop + maxRows * GRAPH_ROW_GAP + 24);
  return { featureSlug, width, height, nodeWidth, nodeHeight: GRAPH_NODE_HEIGHT, columns, nodes, edges };
}

export function openSourceLocation(featureSlug, path, line) {
  const feature = state.project.features.find(candidate => candidate.slug === featureSlug);
  const document = feature?.documents?.find(candidate => candidate.path === path);
  const sourceLine = Number(line);
  if (!Number.isInteger(sourceLine) || sourceLine < 1) {
    showToast("This source link does not include a valid line number.");
    return false;
  }
  if (!document) {
    if (!sourceFile(path)) {
      showToast(`Could not find ${path || "that source file"} in the loaded project. Restart the preview to reload the project files.`);
      return false;
    }
    state.sourceReturnPage = state.page;
    state.page = "source";
    state.sourceLine = sourceLine;
    state.sourcePath = path;
    state.query = "";
    state.selectedRequirement = null;
    return true;
  }

  state.featureSlug = feature.slug;
  state.doc = document.type === "contract" || document.type === "checklist" ? document.path : document.type;
  state.page = "reader";
  state.sourceLine = sourceLine;
  state.sourcePath = document.path;
  state.query = "";
  state.selectedRequirement = null;
  return true;
}

function openRawSourceLocation(featureSlug, path, line) {
  const sourceLine = Number(line);
  if (!Number.isInteger(sourceLine) || sourceLine < 1) {
    showToast("This source link does not include a valid line number.");
    return false;
  }
  if (!sourceFile(path)) {
    showToast(`Could not find ${path || "that source file"} in the loaded project. Restart the preview to reload the project files.`);
    return false;
  }

  state.sourceReturnPage = state.page;
  state.page = "source";
  state.sourceLine = sourceLine;
  state.sourcePath = path;
  state.featureSlug = featureSlug || state.featureSlug;
  state.query = "";
  state.selectedRequirement = null;
  return true;
}

function editorHasChanges() {
  return Boolean(state.editorPath) && state.editorValue !== state.editorOriginal;
}

function clearSourceEditor() {
  state.editorPath = "";
  state.editorOriginal = "";
  state.editorValue = "";
  state.editorLine = null;
  state.editorPlainText = false;
  state.editorError = "";
  state.editorSaving = false;
  state.editorNeedsFocus = false;
  state.editorReturnPage = "";
  state.editorReturnFeature = "";
  state.editorReturnDoc = "";
}

function restoreSourceEditorReturn() {
  const { editorReturnPage, editorReturnFeature, editorReturnDoc } = state;
  clearSourceEditor();
  if (editorReturnPage) state.page = editorReturnPage;
  if (editorReturnFeature) state.featureSlug = editorReturnFeature;
  if (editorReturnDoc) state.doc = editorReturnDoc;
}

function sourceFile(path) {
  return loadedSnapshot?.files?.find(file => file.path === path) || null;
}

function openSourceEditor(path, line = null) {
  if (!editApiEnabled) {
    showToast("Open a project with write access to edit its documents.");
    return false;
  }
  if (!isRecognizedSpecKitPath(path, loadedSnapshot?.extensions || [])) return false;
  const file = sourceFile(path);
  if (!file) {
    showToast("This source is not part of the project snapshot. Restart the preview from the project folder.");
    return false;
  }

  const feature = state.project.features.find(candidate => candidate.documents?.some(document => document.path === path));
  const document = feature?.documents?.find(candidate => candidate.path === path);
  state.editorReturnPage = state.page;
  state.editorReturnFeature = state.featureSlug;
  state.editorReturnDoc = state.doc;
  state.editorPath = path;
  state.editorOriginal = file.content;
  state.editorValue = file.content;
  state.editorLine = Number.isInteger(Number(line)) && Number(line) > 0 ? Number(line) : null;
  state.editorPlainText = !/\.md$/i.test(path);
  state.editorError = "";
  state.editorSaving = false;
  state.editorNeedsFocus = true;
  state.sourcePath = path;
  state.sourceLine = null;
  state.page = path === state.project.constitution?.path || path === "constitution.md" || path === ".specify/memory/constitution.md"
    ? "constitution"
    : feature ? "reader" : "source";
  if (feature) {
    state.featureSlug = feature.slug;
    state.doc = document?.type === "contract" || document?.type === "checklist" ? path : document?.type || "spec";
  }
  state.query = "";
  state.selectedRequirement = null;
  return true;
}

async function saveProjectDocument(path, content, expectedContent) {
  if (activeProjectWriteMode === "browser" && projectDirectoryHandle) {
    const fileHandle = projectFileHandles.get(path);
    if (!fileHandle) throw new Error("This file is no longer available. Reopen the project folder before saving.");
    const currentFile = await fileHandle.getFile();
    if (await currentFile.text() !== expectedContent) {
      throw new Error("This file changed outside SpecLens. Reopen the project to load the latest version before saving.");
    }
    const writable = await fileHandle.createWritable();
    try {
      await writable.write(content);
      await writable.close();
    } catch (error) {
      if (typeof writable.abort === "function") {
        try { await writable.abort(); } catch {}
      }
      throw error;
    }
    return (await fileHandle.getFile()).lastModified;
  }

  if (activeProjectWriteMode !== "server" || !serverEditApiEnabled) {
    throw new Error("This project is read-only. Open it with folder write access before saving.");
  }
  const response = await fetch("/api/documents/save", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, content, expectedContent })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `The document could not be saved (HTTP ${response.status}).`);
  return result.lastModified;
}

async function saveSourceEditor() {
  if (!state.editorPath || !editorHasChanges() || state.editorSaving) return;
  if (!editApiEnabled) {
      state.editorError = "Open the project folder with write access before saving.";
    render();
    return;
  }

  const path = state.editorPath;
  const original = state.editorOriginal;
  const content = state.editorValue;
  state.editorError = "";
  state.editorSaving = true;
  const saveButton = app?.querySelector('[data-action="save-source"]');
  if (saveButton) saveButton.disabled = true;
  const cancelButton = app?.querySelector('[data-action="cancel-source"]');
  if (cancelButton) cancelButton.disabled = true;
  const textarea = app?.querySelector("#source-editor");
  if (textarea) textarea.disabled = true;
  const status = app?.querySelector("#source-editor-status");
  if (status) {
    status.textContent = "Saving…";
    status.classList.add("saving");
    status.classList.remove("dirty", "saved");
  }

  try {
    const lastModified = await saveProjectDocument(path, content, original);

    const existingIndex = loadedSnapshot?.files?.findIndex(file => file.path === path) ?? -1;
    if (existingIndex < 0) {
      state.editorSaving = false;
      state.editorError = "The project snapshot no longer contains this document. Restart the preview to reload the project.";
      render();
      return;
    }
    const files = [...loadedSnapshot.files];
    files[existingIndex] = { ...files[existingIndex], content, lastModified };
    loadedSnapshot = { ...loadedSnapshot, files };
    state.project = parseProjectSnapshot(loadedSnapshot);
    state.editorSaving = false;
    state.editorOriginal = content;
    if (state.editorValue === content) state.editorError = "";
    render();
    showToast(`Saved ${path} to the project.`);
  } catch (error) {
    state.editorSaving = false;
    state.editorError = error.message || "Could not save this document to the project.";
    render();
  }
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

export function getProjectKpiSummary(project = state.project) {
  const features = project?.features || [];
  const requirements = project?.requirements || [];
  const tasks = project?.tasks || [];
  const checklists = project?.checklists || [];
  const linkedRequirementKeys = new Set(
    extractTraceabilityLinks(project)
      .filter(link => link.to.type === "requirement")
      .map(link => `${link.featureSlug}:${String(link.to.id || link.identifier).toUpperCase().replace(/[-_]/g, "")}`)
  );
  const isRequirementLinked = requirement => linkedRequirementKeys.has(
    `${requirement.featureSlug}:${String(requirement.id).toUpperCase().replace(/[-_]/g, "")}`
  );
  const checklistItems = checklists.flatMap(checklist => checklist.items || []);
  const taskStats = getTaskStats(project);
  const linkedRequirements = requirements.filter(isRequirementLinked);
  const featuresWithSpec = features.filter(feature =>
    (feature.documents || []).some(document => document.type === "spec") || Boolean(feature.docs?.spec)
  );

  return {
    tasks: taskStats,
    requirements: { total: requirements.length, linked: linkedRequirements.length },
    checklists: {
      total: checklistItems.length,
      checked: checklistItems.filter(item => item.checked).length,
      files: checklists.length
    },
    specifications: { total: features.length, present: featuresWithSpec.length },
    features: features.map(feature => {
      const featureTasks = tasks.filter(task => task.featureSlug === feature.slug);
      const featureRequirements = requirements.filter(requirement => requirement.featureSlug === feature.slug);
      const featureChecklists = checklists.filter(checklist => checklist.featureSlug === feature.slug);
      const featureItems = featureChecklists.flatMap(checklist => checklist.items || []);
      return {
        ...feature,
        hasSpec: (feature.documents || []).some(document => document.type === "spec") || Boolean(feature.docs?.spec),
        tasks: {
          total: featureTasks.length,
          done: featureTasks.filter(task => task.completed).length
        },
        requirements: {
          total: featureRequirements.length,
          linked: featureRequirements.filter(isRequirementLinked).length
        },
        checklists: {
          files: featureChecklists.length,
          total: featureItems.length,
          checked: featureItems.filter(item => item.checked).length
        }
      };
    })
  };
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
    ? `<div class="task-row-actions"><button type="button" class="task-source-button" data-task-open="true" data-task-feature="${escapeHtml(feature.slug)}" data-task-path="${escapeHtml(source.path)}" data-task-line="${line}" aria-label="Open source for ${escapeHtml(description)} in ${escapeHtml(feature.name)}, line ${line}">Open line ${line} ${icon("arrow", 13)}</button>${editSourceControl(source.path, line, "Edit task source")}</div>`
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
      const openByDefault = scope === feature.slug;
      return `<details class="task-feature-group"${openByDefault ? " open" : ""}><summary class="task-feature-heading"><div><span class="task-feature-kicker">${escapeHtml(feature.id || "FEATURE")}</span><h2>${escapeHtml(feature.name)}</h2></div><small>${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}</small>${icon("chevron", 16)}</summary>${taskPhaseGroupsMarkup(tasks, feature)}</details>`;
    }).join("");
    content = featureGroups;
  }

  return `<main class="page-content task-explorer-page"><div class="page-intro simple-intro"><div><div class="eyebrow">VISUAL INTELLIGENCE</div><h1>Tasks</h1><p>Explore the work already described in your Spec Kit task files.</p></div><span class="subtle-tag">SOURCE-BACKED · ${editApiEnabled ? "EDITABLE" : "READ ONLY"}</span></div><div class="task-explorer-note">${icon("spark", 16)}<span>Task text, groups, and completion state come from each feature’s <code>tasks.md</code>. ${editApiEnabled ? "Use Edit task source to change wording or checkbox state; SpecLens does not infer story links." : editAvailabilityHint("source files")}</span></div><section class="task-explorer-controls" aria-label="Task filters"><label class="task-feature-control"><span>Feature</span><select data-task-feature aria-label="Filter tasks">${featureOptions}</select></label><div class="task-status-switch" role="group" aria-label="Filter tasks by completion status">${statusOptions}</div></section><section class="task-explorer-summary" aria-live="polite"><div><strong>${visibleTasks.length} visible</strong><span>of ${scopeTasks.length} ${scopeTasks.length === 1 ? "task" : "tasks"} ${scopeLabel}</span></div><span>${done} complete · ${visibleTasks.length - done} open</span></section><div class="task-groups">${content}</div><p class="task-explorer-footnote">${allTasks.length ? "Each row preserves the source wording and checkbox state." : "Add checklist tasks to a feature tasks.md file to populate this view."}</p></main>`;
}

function artifactFeatureOptions(features, scope) {
  return [`<option value="*" ${scope === "*" ? "selected" : ""}>All features</option>`, ...features.map(feature => `<option value="${escapeHtml(feature.slug)}" ${scope === feature.slug ? "selected" : ""}>${escapeHtml(feature.name)}</option>`)].join("");
}

function artifactScopeLabel(features, scope) {
  return scope === "*" ? "across all features" : `in ${features.find(feature => feature.slug === scope)?.name || "the selected feature"}`;
}

export function renderUserStoriesPage(project = state.project, options = {}) {
  const features = project?.features || [];
  const scope = options.featureScope ?? state.userStoryFeatureScope;
  const stories = (project?.userStories || []).filter(story => scope === "*" || story.featureSlug === scope);
  const featureOptions = artifactFeatureOptions(features, scope);
  let defaultStoryGroupOpened = false;
  const cards = features.map(feature => {
    const featureStories = stories.filter(story => story.featureSlug === feature.slug);
    if (!featureStories.length) return "";
    const openByDefault = scope === feature.slug || (scope === "*" && !defaultStoryGroupOpened);
    if (openByDefault) defaultStoryGroupOpened = true;
    const storyCards = featureStories.map(story => renderUserStoryCard({
      ...story,
      relatedRequirements: getStoryRelatedRequirements(story, project)
      }, { featureSlug: feature.slug, compactSummary: true })).join("");
    return `<details class="story-explorer-feature"${openByDefault ? " open" : ""}><summary class="story-explorer-feature-heading"><span class="feature-id">${escapeHtml(feature.id || "FEATURE")}</span><h2>${escapeHtml(feature.name)}</h2><small>${featureStories.length} ${featureStories.length === 1 ? "story" : "stories"}</small>${icon("chevron", 16)}</summary><div class="story-explorer-cards">${storyCards}</div></details>`;
  }).join("");
  const empty = `<div class="artifact-empty-state"><span>${icon("file", 21)}</span><h2>No user stories were detected</h2><p>Write headings such as <code>### User Story 1 - Sign in (Priority: P1)</code> in a feature <code>spec.md</code> to populate this view.</p><button class="text-button" data-page="features">Browse feature specs ${icon("arrow", 14)}</button></div>`;

  return `<main class="page-content story-explorer-page"><div class="page-intro simple-intro"><div><div class="eyebrow">USER JOURNEYS</div><h1>User Stories</h1><p>Read authored stories and acceptance scenarios across the project.</p></div><span class="subtle-tag">SOURCE-BACKED · ${editApiEnabled ? "EDITABLE" : "READ ONLY"}</span></div><div class="artifact-view-note">${icon("spark", 16)}<span>Titles, priorities, and Given/When/Then scenarios come from the feature specs. ${editApiEnabled ? "Use Edit story on any card to change it in context." : editAvailabilityHint("stories")}</span></div><section class="artifact-view-controls"><label><span>Feature</span><select data-user-story-feature aria-label="Filter stories by feature">${featureOptions}</select></label><div class="artifact-view-count"><strong>${stories.length} ${stories.length === 1 ? "story" : "stories"}</strong><span>${artifactScopeLabel(features, scope)}</span></div></section>${stories.length ? `<div class="story-explorer-groups">${cards}</div>` : empty}</main>`;
}

export function renderClarificationsPage(project = state.project, options = {}) {
  const features = project?.features || [];
  const scope = options.featureScope ?? state.clarificationFeatureScope;
  const clarifications = (project?.clarifications || features.flatMap(feature => feature.clarifications || []))
    .filter(item => scope === "*" || item.featureSlug === scope);
  const featureOptions = artifactFeatureOptions(features, scope);
  const groups = features.map(feature => {
    const items = clarifications.filter(item => item.featureSlug === feature.slug);
    if (!items.length) return "";
    const sessions = new Map();
    for (const item of items) {
      const session = item.session || "Unlabeled session";
      if (!sessions.has(session)) sessions.set(session, []);
      sessions.get(session).push(item);
    }
    const sessionMarkup = [...sessions.entries()].map(([session, sessionItems]) => `<section class="clarification-session"><header><h3>${escapeHtml(session.startsWith("Session ") ? session : `Session ${session}`)}</h3><span>${sessionItems.length} ${sessionItems.length === 1 ? "answer" : "answers"}</span></header><div class="clarification-card-list">${sessionItems.map(item => `<article class="clarification-card"><div class="clarification-question"><span>Q</span><strong>${escapeHtml(item.question)}</strong></div><div class="clarification-answer"><span>A</span><p>${escapeHtml(item.answer)}</p></div><div class="clarification-actions"><button class="clarification-source" data-clarification-open="true" data-clarification-feature="${escapeHtml(item.featureSlug)}" data-clarification-path="${escapeHtml(item.source.path)}" data-clarification-line="${item.source.line}">Open spec · line ${item.source.line} ${icon("arrow", 13)}</button>${editSourceControl(item.source.path, item.source.line, "Edit answer")}</div></article>`).join("")}</div></section>`).join("");
    return `<section class="clarification-feature"><header class="clarification-feature-heading"><span class="feature-id">${escapeHtml(feature.id || "FEATURE")}</span><h2>${escapeHtml(feature.name)}</h2><small>${items.length} ${items.length === 1 ? "clarification" : "clarifications"}</small></header>${sessionMarkup}</section>`;
  }).join("");
  const empty = `<div class="artifact-empty-state"><span>${icon("spark", 21)}</span><h2>No recorded clarifications</h2><p>SpecLens reads question and answer entries under <code>## Clarifications</code> in each feature's <code>spec.md</code>. It does not infer whether a command ran.</p><button class="text-button" data-page="features">Browse feature specs ${icon("arrow", 14)}</button></div>`;

  return `<main class="page-content clarification-explorer-page"><div class="page-intro simple-intro"><div><div class="eyebrow">SPEC DECISIONS</div><h1>Clarifications</h1><p>Review recorded questions and answers from feature specifications.</p></div><span class="subtle-tag">SOURCE-BACKED · ${editApiEnabled ? "EDITABLE" : "READ ONLY"}</span></div><div class="artifact-view-note">${icon("spark", 16)}<span>Only explicit Q/A entries are shown. ${editApiEnabled ? "Edit an answer from its card to save the change in <code>spec.md</code>." : editAvailabilityHint("answers")}</span></div><section class="artifact-view-controls"><label><span>Feature</span><select data-clarification-feature aria-label="Filter clarifications by feature">${featureOptions}</select></label><div class="artifact-view-count"><strong>${clarifications.length} ${clarifications.length === 1 ? "answer" : "answers"}</strong><span>${artifactScopeLabel(features, scope)}</span></div></section>${clarifications.length ? `<div class="clarification-feature-list">${groups}</div>` : empty}</main>`;
}

export function renderChecklistsPage(project = state.project, options = {}) {
  const features = project?.features || [];
  const scope = options.featureScope ?? state.checklistFeatureScope;
  const checklists = (project?.checklists || features.flatMap(feature => feature.checklists || []))
    .filter(checklist => scope === "*" || checklist.featureSlug === scope);
  const featureOptions = artifactFeatureOptions(features, scope);
  const checked = checklists.reduce((sum, checklist) => sum + checklist.checked, 0);
  const unchecked = checklists.reduce((sum, checklist) => sum + checklist.unchecked, 0);
  const checklistCards = new Map();
  for (const checklist of checklists) {
    const status = checklist.gate === "passed" ? "Passed by markers" : checklist.gate === "open" ? "Gate open" : "Not evaluated";
    const gateClass = checklist.gate === "passed" ? "passed" : checklist.gate === "open" ? "open" : "not-evaluated";
    const items = checklist.items.length
      ? `<ul class="checklist-item-list">${checklist.items.map(item => `<li class="checklist-item ${item.checked ? "checked" : "unchecked"}"><span class="checklist-marker" aria-label="${item.checked ? "Checked" : "Unchecked"}">${item.checked ? icon("check", 13) : ""}</span><span class="checklist-item-copy">${item.section ? `<small>${escapeHtml(item.section)}</small>` : ""}<strong>${escapeHtml(item.text || "Untitled checklist item")}</strong></span><button class="checklist-source" data-checklist-open="true" data-checklist-feature="${escapeHtml(checklist.featureSlug)}" data-checklist-path="${escapeHtml(item.source.path)}" data-checklist-line="${item.source.line}" aria-label="Open ${escapeHtml(item.source.path)} line ${item.source.line}">Line ${item.source.line} ${icon("arrow", 13)}</button></li>`).join("")}</ul>`
      : `<div class="checklist-empty-items">No checkbox items found in this file.</div>`;
    const itemDisclosure = checklist.items.length
      ? `<details class="checklist-items-disclosure"><summary><span>Review items</span><small>${checklist.items.length}</small>${icon("chevron", 15)}</summary>${items}</details>`
      : items;
    const card = `<article class="checklist-card"><header class="checklist-card-heading"><div><span class="checklist-kind">${checklist.kind === "builtin" ? "BUILT-IN SPEC QUALITY" : "CUSTOM REVIEW CHECKLIST"}</span><h2>${escapeHtml(checklist.title)}</h2><small>${escapeHtml(checklist.feature)} · <code>${escapeHtml(checklist.path)}</code></small></div><div class="checklist-heading-actions"><span class="checklist-gate ${gateClass}">${status}</span>${editSourceControl(checklist.path, 1, "Edit checklist")}</div></header><div class="checklist-card-summary"><strong>${checklist.checked} checked</strong><span>·</span><strong>${checklist.unchecked} unchecked</strong><span>·</span><span>${checklist.total} total</span></div>${itemDisclosure}</article>`;
    if (!checklistCards.has(checklist.featureSlug)) checklistCards.set(checklist.featureSlug, []);
    checklistCards.get(checklist.featureSlug).push(card);
  }
  let defaultChecklistFeatureOpened = false;
  const groups = features.map(feature => {
    const featureChecklists = checklists.filter(checklist => checklist.featureSlug === feature.slug);
    if (!featureChecklists.length) return "";
    const openByDefault = scope === feature.slug || (scope === "*" && !defaultChecklistFeatureOpened);
    if (openByDefault) defaultChecklistFeatureOpened = true;
    const featureChecked = featureChecklists.reduce((sum, checklist) => sum + checklist.checked, 0);
    const featureUnchecked = featureChecklists.reduce((sum, checklist) => sum + checklist.unchecked, 0);
    const featureCardCount = featureChecklists.length;
    const cardLabel = `${featureCardCount} ${featureCardCount === 1 ? "checklist" : "checklists"}`;
    return `<details class="checklist-feature-group"${openByDefault ? " open" : ""}><summary class="checklist-feature-heading"><span class="feature-id">${escapeHtml(feature.id || "FEATURE")}</span><span class="checklist-feature-copy"><strong>${escapeHtml(feature.name)}</strong><small>${cardLabel} · ${featureChecked} checked · ${featureUnchecked} unchecked</small></span>${icon("chevron", 16)}</summary><div class="checklist-card-list">${(checklistCards.get(feature.slug) || []).join("")}</div></details>`;
  }).join("");
  const empty = `<div class="artifact-empty-state"><span>${icon("check", 21)}</span><h2>No checklist evidence found</h2><p>Add Markdown checklists under a feature's <code>checklists/</code> directory. No files or no items are shown as not evaluated, never as a passing gate.</p></div>`;

  return `<main class="page-content checklist-explorer-page"><div class="page-intro simple-intro"><div><div class="eyebrow">SPEC KIT REVIEW GATES</div><h1>Checklists</h1><p>See review items and the gate state recorded in their checkboxes.</p></div><span class="subtle-tag">SOURCE-BACKED · ${editApiEnabled ? "EDITABLE" : "READ ONLY"}</span></div><div class="artifact-view-note">${icon("spark", 16)}<span>Spec Kit reads unchecked items as a gate. ${editApiEnabled ? "Edit checklist opens the source file; the summary itself does not toggle markers." : editAvailabilityHint("checklists")}</span></div><section class="artifact-view-controls"><label><span>Feature</span><select data-checklist-feature aria-label="Filter checklists by feature">${featureOptions}</select></label><div class="artifact-view-count"><strong>${checklists.length} ${checklists.length === 1 ? "checklist" : "checklists"}</strong><span>${checked} checked · ${unchecked} unchecked · ${artifactScopeLabel(features, scope)}</span></div></section>${checklists.length ? `<div class="checklist-feature-groups">${groups}</div>` : empty}</main>`;
}

function formatLabel(format) {
  return ({ markdown: "Markdown", yaml: "YAML", json: "JSON", protobuf: "Protocol Buffer" })[format] || format;
}

export function renderContractsPage(project = state.project, options = {}) {
  const features = project?.features || [];
  const scope = options.featureScope ?? state.contractFeatureScope;
  const artifacts = features.filter(feature => scope === "*" || feature.slug === scope).flatMap(feature => {
    const list = [...(feature.contracts || [])];
    for (const document of feature.documents || []) {
      if (document.type === "quickstart" || document.type === "api-contract") {
        list.push({
          feature: feature.name,
          featureSlug: feature.slug,
          path: document.path,
          format: "markdown",
          content: document.content,
          source: { path: document.path, line: 1 },
          kind: document.type
        });
      }
    }
    return list;
  }).sort((left, right) => left.path.localeCompare(right.path));
  const featureOptions = artifactFeatureOptions(features, scope);
  const artifactCards = new Map();
  for (const artifact of artifacts) {
    const fileName = artifact.path.split("/").at(-1);
    const kind = artifact.kind === "quickstart" ? "QUICKSTART" : artifact.kind === "api-contract" ? "API CONTRACT · LEGACY CONVENTION" : "CONTRACT FILE";
    const card = `<article class="contract-artifact-card"><button type="button" class="contract-artifact-open" data-artifact-open="true" data-artifact-feature="${escapeHtml(artifact.featureSlug)}" data-artifact-path="${escapeHtml(artifact.path)}" data-artifact-line="1"><span class="contract-format">${escapeHtml(formatLabel(artifact.format))}</span><span class="contract-artifact-copy"><small>${kind} · ${escapeHtml(artifact.feature)}</small><strong>${escapeHtml(fileName)}</strong><code>${escapeHtml(artifact.path)}</code></span>${icon("arrow", 15)}</button>${editSourceControl(artifact.path, 1, "Edit source")}</article>`;
    if (!artifactCards.has(artifact.featureSlug)) artifactCards.set(artifact.featureSlug, []);
    artifactCards.get(artifact.featureSlug).push(card);
  }
  let defaultContractFeatureOpened = false;
  const groups = features.map(feature => {
    const featureArtifacts = artifacts.filter(artifact => artifact.featureSlug === feature.slug);
    if (!featureArtifacts.length) return "";
    const openByDefault = scope === feature.slug || (scope === "*" && !defaultContractFeatureOpened);
    if (openByDefault) defaultContractFeatureOpened = true;
    const countLabel = `${featureArtifacts.length} ${featureArtifacts.length === 1 ? "artifact" : "artifacts"}`;
    return `<details class="contract-feature-group"${openByDefault ? " open" : ""}><summary class="contract-feature-heading"><span class="feature-id">${escapeHtml(feature.id || "FEATURE")}</span><span class="contract-feature-copy"><strong>${escapeHtml(feature.name)}</strong><small>${countLabel}</small></span>${icon("chevron", 16)}</summary><div class="contract-artifact-list">${(artifactCards.get(feature.slug) || []).join("")}</div></details>`;
  }).join("");
  const empty = `<div class="artifact-empty-state"><span>${icon("file", 21)}</span><h2>No quickstart or contract files found</h2><p>Add <code>quickstart.md</code> or Markdown, YAML, JSON, or Proto text files under a feature's <code>contracts/</code> directory.</p></div>`;

  return `<main class="page-content contracts-explorer-page"><div class="page-intro simple-intro"><div><div class="eyebrow">PLANNING ARTIFACTS</div><h1>Contracts &amp; quickstart</h1><p>Open integration guidance and technical contract files from each feature.</p></div><span class="subtle-tag">SOURCE FILES · ${editApiEnabled ? "EDITABLE" : "READ ONLY"}</span></div><div class="artifact-view-note">${icon("spark", 16)}<span>${editApiEnabled ? "Open a file or use Edit source on its row to modify it here." : editAvailabilityHint("files")} SpecLens displays the source; it does not validate YAML, JSON, or Proto schemas. The root <code>api-contract.md</code> convention is listed separately.</span></div><section class="artifact-view-controls"><label><span>Feature</span><select data-contract-feature aria-label="Filter contracts by feature">${featureOptions}</select></label><div class="artifact-view-count"><strong>${artifacts.length} ${artifacts.length === 1 ? "artifact" : "artifacts"}</strong><span>${artifactScopeLabel(features, scope)}</span></div></section>${artifacts.length ? `<div class="contract-feature-groups">${groups}</div>` : empty}</main>`;
}

function workflowStateLabel(stage) {
  if (stage.kind === "gate" && stage.state === "present") return "Passed by markers";
  return ({ present: "Artifact found", open: "Gate open", "not-found": "Not found", "not-evaluated": "Not evaluated", unrecorded: "Unrecorded", progress: "File progress" })[stage.state] || "Unrecorded";
}

function workflowSourceMarkup(source, project) {
  const feature = (project.features || []).find(candidate => candidate.documents?.some(document => document.path === source.path));
  const featureSlug = feature?.slug || "";
  return `<div class="workflow-source-actions"><button class="workflow-source" data-workflow-open="true" data-workflow-feature="${escapeHtml(featureSlug)}" data-workflow-path="${escapeHtml(source.path)}" data-workflow-line="${source.line}"><code>${escapeHtml(source.path)}</code><span>Line ${source.line}</span></button>${isRecognizedSpecKitPath(source.path) ? editSourceControl(source.path, source.line, "Edit") : ""}</div>`;
}

export function renderWorkflowPage(project = state.project) {
  const stages = project?.workflowStages || [];
  const stageCards = stages.map((stage, index) => {
    const sources = stage.sources || [];
    const sourceLinks = sources.map(source => workflowSourceMarkup(source, project)).join("");
    const sourceMarkup = sources.length > 2
      ? `<details class="workflow-source-disclosure"><summary>View ${sources.length} source files${icon("chevron", 14)}</summary><div class="workflow-stage-sources">${sourceLinks}</div></details>`
      : sources.length ? `<div class="workflow-stage-sources">${sourceLinks}</div>` : "";
    return `<details class="workflow-stage ${escapeHtml(stage.state)}"><summary class="workflow-stage-summary"><span class="workflow-stage-index">${String(index + 1).padStart(2, "0")}</span><span class="workflow-stage-summary-copy"><small>${escapeHtml(stage.kind.toUpperCase())}</small><strong>${escapeHtml(stage.label)}</strong></span><strong class="workflow-stage-status">${escapeHtml(workflowStateLabel(stage))}</strong>${icon("chevron", 16)}</summary><div class="workflow-stage-main"><p>${escapeHtml(stage.detail)}</p>${stage.expected ? `<div class="workflow-stage-output"><span>Expected</span><strong>${escapeHtml(stage.expected)}</strong></div>` : ""}${sourceMarkup}</div></details>`;
  }).join("");
  const configured = project?.configuredWorkflows || [];
  const configuredMarkup = configured.length
    ? configured.map(workflow => `<details class="configured-workflow"><summary class="configured-workflow-summary"><span class="configured-workflow-copy"><small>CONFIGURED IN REPOSITORY</small><strong>${escapeHtml(workflow.name)}</strong><span>${workflow.steps.length} ${workflow.steps.length === 1 ? "step" : "steps"}</span></span><code>${escapeHtml(workflow.path)}</code>${icon("chevron", 16)}</summary><div class="configured-step-list">${workflow.steps.map(step => `<article class="configured-step ${step.kind}"><span class="configured-step-kind">${step.kind === "gate" ? "REVIEW GATE" : "COMMAND"}</span><div><strong>${escapeHtml(step.id)}</strong>${step.command ? `<code>${escapeHtml(step.command)}</code>` : ""}${step.message ? `<p>${escapeHtml(step.message)}</p>` : ""}<small>${escapeHtml(workflow.path)} · line ${step.source.line}</small></div><span class="configured-step-outcome">No verdict saved</span></article>`).join("")}</div></details>`).join("")
    : `<div class="workflow-no-config">No local workflow definition was found. The lifecycle below shows the Spec Kit stages and repository evidence.</div>`;
  const empty = `<div class="artifact-empty-state"><span>${icon("workflow", 21)}</span><h2>No workflow evidence is available</h2><p>Load a Spec Kit project to see its artifact and gate state.</p></div>`;

  return `<main class="page-content workflow-explorer-page"><div class="page-intro simple-intro"><div><div class="eyebrow">SPEC KIT LIFECYCLE</div><h1>Workflow</h1><p>Follow the stages and the evidence the project actually stores.</p></div><span class="subtle-tag">EVIDENCE-BASED · ${editApiEnabled ? "EDITABLE" : "READ ONLY"}</span></div><div class="artifact-view-note">${icon("spark", 16)}<span>Expected outputs describe what a stage can produce; file presence and checkbox state do not prove a command ran. ${editApiEnabled ? "Open a source or use Edit beside it to change the existing file." : editAvailabilityHint("files from any stage")}</span></div>${stages.length ? `<div class="workflow-stage-list">${stageCards}</div>${configuredMarkup}` : empty}</main>`;
}

function currentFeature() {
  return state.project.features.find(feature => feature.slug === state.featureSlug) || state.project.features[0];
}

function editAvailabilityHint(subject) {
  return typeof globalThis.showDirectoryPicker === "function"
    ? `Use Open project to grant local folder access and edit ${subject}.`
    : `This browser cannot edit local files. Start the CLI preview to edit ${subject}.`;
}

function editSourceControl(path, line = null, label = "Edit source") {
  if (!path || !editApiEnabled) return "";
  const lineValue = Number.isInteger(Number(line)) && Number(line) > 0 ? Number(line) : 1;
  return `<button class="edit-source-button" data-action="edit-source" data-editor-path="${escapeHtml(path)}" data-editor-line="${lineValue}">${icon("file", 15)}<span>${escapeHtml(label)}</span></button>`;
}

function sourceEditorMarkup() {
  const changed = editorHasChanges();
  const statusClass = state.editorSaving ? "saving" : changed ? "dirty" : "saved";
  const statusLabel = state.editorSaving ? "Saving…" : changed ? "Unsaved changes" : "All changes saved";
  const preview = state.editorPlainText
    ? renderSourceText(state.editorValue)
    : renderMarkdown(state.editorValue, { featureSlug: state.featureSlug });
  const error = state.editorError ? `<div class="source-editor-error" role="alert">${icon("spark", 16)}<span>${escapeHtml(state.editorError)}</span></div>` : "";
  return `<section class="source-editor" aria-labelledby="source-editor-title">
    <header class="source-editor-header"><div class="source-editor-heading"><span class="eyebrow">EDITING SOURCE</span><h2 id="source-editor-title">${escapeHtml(state.editorPath.split("/").at(-1) || "Project document")}</h2><code>${escapeHtml(state.editorPath)}</code></div><div class="source-editor-actions"><span id="source-editor-status" class="source-editor-status ${statusClass}" role="status" aria-live="polite">${statusLabel}</span><button class="quiet-button" data-editor-control data-action="cancel-source" ${state.editorSaving ? "disabled" : ""}>Cancel</button><button class="primary-button" data-editor-control data-action="save-source" ${changed && !state.editorSaving ? "" : "disabled"}>Save changes</button></div></header>
    ${error}
    <div class="source-editor-columns"><label class="source-editor-input"><span>Source text <small>Ctrl + S to save</small></span><textarea id="source-editor" spellcheck="false" aria-label="Edit source document content">${escapeHtml(state.editorValue)}</textarea></label><div class="source-editor-preview"><div class="source-editor-preview-heading"><strong>Live preview</strong><span>Changes update SpecLens views after saving.</span></div><div id="source-editor-preview-content" class="markdown-reader">${preview}</div></div></div>
    <p class="source-editor-footnote">This edits the existing project file. SpecLens does not run Spec Kit commands or create a new artifact when you save.</p>
  </section>`;
}

function sourcePage() {
  const path = state.editorPath || state.sourcePath;
  const file = sourceFile(path);
  const isEditing = Boolean(state.editorPath && state.editorPath === path);
  const returnLabel = state.sourceReturnPage ? `Back to ${pageTitleFor(state.sourceReturnPage)}` : "Back to Workflow";
  if (!file) {
    return `<main class="page-content source-page"><div class="page-intro simple-intro"><div><div class="eyebrow">PROJECT SOURCE</div><h1>Source unavailable</h1><p>Restart the local preview from the project folder to reload this file.</p></div></div></main>`;
  }
  return `<main class="page-content source-page"><div class="page-intro simple-intro"><div><div class="eyebrow">PROJECT SOURCE</div><h1>${escapeHtml(path.split("/").at(-1))}</h1><p><code>${escapeHtml(path)}</code></p></div><div class="source-page-actions">${isEditing ? "" : `<button class="quiet-button" data-action="return-source">${icon("arrow", 15)} ${escapeHtml(returnLabel)}</button>${editSourceControl(path, state.sourceLine, "Edit source")}`}</div></div>${isEditing ? sourceEditorMarkup() : `${state.sourceLine ? `<div class="source-line-notice" role="status">${icon("spark", 15)} Source location · line <strong>${state.sourceLine}</strong></div>` : ""}<article class="markdown-reader source-page-reader">${renderSourceText(file.content, state.sourceLine)}</article>`}</main>`;
}

function pageTitleFor(page) {
  const labels = { overview: "Overview", constitution: "Constitution", features: "Features", stories: "User Stories", clarifications: "Clarifications", checklists: "Checklists", contracts: "Contracts & quickstart", extensions: "Extension artifacts", workflow: "Workflow", tasks: "Tasks", kpis: "KPIs", traceability: "Traceability", requirements: "Requirements", architecture: "Diagrams", history: "History", source: "Project source", reader: currentFeature()?.name || "Feature" };
  return labels[page] || "Overview";
}

function pageTitle() {
  return pageTitleFor(state.page);
}

function sidebar() {
  const groups = [
    ["PROJECT", [["overview", "Overview", "overview"], ["constitution", "Constitution", "constitution"]]],
    ["DEFINE", [["features", "Features", "features"], ["stories", "User Stories", "file"], ["clarifications", "Clarifications", "spark"], ["requirements", "Requirements", "requirements"]]],
    ["DELIVER", [["tasks", "Tasks", "check"], ["checklists", "Checklists", "check"], ["contracts", "Contracts", "file", "Schemas and integration guides"], ["workflow", "Workflow", "workflow"]]],
    ["REVIEW", [["kpis", "KPIs", "kpis", "Review project measures from its source files"], ["traceability", "Traceability", "traceability", "Follow cited IDs to their source lines"], ["extensions", "Extension files", "file", "Browse outputs from installed extensions"], ["architecture", "Diagrams", "architecture"], ["history", "History", "history"]]]
  ];
  const activePage = page => state.page === page || (state.page === "reader" && page === "features");
  const nav = groups.map(([group, links]) => `<div class="nav-group"><div class="nav-caption">${group}</div>${links.map(([page, label, glyph, description]) => `<button class="nav-link ${activePage(page) ? "active" : ""}" data-page="${page}" aria-label="${escapeHtml(label)}" ${description ? `title="${escapeHtml(description)}" aria-describedby="nav-help-${page}"` : ""} ${activePage(page) ? 'aria-current="page"' : ""}>${icon(glyph, 18)}<span>${escapeHtml(label)}</span>${page === "requirements" ? `<span class="nav-count">${getRequirements().length}</span>` : page === "stories" ? `<span class="nav-count">${getStories().length}</span>` : page === "extensions" ? `<span class="nav-count">${state.project.extensionArtifacts?.length || 0}</span>` : ""}${description ? `<small class="nav-description" id="nav-help-${page}">${escapeHtml(description)}</small>` : ""}</button>`).join("")}</div>`).join("");
  return `<aside class="sidebar">
    <div class="brand"><img class="brand-mark" src="speclens-mark.svg" alt="" aria-hidden="true"><span class="brand-wordmark">Spec<span class="brand-light">Lens</span></span></div>
    <div class="project-switch"><span class="project-avatar">${escapeHtml(state.project.name.slice(0, 1).toUpperCase())}</span><span class="project-switch-copy"><strong>${escapeHtml(state.project.name)}</strong><small>${escapeHtml(state.project.source || "Local project")}</small></span></div>
    <div class="sidebar-nav-shell"><nav aria-label="Workspace">${nav}</nav><button type="button" class="mobile-nav-scroll" data-action="scroll-nav" aria-label="Show more navigation sections" title="More sections"><span>More</span>${icon("arrow", 14)}</button></div>
    <div class="sidebar-bottom"><div class="local-badge"><span class="pulse"></span><span><strong>Local workspace</strong><small>${editApiEnabled ? "Edits save to source files" : typeof globalThis.showDirectoryPicker === "function" ? "Read-only · open a folder to edit" : "Read-only · run CLI to edit"}</small></span></div><button class="sidebar-help" data-action="about">${icon("spark", 16)} About SpecLens</button><div class="profile"><div class="profile-avatar">S</div><span><strong>SpecLens</strong><small>${editApiEnabled ? "Editing enabled" : "Read only"}</small></span></div></div>
  </aside>`;
}

function header() {
  const projectActionLabel = activeProjectWriteMode === "readonly" ? "Open project" : "Switch project";
  const projectAction = `<button class="open-project" data-action="open-folder" aria-label="${projectActionLabel}" title="${projectActionLabel}">${icon("folder", 16)}<span>${projectActionLabel}</span></button>`;
  return `<header class="topbar"><div class="breadcrumbs"><span>${escapeHtml(state.project.name)}</span>${icon("chevron", 14)}<strong>${escapeHtml(pageTitle())}</strong></div><div class="top-actions"><div class="search-wrap">${icon("search", 17)}<input id="global-search" name="project-search" type="search" aria-label="Search project documents" placeholder="Search specs…" autocomplete="off" value="${escapeHtml(state.query)}"><kbd>Ctrl K</kbd><div id="search-results" class="search-results hidden"></div></div><button class="icon-button" data-action="theme" aria-label="Switch to ${state.dark ? "light" : "dark"} theme">${icon(state.dark ? "sun" : "moon", 18)}</button>${projectAction}</div></header>`;
}

function overviewFact(value, label, glyph, progress = null) {
  const progressValue = Number.isFinite(progress) ? Math.max(0, Math.min(100, Math.round(progress))) : null;
  const progressMarkup = progressValue === null ? "" : `<span class="overview-fact-progress" role="progressbar" aria-label="Task completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progressValue}"><span style="width:${progressValue}%"></span></span>`;
  return `<div class="overview-fact"><span class="overview-fact-label">${escapeHtml(label)}</span><span class="overview-fact-icon" aria-hidden="true">${icon(glyph, 17)}</span><strong>${escapeHtml(value)}</strong>${progressMarkup}</div>`;
}

function featureIndexRow(feature) {
  const docs = (feature.documents || []).length || Object.keys(feature.docs || {}).length;
  const progress = Math.max(0, Math.min(100, Math.round(feature.progress || 0)));
  return `<button type="button" class="feature-index-row" data-feature="${escapeHtml(feature.slug)}" aria-label="Read ${escapeHtml(feature.name)} specification"><span class="feature-id">${escapeHtml(feature.id || "SPEC")}</span><span class="feature-index-copy"><strong>${escapeHtml(feature.name)}</strong><small>${docs} source ${docs === 1 ? "document" : "documents"}</small></span><span class="feature-index-progress-label">${progress}%</span><span class="feature-index-progress" role="progressbar" aria-label="${escapeHtml(feature.name)} task completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><i style="width:${progress}%"></i></span>${icon("arrow", 15)}</button>`;
}

function recentSourceFiles(project = state.project, limit = 3) {
  return (project.features || []).flatMap(feature => (feature.documents || []).map(document => ({ feature, document })))
    .sort((left, right) => (right.document.lastModified || 0) - (left.document.lastModified || 0)
      || left.feature.name.localeCompare(right.feature.name)
      || left.document.path.localeCompare(right.document.path))
    .slice(0, limit);
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date) : "";
}

function recentSourceFilesMarkup(files) {
  if (!files.length) return `<div class="recent-empty"><strong>No source files yet</strong><span>Open a project from the top bar to see its documents here.</span></div>`;
  return files.map(({ feature, document }) => {
    const fileKey = document.type === "contract" || document.type === "checklist" ? document.path : document.type;
    const fileLabel = document.type === "contract" || document.type === "checklist"
      ? document.path.split("/").at(-1)
      : docLabels[document.type] || document.type;
    const modified = Number.isFinite(document.lastModified) ? formatDate(document.lastModified) : "Source file";
    return `<button type="button" class="recent-row" data-feature="${escapeHtml(feature.slug)}" data-doc="${escapeHtml(fileKey)}" aria-label="Open ${escapeHtml(document.path)} for ${escapeHtml(feature.name)}"><span class="recent-file-icon">${icon("file", 16)}</span><span class="recent-copy"><strong>${escapeHtml(feature.name)}</strong><small>${escapeHtml(fileLabel)}</small></span><span class="recent-time">${escapeHtml(modified)}</span>${icon("chevron", 15)}</button>`;
  }).join("");
}

function overviewFeatureRow(feature) {
  const documentCount = (feature.documents || []).length || Object.keys(feature.docs || {}).length;
  return `<button type="button" class="overview-feature-row" data-feature="${escapeHtml(feature.slug)}" aria-label="Read ${escapeHtml(feature.name)} specification"><span class="feature-id">${escapeHtml(feature.id || "SPEC")}</span><span class="overview-feature-copy"><strong>${escapeHtml(feature.name)}</strong><small>${documentCount} source ${documentCount === 1 ? "document" : "documents"}</small></span>${icon("arrow", 15)}</button>`;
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
  const hasArtifacts = state.project.features.length
    || state.project.constitution
    || state.project.extensionArtifacts?.length
    || state.project.installedExtensions?.length;
  if (!hasArtifacts) {
    const hasLoadedFolder = Boolean(loadedSnapshot);
    return `<main class="page-content overview-page"><div class="page-intro simple-intro"><div><div class="eyebrow">LOCAL WORKSPACE</div><h1>${hasLoadedFolder ? "No Spec Kit artifacts found" : "Choose a project"}</h1><p>${hasLoadedFolder ? `SpecLens opened ${escapeHtml(state.project.name)} but did not find supported specification or extension files.` : "Open a project folder to browse its specifications, tasks, diagrams, and extension files."}</p></div><button class="open-project" data-action="open-folder">${icon("folder", 16)}<span>${hasLoadedFolder ? "Choose another project" : "Open project"}</span></button></div></main>`;
  }
  const reqs = getRequirements(), stories = getStories(), task = getTaskStats();
  const taskProgress = task.total ? task.done / task.total * 100 : null;
  const recentFiles = recentSourceFiles(state.project, 1);
  const featurePreview = state.project.features.slice(0, 3);
  return `<main class="page-content overview-page"><div class="page-intro"><div><h1>Understand what<br>you’re building.</h1><p>Specs, stories, and progress in one glance.</p></div></div>
    <section class="overview-facts" aria-label="Project at a glance">${overviewFact(state.project.features.length, "Features", "features")}${overviewFact(reqs.length, "Requirements", "requirements")}${overviewFact(stories.length, "User stories", "file")}${overviewFact(task.total ? `${task.done}/${task.total}` : "—", "Tasks checked", "check", taskProgress)}</section>
    <section class="overview-workspace"><div class="overview-feature-panel"><div class="section-heading"><div><h2>Features</h2><p>Open one to read its source spec.</p></div><button class="text-button" data-page="features">All ${state.project.features.length} ${icon("arrow", 15)}</button></div><div class="overview-feature-list">${featurePreview.map(overviewFeatureRow).join("")}</div></div>
      <aside class="overview-shortcuts"><div class="section-heading"><div><h2>Recent source</h2><p>Latest document in this project.</p></div></div><div class="recent-list">${recentSourceFilesMarkup(recentFiles)}</div><button class="overview-constitution-link" data-page="constitution">${icon("constitution", 17)}<span>Constitution</span><small>Project principles</small>${icon("arrow", 14)}</button></aside></section>
    </main>`;
}

function kpiLedgerRow({ title, description, value, total, unit, noData, page, action }) {
  const evaluated = total > 0;
  const percent = evaluated ? Math.round(value / total * 100) : null;
  const current = evaluated ? `${percent}%` : "Not evaluated";
  const progress = evaluated
    ? `<span class="kpi-progress" role="progressbar" aria-label="${escapeHtml(title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></span>`
    : "";
  return `<article class="kpi-ledger-row"><div class="kpi-measure"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div><div class="kpi-current"><strong>${current}</strong><small>${evaluated ? `${value} of ${total} ${unit}` : escapeHtml(noData)}</small>${progress}</div><button type="button" class="kpi-evidence-button" data-page="${page}">${escapeHtml(action)} ${icon("arrow", 14)}</button></article>`;
}

export function renderKpisPage(project = state.project) {
  const summary = getProjectKpiSummary(project);
  const issueList = getValidationIssues(project);
  const ledger = [
    kpiLedgerRow({
      title: "Task completion",
      description: "Checkbox tasks marked complete in feature tasks.md files.",
      value: summary.tasks.done,
      total: summary.tasks.total,
      unit: "tasks checked",
      noData: "No checkbox tasks found in feature tasks.md files.",
      page: "tasks",
      action: "Open tasks"
    }),
    kpiLedgerRow({
      title: "Requirements with direct links",
      description: "Requirements referenced by an explicit story or task identifier.",
      value: summary.requirements.linked,
      total: summary.requirements.total,
      unit: "requirements linked",
      noData: "No requirements were parsed from feature specifications.",
      page: "traceability",
      action: "Open traceability"
    }),
    kpiLedgerRow({
      title: "Checklist completion",
      description: "Checklist items marked as checked in recognized checklist files.",
      value: summary.checklists.checked,
      total: summary.checklists.total,
      unit: "items checked",
      noData: summary.checklists.files ? "Checklist files have no checkbox items." : "No checklist files were found.",
      page: "checklists",
      action: "Open checklists"
    }),
    kpiLedgerRow({
      title: "Feature specification coverage",
      description: "Features with a recognized spec.md document.",
      value: summary.specifications.present,
      total: summary.specifications.total,
      unit: "features with spec.md",
      noData: "No recognized feature documents were found.",
      page: "features",
      action: "Open features"
    })
  ].join("");
  const featureRows = summary.features.map(feature => {
    const spec = feature.hasSpec
      ? `<button type="button" class="kpi-spec-link" data-feature="${escapeHtml(feature.slug)}" data-doc="spec" aria-label="Open ${escapeHtml(feature.name)} spec.md">Available ${icon("arrow", 13)}</button>`
      : `<span class="kpi-spec-missing">No spec.md</span>`;
    const taskValue = feature.tasks.total
      ? `${feature.tasks.done}/${feature.tasks.total} <small>${Math.round(feature.tasks.done / feature.tasks.total * 100)}%</small>`
      : `— <small>Not evaluated</small>`;
    const requirementValue = feature.requirements.total
      ? `${feature.requirements.linked}/${feature.requirements.total} <small>linked</small>`
      : `— <small>No requirements</small>`;
    const checklistValue = feature.checklists.total
      ? `${feature.checklists.checked}/${feature.checklists.total} <small>checked</small>`
      : `— <small>Not evaluated</small>`;
    return `<tr><th scope="row"><button type="button" class="kpi-feature-link" data-feature="${escapeHtml(feature.slug)}" aria-label="Open ${escapeHtml(feature.name)} feature">${escapeHtml(feature.name)} ${icon("arrow", 13)}</button><small>${escapeHtml(feature.slug)}</small></th><td data-label="Spec">${spec}</td><td data-label="Tasks">${taskValue}</td><td data-label="Linked requirements">${requirementValue}</td><td data-label="Checklist items">${checklistValue}</td></tr>`;
  }).join("");
  const breakdown = summary.features.length
    ? `<div class="kpi-breakdown-wrap"><table class="kpi-breakdown"><thead><tr><th scope="col">Feature</th><th scope="col">Specification</th><th scope="col">Tasks</th><th scope="col">Requirements</th><th scope="col">Checklist</th></tr></thead><tbody>${featureRows}</tbody></table></div>`
    : `<div class="kpi-empty">No feature-level Spec Kit data was found. Open a project with feature documents to populate this breakdown.</div>`;
  const featureBreakdown = `<details class="kpi-breakdown-disclosure"${summary.features.length <= 6 ? " open" : ""}><summary><span><strong>By feature</strong><small>Compare the same source-backed measures across feature folders.</small></span><span class="counter-chip">${summary.features.length} ${summary.features.length === 1 ? "feature" : "features"}</span>${icon("chevron", 16)}</summary>${breakdown}</details>`;

  return `<main class="page-content kpis-page"><div class="page-intro simple-intro"><div><h1>KPIs</h1><p>Current indicators calculated from the project’s Spec Kit files.</p></div><span class="subtle-tag">SOURCE-BACKED</span></div><div class="kpi-evidence-note">${icon("file", 16)}<span>Values come from task and checklist markers, explicit requirement references, and spec.md files. They describe the files as they are now; SpecLens does not calculate velocity, schedule, or an overall quality score. Extension outputs remain in <button type="button" data-page="extensions">Extension files</button>.</span></div><section class="kpi-ledger" aria-label="Project KPI measures">${ledger}</section><section class="kpi-breakdown-section">${featureBreakdown}</section>${renderValidationPanel(issueList)}</main>`;
}

function featuresPage() {
  const featureCount = state.project.features.length;
  const documentTypeCount = Object.keys(docLabels).length;
  return `<main class="page-content"><div class="page-intro simple-intro"><div><h1>Features</h1><p>Open a feature to read its source documents and extracted requirements.</p></div></div><div class="feature-index-list">${state.project.features.map(featureIndexRow).join("")}</div><details class="document-map-disclosure"><summary class="document-map-disclosure-summary"><span class="document-map-disclosure-copy"><strong>Document coverage</strong><small>Compare which source files SpecLens found for each feature.</small></span><span class="document-map-disclosure-count">${documentTypeCount} artifact types · ${featureCount} features</span>${icon("chevron", 17)}</summary>${renderDocumentMap(state.project)}</details></main>`;
}

export function renderExtensionArtifactsPage(project = state.project) {
  const artifacts = project?.extensionArtifacts || [];
  const definitionMap = new Map((Array.isArray(project?.extensions) ? project.extensions : []).map(extension => [extension.id, extension]));
  for (const installed of project?.installedExtensions || []) {
    if (installed.id === "improve" && !definitionMap.has("improve")) {
      definitionMap.set("improve", { id: "improve", name: "Improve", paths: ["specs/improves"] });
    } else if (!definitionMap.has(installed.id)) {
      definitionMap.set(installed.id, { id: installed.id, name: installed.name || installed.id, paths: [], adapter: "generic", installedOnly: true });
    }
  }
  const definitions = [...definitionMap.values()];
  const installedIds = new Set((project?.installedExtensions || []).map(extension => extension.id));
  const editState = editApiEnabled ? "EDITABLE" : "READ ONLY";
  const unassignedScope = "__speclens-unassigned__";
  const extensionGroups = new Map(definitions.map(extension => [extension.id, {
    id: extension.id,
    name: extension.name || extension.id,
    artifacts: [],
    unassigned: false,
    installed: installedIds.has(extension.id),
  }]));
  const unassignedArtifacts = [];
  for (const artifact of artifacts) {
    const extensionId = artifact.extensionId || "unclassified";
    if (extensionId === "unclassified") {
      unassignedArtifacts.push(artifact);
      continue;
    }
    if (!extensionGroups.has(extensionId)) {
      extensionGroups.set(extensionId, {
        id: extensionId,
        name: artifact.extensionName || extensionId,
        artifacts: [],
        unassigned: false,
        installed: installedIds.has(extensionId),
      });
    }
    extensionGroups.get(extensionId).artifacts.push(artifact);
  }

  const groups = [...extensionGroups.values()];
  if (unassignedArtifacts.length) {
    groups.push({ id: unassignedScope, name: "Unassigned", artifacts: unassignedArtifacts, unassigned: true });
  }
  const selectedGroup = groups.find(group => group.id === state.extensionScope) || null;
  const hasSelection = Boolean(selectedGroup);
  const selection = groups.length
    ? `<section class="extension-artifact-browser" aria-label="Browse extension artifacts"><label for="extension-artifact-scope">Choose an extension</label><select id="extension-artifact-scope" data-extension-scope><option value="" ${hasSelection ? "" : "selected"} disabled>Select an extension…</option>${groups.map(group => `<option value="${escapeHtml(group.id)}" ${group.id === selectedGroup?.id ? "selected" : ""}>${escapeHtml(group.name)} · ${group.artifacts.length}</option>`).join("")}</select><p>Only artifacts from the selected extension are shown. Installed extensions stay listed even before they create outputs.</p></section>`
    : "";

  if (!groups.length) {
    return `<main class="page-content extension-artifacts-page"><div class="page-intro simple-intro"><div><div class="eyebrow">EXTENSION OUTPUT</div><h1>Extension artifacts</h1><p>Read and edit text outputs from Spec Kit extensions without requiring a parser for each format.</p></div><span class="subtle-tag">${editState}</span></div><section class="extension-artifact-empty"><div class="artifact-empty-mark">${icon("file", 21)}</div><h2>No extension outputs found</h2><p>Improve is discovered in <code>specs/improves/</code>. Other extensions are grouped automatically from their own text-output folders under <code>specs/</code>. Declare outputs stored inside a feature folder or elsewhere in <code>.speclens.json</code>.</p></section></main>`;
  }

  if (!hasSelection) {
    const prompt = artifacts.length || groups.some(group => group.installed)
      ? `<section class="extension-artifact-select-prompt"><div class="artifact-empty-mark">${icon("features", 21)}</div><h2>Select an extension to browse its artifacts</h2><p>Each extension stays in its own view, so its outputs and adapter metadata are easy to tell apart.</p></section>`
      : `<section class="extension-artifact-empty"><div class="artifact-empty-mark">${icon("file", 21)}</div><h2>No extension outputs found</h2><p>Improve is discovered in <code>specs/improves/</code>. Other extensions are grouped automatically from their own text-output folders under <code>specs/</code>. Declare outputs stored inside a feature folder or elsewhere in <code>.speclens.json</code>.</p></section>`;
    return `<main class="page-content extension-artifacts-page"><div class="page-intro simple-intro"><div><div class="eyebrow">EXTENSION OUTPUT</div><h1>Extension artifacts</h1><p>Choose an extension first. Its text outputs stay grouped together and remain editable.</p></div><span class="subtle-tag">${editState}</span></div>${selection}${prompt}</main>`;
  }

  const selectedArtifacts = selectedGroup.artifacts;
  const cards = selectedArtifacts.map(artifact => {
    const markdown = ["md", "markdown"].includes(artifact.format);
    const body = markdown
      ? `<article class="markdown-reader extension-artifact-content">${renderMarkdown(artifact.content)}</article>`
      : renderSourceText(artifact.content);
    const metadata = [
      artifact.status ? `<span class="extension-artifact-tag status-${escapeHtml(artifact.status.toLowerCase())}">${escapeHtml(artifact.status)}</span>` : "",
      artifact.priority ? `<span class="extension-artifact-tag">Priority ${escapeHtml(artifact.priority)}</span>` : "",
      artifact.category ? `<span class="extension-artifact-tag">${escapeHtml(artifact.category)}</span>` : ""
    ].filter(Boolean).join("");
    const dependencies = artifact.depends?.length
      ? `<div class="extension-artifact-dependencies"><strong>Depends on</strong><span>${artifact.depends.map(escapeHtml).join(" · ")}</span></div>`
      : "";
    const adapterTag = artifact.adapterId && artifact.adapterId !== "generic"
      ? `<span class="extension-adapter-tag">${escapeHtml(artifact.adapterLabel)} adapter</span>`
      : "";
    return `<article class="extension-artifact-card"><header class="extension-artifact-heading"><div><span class="eyebrow">${escapeHtml(artifact.extensionName)}</span><h2>${escapeHtml(artifact.title)}</h2></div><div class="extension-artifact-actions">${adapterTag}${editSourceControl(artifact.path, 1, "Edit artifact")}</div></header><div class="extension-artifact-meta">${metadata}<span class="extension-artifact-tag">${escapeHtml(artifact.format.toUpperCase())}</span><code>${escapeHtml(artifact.path)}</code></div>${artifact.plannedAt ? `<p class="extension-artifact-planned">Audited at <code>${escapeHtml(artifact.plannedAt)}</code></p>` : ""}${dependencies}<details class="extension-artifact-details"><summary>Read artifact</summary>${body}</details></article>`;
  }).join("");

  const selectedContent = selectedArtifacts.length
    ? `<div class="extension-artifact-list">${cards}</div>`
    : `<section class="extension-artifact-empty"><div class="artifact-empty-mark">${icon("file", 21)}</div><h2>No artifacts found for ${escapeHtml(selectedGroup.name)}</h2><p>${selectedGroup.id === "improve" ? `Improve outputs appear here when generated under <code>specs/improves/</code>. No files were found in that folder.` : selectedGroup.installed ? `Spec Kit reports ${escapeHtml(selectedGroup.name)} as installed, but it does not declare a separate output folder. Its files stay in the standard Spec Kit views unless you map them in <code>.speclens.json</code>.` : `No matching text outputs were discovered in this extension’s declared folders. Add a mapping in <code>.speclens.json</code> if its outputs are stored elsewhere.`}</p></section>`;
  return `<main class="page-content extension-artifacts-page"><div class="page-intro simple-intro"><div><div class="eyebrow">EXTENSION OUTPUT</div><h1>Extension artifacts</h1><p>Browse and edit one extension at a time. Raw text is available for every artifact, with structured fields when an adapter is available.</p></div><span class="subtle-tag">${editState}</span></div>${selection}<section class="extension-artifact-selection"><div><span class="eyebrow">SELECTED EXTENSION</span><h2>${escapeHtml(selectedGroup.name)}</h2><p>${selectedArtifacts.length} ${selectedArtifacts.length === 1 ? "artifact" : "artifacts"}${selectedGroup.installed ? " · installed in Spec Kit" : " · discovered by output path"}${selectedGroup.unassigned ? " · files without an extension mapping" : ""}</p></div></section>${selectedContent}</main>`;
}

function focusPageStart() {
  const mainContent = app?.querySelector("main");
  mainContent?.focus({ preventScroll: true });
  globalThis.window?.scrollTo?.({ top: 0, behavior: "instant" });
}

function featurePage() {
  const feature = currentFeature();
  if (!feature) return featuresPage();
  const documents = feature.documents || [];
  const docs = documents.map(document => ({
    key: document.type === "contract" || document.type === "checklist" ? document.path : document.type,
    label: document.type === "contract" || document.type === "checklist"
      ? document.path.slice(`specs/${feature.slug}/`.length)
      : docLabels[document.type] || document.type,
    document
  })).sort((left, right) => {
    const order = ["spec", "plan", "tasks", "research", "data-model", "api-contract", "quickstart", "checklist", "contract"];
    const leftOrder = order.indexOf(left.document.type);
    const rightOrder = order.indexOf(right.document.type);
    return (leftOrder < 0 ? order.length : leftOrder) - (rightOrder < 0 ? order.length : rightOrder)
      || left.key.localeCompare(right.key);
  });
  const activeDocument = documents.find(document => document.path === state.doc || document.type === state.doc);
  const doc = activeDocument?.content || feature.docs?.[state.doc] || "";
  const documentKey = activeDocument?.path === state.doc ? state.doc : activeDocument?.type || state.doc;
  const isPlainText = activeDocument?.type === "contract" && !/\.md$/i.test(activeDocument.path);
  const firstHeading = [...doc.matchAll(/^(#{1,6})[ \t]+([^\r\n]+?)[ \t]*$/gm)]
    .find(match => doc.slice(0, match.index).trim() === "");
  const firstHeadingTitle = firstHeading?.[2].replace(/[ \t]+#+[ \t]*$/, "").trim();
  const firstHeadingLine = firstHeading ? doc.slice(0, firstHeading.index).split(/\r?\n/).length : null;
  const repeatsFeatureTitle = firstHeading?.[1].length === 1
    && firstHeadingTitle.replace(/\s+/g, " ").toLocaleLowerCase() === feature.name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
  const documentWithoutPageTitle = repeatsFeatureTitle ? doc.replace(firstHeading[0], "") : doc;
  const readerDoc = repeatsFeatureTitle && Number(state.sourceLine) !== firstHeadingLine ? documentWithoutPageTitle : doc;
  const summaryText = readerDoc.match(/^#{1,6}[ \t]+Summary[ \t]*\r?\n+([\s\S]*?)(?=\r?\n[ \t]*\r?\n|\r?\n#{1,6}[ \t]+|$)/im)?.[1] || "";
  const normalizeSummary = text => String(text || "").replace(/[`*_~]/g, "").replace(/\s+/g, " ").trim().toLocaleLowerCase();
  const showFeatureDescription = Boolean(feature.description)
    && (!summaryText || normalizeSummary(summaryText) !== normalizeSummary(feature.description));
  const storyMatches = feature.userStories || [];
  const visualStories = storyMatches.map(story => ({
    ...story,
    relatedRequirements: getStoryRelatedRequirements(story)
  }));
  const apiOperations = activeDocument?.type === "api-contract"
    ? extractApiOperations(state.project).filter(operation => operation.featureSlug === feature.slug)
    : [];
  const operationHeadingIds = new Map(apiOperations.map(operation => [
    Number(operation.source?.line),
    slugify(`${operation.method || ""} ${operation.path || ""} ${operation.title || ""}`)
  ]));
  const toc = isPlainText ? [] : extractMarkdownHeadings(readerDoc, operationHeadingIds);
  const headingIds = new Map(toc.map(({ line, id }) => [line, id]));
  const reqMatches = feature.requirements || [];
  const isEditing = Boolean(state.editorPath && state.editorPath === activeDocument?.path);
  const readerContent = isEditing
    ? sourceEditorMarkup()
    : isPlainText
      ? renderSourceText(doc, state.sourceLine)
      : readerDoc ? renderMarkdown(readerDoc, { focusLine: state.sourceLine, stories: documentKey === "spec" ? visualStories : [], apiOperations, featureSlug: feature.slug, showStorySourceLinks: false, headingIds })
        : `<div class="empty-state">This feature has no ${escapeHtml(docLabels[state.doc] || state.doc)} document yet.</div>`;
  const sourceFooter = isEditing
    ? `<div class="source-footer">${icon("check", 14)} Editing <code>${escapeHtml(activeDocument.path)}</code> · press Ctrl + S to save</div>`
    : `<div class="source-footer">${icon("file", 14)} Source: <code>${escapeHtml(state.sourcePath || activeDocument?.path || `specs/${feature.slug}/${state.doc}.md`)}</code><span> · </span>${state.sourceLine ? `Line ${state.sourceLine} · ` : ""}${editApiEnabled ? "Connected to local project" : "Read-only preview"}</div>`;
  return `<main class="page-content feature-page"><div class="feature-hero"><div class="feature-crumb"><button data-page="features">Features</button>${icon("chevron", 14)}</div><div class="feature-title-row"><div><div class="feature-title-meta"><span class="feature-id">${escapeHtml(feature.id || "SPEC")}</span><span class="status-pill ${feature.progress === 100 ? "complete" : "in-progress"}"><i></i>${feature.progress === 100 ? "Complete" : "In progress"}</span></div><h1>${escapeHtml(feature.name)}</h1>${showFeatureDescription ? `<p>${escapeHtml(feature.description)}</p>` : ""}</div>${editApiEnabled && !isEditing ? `<div class="feature-title-actions">${editSourceControl(activeDocument?.path, state.sourceLine, "Edit source")}</div>` : ""}</div><div class="feature-summary"><span>${icon("file", 15)} ${docs.length} documents</span><span>${icon("requirements", 15)} ${reqMatches.length} requirements</span><span>${icon("spark", 15)} ${storyMatches.length} user stories</span><span class="feature-progress-label">Progress <b>${feature.progress || 0}%</b></span></div><div class="progress-track hero-track"><i style="width:${feature.progress || 0}%"></i></div></div>
    <div class="reader-layout"><div class="doc-tabs-shell" data-doc-tabs-shell><button type="button" class="doc-scroll-button doc-scroll-left" data-doc-scroll="left" data-editor-control aria-label="Scroll documents left" disabled>${icon("chevron", 16)}</button><div class="doc-tabs" data-feature-doc-tabs role="group" aria-label="Feature documents">${docs.map(({ key, label }) => `<button type="button" class="doc-tab" data-doc="${escapeHtml(key)}" title="${escapeHtml(label)}" aria-current="${key === state.doc ? "page" : "false"}">${icon("file", 15)}<span class="doc-tab-label">${escapeHtml(label)}</span></button>`).join("")}</div><button type="button" class="doc-scroll-button doc-scroll-right" data-doc-scroll="right" data-editor-control aria-label="Scroll documents right" disabled>${icon("chevron", 16)}</button></div><section class="reader-main">${state.sourceLine ? `<div class="source-line-notice" role="status">${icon("spark", 15)} Opened source location · line <strong>${state.sourceLine}</strong> · <code>${escapeHtml(state.sourcePath)}</code></div>` : ""}${isEditing ? readerContent : `<article class="markdown-reader">${readerContent}</article>`}${sourceFooter}</section><aside class="reader-aside"><nav class="aside-card toc-card" aria-label="On this page"><div class="toc-heading"><div class="aside-title">ON THIS PAGE</div><span class="toc-count">${toc.length}</span></div>${toc.length ? `<ol class="toc-list">${toc.map(({ title, level, id }, index) => `<li class="toc-item toc-level-${level}"><a class="toc-link" href="#${escapeHtml(id)}"><span class="toc-index" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span><span class="toc-link-text">${escapeHtml(title)}</span></a></li>`).join("")}</ol>` : `<span class="muted">No headings found</span>`}</nav><div class="aside-card"><div class="aside-title">AT A GLANCE</div><div class="aside-stat"><span>Requirements</span><strong>${reqMatches.length}</strong></div><div class="aside-stat"><span>User stories</span><strong>${storyMatches.length}</strong></div><div class="aside-stat"><span>Completion</span><strong>${feature.progress || 0}%</strong></div></div><div class="aside-tip">${icon("spark", 16)}<span>Your Markdown file remains the source of truth for this feature.</span></div></aside></div></main>`;
}

function constitutionPage() {
  const constitution = state.project.constitution?.content || "";
  const constitutionPath = state.project.constitution?.path || loadedSnapshot?.files?.find(file => /^(?:constitution\.md|\.specify\/memory\/constitution\.md)$/i.test(file.path))?.path || "";
  const isEditing = Boolean(state.editorPath && state.editorPath === constitutionPath);
  const sourceNotice = state.sourceLine && state.sourcePath ? `<div class="source-line-notice" role="status">${icon("spark", 15)} Opened source location · line <strong>${state.sourceLine}</strong> · <code>${escapeHtml(state.sourcePath)}</code></div>` : "";
  const constitutionContent = isEditing ? sourceEditorMarkup() : constitution ? renderMarkdown(constitution, { focusLine: state.sourceLine }) : `<div class="empty-state">No constitution.md was found. Add one to your Spec Kit memory folder.</div>`;
  return `<main class="page-content constitution-page"><div class="page-intro simple-intro"><div><div class="eyebrow">PROJECT GOVERNANCE</div><h1>Constitution</h1><p>The principles and constraints that guide every decision in this project.</p></div>${editApiEnabled && !isEditing ? `<div class="constitution-heading-actions">${editSourceControl(constitutionPath, null, "Edit constitution")}</div>` : ""}</div><div class="constitution-layout"><div class="constitution-cover"><div class="cover-mark">${icon("constitution", 26)}</div><span class="eyebrow">PROJECT CONSTITUTION</span><h2>${escapeHtml(state.project.name)}</h2><p>Engineering principles</p><div class="cover-rule"></div><small>Loaded directly from your project</small></div>${isEditing ? `<div class="constitution-editor">${sourceNotice}${constitutionContent}</div>` : `<article class="markdown-reader constitution-reader">${sourceNotice}${constitutionContent}</article>`}</div></main>`;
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
  const featureLabel = scope === "*" ? `<span class="traceability-node-feature">${escapeHtml(node.feature)}</span>` : "";
  const stateLabel = node.unlinked ? `<span class="traceability-node-state">No direct link</span>` : "";
  const ariaLabel = `Open ${typeLabel.toLowerCase()} ${identifier}${node.unlinked ? ", no direct link authored" : ""}: ${node.label} in ${node.feature}, line ${node.source.line}`;
  return `<button type="button" class="traceability-map-node ${escapeHtml(node.type)} ${node.unlinked ? "unlinked" : ""}" style="left:${node.x}px;top:${node.y}px;width:${node.width}px;height:${GRAPH_NODE_HEIGHT}px" data-traceability-open="true" data-traceability-feature="${escapeHtml(node.featureSlug)}" data-traceability-path="${escapeHtml(node.source.path)}" data-traceability-line="${node.source.line}" aria-label="${escapeHtml(ariaLabel)}"><span class="traceability-map-node-type">${typeLabel}</span><span class="traceability-map-node-id"><code>${escapeHtml(identifier)}</code>${stateLabel}${featureLabel}</span><strong>${escapeHtml(node.label)}</strong><span class="traceability-map-source">${escapeHtml(node.source.path)} · line ${node.source.line}</span></button>`;
}

function graphEdgeMarkup(edge) {
  const middleX = edge.labelPosition?.x ?? (edge.from.x + edge.nodeWidth + edge.to.x) / 2;
  const middleY = edge.labelPosition?.y ?? (edge.startY + edge.endY) / 2 - 7;
  const label = `${edge.identifier}: ${edge.from.feature} ${edge.from.type} to ${edge.to.type}`;
  const ariaLabel = `Open evidence for ${edge.identifier}, ${edge.from.type} ${edge.from.label} to ${edge.to.type} ${edge.to.label}, ${edge.source.path} line ${edge.source.line}`;
  return `<g class="traceability-graph-edge" data-traceability-edge="true" data-traceability-open="true" data-traceability-feature="${escapeHtml(edge.featureSlug)}" data-traceability-path="${escapeHtml(edge.source.path)}" data-traceability-line="${edge.source.line}" role="button" tabindex="0" aria-label="${escapeHtml(ariaLabel)}"><title>${escapeHtml(label)} · ${escapeHtml(edge.source.path)} line ${edge.source.line}</title><path class="traceability-edge-visible" d="${edge.path}" marker-end="url(#traceability-arrow)"/><path class="traceability-edge-hit" d="${edge.path}"/><text x="${middleX}" y="${middleY}" aria-hidden="true">${escapeHtml(edge.identifier)}</text></g>`;
}

function traceabilityGraphMarkup(graph, scope) {
  const columnHeaders = graph.columns.map(column => `<div class="traceability-graph-column-label" style="left:${column.x}px;width:${graph.nodeWidth}px">${escapeHtml(column.label)}</div>`).join("");
  const edgeMarkup = graph.edges.map(graphEdgeMarkup).join("");
  const nodeMarkup = graph.nodes.map(node => graphNodeMarkup(node, scope)).join("");
  if (!graph.nodes.length) return `<div class="traceability-empty">${icon("traceability", 22)}<strong>No explicit relationships have been authored.</strong><p>Load a feature specification to see requirements and their documented relationships.</p><p>To guide future documents written with Claude Code, run <code>speclens agent setup</code> from the project root.</p></div>`;
  const emptyEdges = graph.edges.length ? "" : '<div class="traceability-map-empty-note">No explicit relationships have been authored. Requirements appear as isolated nodes; no edges are inferred.</div><aside class="traceability-agent-setup"><strong>Writing specs with Claude Code?</strong><p>Run <code>speclens agent setup</code> once from the project root to install the traceability skill.</p><small>Use <code>--project &lt;directory&gt;</code> from elsewhere. Existing documents need explicit IDs before links appear.</small></aside>';
  return `${emptyEdges}<div class="traceability-graph-scroll" role="region" aria-label="Scrollable traceability graph" tabindex="0"><div class="traceability-graph-scene" role="group" aria-label="Traceability graph. Only explicit references are shown." style="width:${graph.width}px;height:${graph.height}px">${columnHeaders}<svg class="traceability-graph-svg" width="${graph.width}" height="${graph.height}" viewBox="0 0 ${graph.width} ${graph.height}" role="img" aria-label="Explicit relationship edges"><defs><marker id="traceability-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z"/></marker></defs>${edgeMarkup}</svg>${nodeMarkup}</div></div><div class="traceability-graph-legend"><span><i class="story-mark"></i>User story</span><span><i class="task-mark"></i>Task</span><span><i class="requirement-mark"></i>Requirement</span><span><i class="unlinked-mark"></i>Requirement without direct links</span></div>`;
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
  const filtered = filterRequirements(all, state.query, state.requirementFilter);
  const pageSize = typeof window !== "undefined" && window.innerWidth <= 600 ? 12 : 20;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(state.requirementPage, pageCount - 1);
  const pageItems = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const firstItem = filtered.length ? page * pageSize + 1 : 0;
  const lastItem = Math.min((page + 1) * pageSize, filtered.length);
  const pagination = pageCount > 1
    ? `<nav class="requirements-pagination" aria-label="Requirements pages"><span>Page ${page + 1} of ${pageCount}</span><div><button type="button" class="requirements-page-button" data-requirement-page="${page - 1}" ${page === 0 ? "disabled" : ""}>Previous</button><button type="button" class="requirements-page-button" data-requirement-page="${page + 1}" ${page >= pageCount - 1 ? "disabled" : ""}>Next ${icon("arrow", 13)}</button></div></nav>`
    : "";
  return `<main class="page-content requirements-page"><div class="page-intro simple-intro"><div><div class="eyebrow">TRACEABILITY</div><h1>Requirements</h1><p>One searchable view of what the product must do, wherever it’s documented.</p></div><span class="counter-chip">${filtered.length} found</span></div>${renderValidationPanel(issues)}<section class="requirements-panel"><div class="requirements-toolbar"><div class="filter-pills">${["All", "Functional", "Non-functional"].map(filter => `<button class="filter-pill ${state.requirementFilter === filter ? "active" : ""}" data-filter="${filter}">${filter}</button>`).join("")}</div><div class="table-search">${icon("search", 15)}<input id="requirement-search" name="requirement-search" type="search" aria-label="Filter requirements" autocomplete="off" placeholder="Filter requirements…" value="${escapeHtml(state.query)}"></div></div><div class="req-table"><div class="req-row req-header"><span>ID</span><span>REQUIREMENT</span><span>FEATURE</span><span>TYPE</span><span></span></div>${filtered.length ? pageItems.map(req => `<button class="req-row" data-requirement="${escapeHtml(req.id)}"><span><code class="req-id">${escapeHtml(req.id)}</code></span><span class="req-description">${escapeHtml(req.description)}</span><span class="req-feature">${escapeHtml(req.feature)}</span><span><span class="type-chip ${req.type === "Functional" ? "functional" : "nonfunctional"}">${req.type}</span></span><span>${icon("chevron", 15)}</span></button>`).join("") : `<div class="table-empty">No requirements match this filter.</div>`}</div><div class="table-foot">Showing ${firstItem}–${lastItem} of ${filtered.length} requirements <span>Derived from specification text</span></div>${pagination}</section><div class="info-banner">${icon("spark", 16)} <span>Requirement IDs are read from your Markdown. SpecLens keeps each item linked to its source feature.</span></div></main>${state.selectedRequirement ? requirementDialog(state.selectedRequirement) : ""}`;
}

export function filterRequirements(requirements, query = "", type = "All") {
  const normalizedQuery = query.trim().toLowerCase();
  const idQuery = normalizedQuery.replace(/[-_]/g, "");
  const isIdQuery = /^(?:n?fr|req)\d*$/i.test(idQuery);
  return requirements.filter(req => {
    if (type !== "All" && req.type !== type) return false;
    if (!normalizedQuery) return true;
    if (isIdQuery) return req.id.replace(/[-_]/g, "").toLowerCase().startsWith(idQuery);
    return `${req.id} ${req.description} ${req.feature}`.toLowerCase().includes(normalizedQuery);
  });
}

function requirementDialog(id) {
  const req = getRequirements().find(item => item.id === id);
  if (!req) return "";
  return `<div class="modal-backdrop" data-action="close-requirement"><section class="requirement-dialog" role="dialog" aria-modal="true"><button class="icon-button modal-close" data-action="close-requirement">${icon("close", 17)}</button><span class="eyebrow">${req.type.toUpperCase()} REQUIREMENT</span><code class="req-id large">${escapeHtml(req.id)}</code><h2>${escapeHtml(req.description)}</h2><p>Defined in <strong>${escapeHtml(req.feature)}</strong></p><button class="primary-button" data-open-feature="${escapeHtml(req.featureSlug)}">Open specification ${icon("arrow", 15)}</button></section></div>`;
}

function aboutDialog() {
  if (!state.aboutOpen) return "";
  return `<div class="modal-backdrop about-backdrop" data-about-backdrop><section class="about-dialog" role="dialog" aria-modal="true" aria-labelledby="about-title" tabindex="-1"><span class="about-dialog-mark">${icon("spark", 22)}</span><div class="eyebrow">A VISUAL COMPANION FOR SPEC KIT</div><h2 id="about-title">Understand the work your specs describe.</h2><p>SpecLens reads the Spec Kit artifacts already in your project and brings features, requirements, user stories, tasks, checklists, contracts, and links between them into one navigable workspace.</p><div class="about-dialog-points"><div><strong>Source first</strong><span>Every view points back to the Markdown or contract file that produced it.</span></div><div><strong>Edit in context</strong><span>In local preview, edit the source from its visual page and save it to the project.</span></div><div><strong>Follow a requirement</strong><span>Open Traceability to see which stories and tasks cite an ID, then open its source line.</span></div><div><strong>Review technical files</strong><span>Contracts groups API guidance and schema files by feature; it displays their source without claiming schema validation.</span></div><div><strong>Browse extension outputs</strong><span>Extension files keeps each tool’s outputs in a separate view, with raw text editing and optional structured adapters.</span></div><div><strong>Evidence stays honest</strong><span>SpecLens displays what is present; it does not claim that a Spec Kit command ran or that a review passed.</span></div></div><button class="primary-button" data-action="close-about">Back to the project</button></section></div>`;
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

function resolveDiagramScope(project, requestedScope) {
  const features = project?.features || [];
  const scope = requestedScope ?? state.diagramFeature;
  return scope === "*" || features.some(feature => feature.slug === scope)
    ? scope
    : "*";
}

function diagramScopeControls(project, scope, count) {
  const options = [`<option value="*" ${scope === "*" ? "selected" : ""}>All features</option>`, ...(project.features || []).map(feature => `<option value="${escapeHtml(feature.slug)}" ${scope === feature.slug ? "selected" : ""}>${escapeHtml(feature.name)}</option>`)].join("");
  const featureCount = scope === "*" ? (project.features || []).length : (project.features || []).filter(feature => feature.slug === scope).length;
  return `<section class="diagram-controls"><label for="diagram-feature-scope">Feature</label><select id="diagram-feature-scope" aria-label="Filter diagrams by feature" data-diagram-scope>${options}</select><span class="diagram-scope-summary">${count} ${count === 1 ? "diagram" : "diagrams"} <span>across ${featureCount} ${featureCount === 1 ? "feature" : "features"}</span></span></section>`;
}

export function renderArchitecturePage(project = state.project, options = {}) {
  const scope = resolveDiagramScope(project, options.scope);
  const diagrams = extractMermaidDiagrams(project).filter(diagram => scope === "*" || diagram.featureSlug === scope);
  const selectedId = options.diagramId || state.selectedDiagramId;
  const selected = diagrams.find(diagram => diagram.id === selectedId) || diagrams[0] || null;
  const controls = diagramScopeControls(project, scope, diagrams.length);
  const sourceAction = selected && editApiEnabled
    ? editSourceControl(selected.source.path, selected.source.line, "Edit source")
    : selected
      ? `<button type="button" class="diagram-source-action" data-diagram-source data-feature="${escapeHtml(selected.featureSlug)}" data-path="${escapeHtml(selected.source.path)}" data-line="${selected.source.line}">${icon("arrow", 15)}<span>Open source</span></button>`
      : "";
  const diagramTabs = selected ? `<div class="diagram-tabs-shell doc-tabs-shell" data-diagram-tabs-shell>
      <button type="button" class="doc-scroll-button diagram-scroll-button" data-diagram-scroll="left" aria-label="Scroll diagram tabs left" disabled>${icon("chevron", 16)}</button>
      <div class="doc-tabs diagram-tabs" data-diagram-tabs role="tablist" aria-label="Project diagrams">
        ${diagrams.map((diagram, index) => `<button type="button" class="doc-tab diagram-tab" id="diagram-tab-${index}" role="tab" data-diagram-tab data-diagram-index="${index}" data-diagram-id="${escapeHtml(diagram.id)}" aria-controls="diagram-panel" aria-selected="${diagram.id === selected.id}" tabindex="${diagram.id === selected.id ? "0" : "-1"}" title="${escapeHtml(`${diagram.feature} · ${diagram.title}`)}"><span class="diagram-tab-copy"><span class="diagram-tab-title">${escapeHtml(diagram.title)}</span><span class="diagram-tab-feature">${escapeHtml(diagram.feature)}</span></span><span class="diagram-type-tag">${escapeHtml(diagram.kindLabel)}</span></button>`).join("")}
      </div>
      <button type="button" class="doc-scroll-button diagram-scroll-button" data-diagram-scroll="right" aria-label="Scroll diagram tabs right" disabled>${icon("chevron", 16)}</button>
    </div>` : `<section class="diagram-empty" aria-labelledby="diagram-empty-title"><div class="diagram-empty-mark">${icon("architecture", 22)}</div><h2 id="diagram-empty-title">No diagrams documented yet</h2><p>SpecLens displays Mermaid diagrams authored in feature documents. It keeps the original files as the source of truth and does not infer diagrams from prose.</p><div class="diagram-empty-help"><strong>Want your coding agent to create them?</strong><span>Ask it for one or more diagrams based on the feature documents.</span><code>Claude Code: speclens agent setup</code><small>The SpecLens Diagrams skill keeps each diagram tied to its source.</small></div><button type="button" class="quiet-button" data-page="features">Browse feature documents ${icon("arrow", 14)}</button></section>`;
  const selectedMarkup = selected ? `<section class="diagram-panel" id="diagram-panel" role="tabpanel" aria-labelledby="diagram-tab-${diagrams.indexOf(selected)}" tabindex="0" data-diagram-panel>
      <header class="diagram-panel-heading"><div class="diagram-panel-title"><span class="diagram-type-tag">${escapeHtml(selected.kindLabel)}</span><h2>${escapeHtml(selected.title)}</h2><p>${escapeHtml(selected.feature)} <span aria-hidden="true">·</span> <code>${escapeHtml(selected.source.path)}</code> <span>line ${selected.source.line}</span></p></div>${sourceAction}</header>
      <div class="diagram-canvas" data-diagram-render data-diagram-id="${escapeHtml(selected.id)}" role="region" aria-label="${escapeHtml(`${selected.kindLabel}: ${selected.title}`)}" aria-busy="true"><span class="diagram-loading">Loading diagram…</span></div>
      <details class="diagram-source-code"><summary>View Mermaid source</summary><pre><code>${escapeHtml(selected.code)}</code></pre></details>
    </section>` : "";
  return `<main class="page-content architecture-page diagrams-page"><div class="page-intro simple-intro"><div><h1>Diagrams</h1><p>Explore the diagrams documented across your feature files.</p></div></div>${controls}${diagramTabs}${selectedMarkup}</main>`;
}

function architecturePage() {
  return renderArchitecturePage();
}

let mermaidModulePromise = null;
let diagramRenderVersion = 0;
let mermaidRenderSequence = 0;

function safeMermaidSource(source) {
  return String(source || "")
    .replace(/^\uFEFF/, "")
    .replace(/^\s*---\s*\r?\n[\s\S]*?\r?\n---\s*(?:\r?\n|$)/, "")
    .replace(/%%\{[\s\S]*?\}%%/g, "");
}

async function renderActiveDiagram() {
  const target = app?.querySelector("[data-diagram-render]");
  if (!target || state.page !== "architecture") return;
  const version = ++diagramRenderVersion;
  const diagram = extractMermaidDiagrams(state.project).find(candidate => candidate.id === target.dataset.diagramId);
  if (!diagram) return;
  target.setAttribute("aria-busy", "true");
  target.innerHTML = '<span class="diagram-loading">Loading diagram…</span>';
  try {
    mermaidModulePromise ||= import("./vendor/mermaid/mermaid.esm.min.mjs");
    const module = await mermaidModulePromise;
    if (version !== diagramRenderVersion || !target.isConnected) return;
    const mermaid = module.default;
    const palette = state.dark
      ? { background: "#172630", primaryColor: "#223845", primaryTextColor: "#edf3f6", primaryBorderColor: "#7097af", lineColor: "#9bb2c0", secondaryColor: "#253d49", tertiaryColor: "#2c4550" }
      : { background: "#ffffff", primaryColor: "#e9f1f7", primaryTextColor: "#203442", primaryBorderColor: "#6386a1", lineColor: "#60798b", secondaryColor: "#f1f5f7", tertiaryColor: "#f8fafb" };
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      theme: "base",
      themeVariables: { ...palette, fontFamily: '"DM Sans", sans-serif', fontSize: "14px" },
      flowchart: { useMaxWidth: true, htmlLabels: false, curve: "linear" },
      sequence: { useMaxWidth: true, htmlLabels: false }
    });
    const result = await mermaid.render(`speclens-diagram-${++mermaidRenderSequence}`, safeMermaidSource(diagram.code));
    if (version !== diagramRenderVersion || !target.isConnected) return;
    target.innerHTML = result.svg;
    target.removeAttribute("aria-busy");
  } catch {
    if (version !== diagramRenderVersion || !target.isConnected) return;
    target.innerHTML = `<div class="diagram-render-error"><strong>Couldn't render this diagram.</strong><span>Its Mermaid source is still available below, and you can open it in the document.</span></div>`;
    target.removeAttribute("aria-busy");
  }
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

function renderHistoryChange(change, project, { expanded = false } = {}) {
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
    ? (() => {
      const additions = visibleLines.filter(line => line.startsWith("+")).length;
      const removals = visibleLines.filter(line => line.startsWith("-")).length;
      return `<details class="history-change-diff"${expanded ? " open" : ""}><summary><span>Review diff</span><small>${additions} added · ${removals} removed</small>${icon("chevron", 14)}</summary><pre class="history-diff" aria-label="Text diff">${visibleLines.map(renderHistoryDiffLine).join("")}</pre></details>`;
    })()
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
    ? visibleChanges.map((change, index) => renderHistoryChange(change, project, { expanded: index === 0 })).join("")
    : `<p class="history-diff-empty">This revision has no documents in the current filter.</p>`;
  return `<section class="history-detail" aria-label="Selected revision"><header class="history-detail-heading"><div><span class="eyebrow">REVISION ${escapeHtml(revision.shortHash)}</span><h2>${escapeHtml(revision.subject || "Untitled revision")}</h2><p>${escapeHtml(revision.author)} · ${escapeHtml(date)}</p></div><span class="history-baseline">${baseline}</span></header><div class="history-detail-changes">${changes}</div></section>`;
}

export function renderHistoryPage(project = state.project, options = {}) {
  const history = project?.history;
  const intro = `<div class="page-intro simple-intro"><div><div class="eyebrow">SPEC EVOLUTION</div><h1>History</h1><p>Follow committed changes to the specification documents Spec Kit creates.</p></div><span class="subtle-tag">LOCAL GIT SNAPSHOT</span></div>`;
  if (!history) {
    return `<main class="page-content history-page">${intro}<div class="history-callout">${icon("clock", 18)}<div><strong>Git history is available in the local CLI.</strong><p>Folder loading does not include Git history. Run <code>pnpm exec speclens preview --project &lt;directory&gt;</code> to inspect committed specification changes.</p></div></div></main>`;
  }
  if (history.status === "unavailable") {
    return `<main class="page-content history-page">${intro}<div class="history-callout">${icon("clock", 18)}<div><strong>Specification history is unavailable.</strong><p>${escapeHtml(history.reason)} Start SpecLens from a local checkout with <code>pnpm speclens preview --project &lt;directory&gt;</code>. Current files and the other views remain available.</p></div></div></main>`;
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
      return `<button type="button" class="history-revision ${selected?.hash === revision.hash ? "selected" : ""}" data-history-revision="${escapeHtml(revision.hash)}" aria-pressed="${selected?.hash === revision.hash}"><span class="timeline-dot ${selected?.hash === revision.hash ? "current" : ""}"></span><span class="history-copy"><strong>${escapeHtml(revision.subject || "Untitled revision")}${revision.isMerge ? ` <span class="history-merge">MERGE</span>` : ""}</strong><small>${escapeHtml(revision.author)} · ${escapeHtml(Number.isFinite(Date.parse(revision.authoredAt)) ? formatDate(revision.authoredAt) : revision.authoredAt)}</small><span class="history-revision-paths">${visiblePaths.map(escapeHtml).join(" · ")}</span></span><code>${escapeHtml(revision.shortHash)}</code></button>`;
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
    case "extensions": return renderExtensionArtifactsPage();
    case "stories": return renderUserStoriesPage();
    case "clarifications": return renderClarificationsPage();
    case "checklists": return renderChecklistsPage();
    case "contracts": return renderContractsPage();
    case "workflow": return renderWorkflowPage();
    case "tasks": return renderTasksPage();
    case "kpis": return renderKpisPage();
    case "reader": return featurePage();
    case "source": return sourcePage();
    case "constitution": return constitutionPage();
    case "requirements": return requirementsPage();
    case "traceability": return renderTraceabilityPage();
    case "architecture": return architecturePage();
    case "history": return historyPage();
    default: return overviewPage();
  }
}

const NAVIGATION_HISTORY_KEY = "speclensNavigation";
const NAVIGATION_PAGES = new Set([
  "overview", "features", "stories", "clarifications", "checklists", "contracts", "extensions", "workflow", "kpis",
  "tasks", "reader", "source", "constitution", "requirements", "traceability", "architecture", "history"
]);
const NAVIGATION_FIELDS = ["page", "featureSlug", "doc", "selectedRequirement", "sourceLine", "sourcePath", "sourceReturnPage", "extensionScope"];
let navigationHistoryInitialized = false;
let navigationRestoreInProgress = false;
let lastNavigationSignature = "";

function captureNavigationState() {
  return Object.fromEntries(NAVIGATION_FIELDS.map(field => [field, state[field] ?? null]));
}

function navigationSignature(navigation = captureNavigationState()) {
  return JSON.stringify(NAVIGATION_FIELDS.map(field => navigation[field] ?? null));
}

function restoreNavigationState(navigation) {
  if (!navigation || typeof navigation !== "object" || !NAVIGATION_PAGES.has(navigation.page)) return false;

  const feature = state.project.features.find(candidate => candidate.slug === navigation.featureSlug);
  if (navigation.page === "reader" && !feature) return false;
  if (navigation.page === "source" && !sourceFile(navigation.sourcePath)) return false;

  state.page = navigation.page;
  if (feature) state.featureSlug = feature.slug;
  if (feature) {
    const document = feature.documents.find(candidate => candidate.type === navigation.doc || candidate.path === navigation.doc);
    if (document) state.doc = document.type === "contract" || document.type === "checklist" ? document.path : document.type;
    else if (feature.documents.some(candidate => candidate.type === "spec")) state.doc = "spec";
  }
  state.selectedRequirement = navigation.selectedRequirement || null;
  state.sourceLine = Number.isInteger(Number(navigation.sourceLine)) && Number(navigation.sourceLine) > 0 ? Number(navigation.sourceLine) : null;
  state.sourcePath = typeof navigation.sourcePath === "string" ? navigation.sourcePath : "";
  state.sourceReturnPage = NAVIGATION_PAGES.has(navigation.sourceReturnPage) ? navigation.sourceReturnPage : "";
  state.extensionScope = typeof navigation.extensionScope === "string" ? navigation.extensionScope : "";
  state.query = "";
  state.aboutOpen = false;
  state.toast = "";
  return true;
}

function syncBrowserNavigation() {
  const browserHistory = globalThis.history;
  if (!app || !browserHistory?.replaceState || !browserHistory?.pushState) return;

  const navigation = captureNavigationState();
  const signature = navigationSignature(navigation);
  if (navigationRestoreInProgress) {
    navigationRestoreInProgress = false;
    navigationHistoryInitialized = true;
    lastNavigationSignature = signature;
    return;
  }

  try {
    const currentEntry = browserHistory.state && typeof browserHistory.state === "object" ? browserHistory.state : {};
    if (!navigationHistoryInitialized) {
      browserHistory.replaceState({ ...currentEntry, [NAVIGATION_HISTORY_KEY]: navigation }, "");
      navigationHistoryInitialized = true;
    } else if (signature !== lastNavigationSignature) {
      browserHistory.pushState({ ...currentEntry, [NAVIGATION_HISTORY_KEY]: navigation }, "");
    }
    lastNavigationSignature = signature;
  } catch {
    // Keep SpecLens usable in browsers or embedded contexts that block History API updates.
  }
}

function handleBrowserBackForward(event) {
  const navigation = event.state?.[NAVIGATION_HISTORY_KEY];
  if (!navigation || navigationSignature(navigation) === navigationSignature()) return;

  if (editorHasChanges() && !globalThis.confirm?.("You have unsaved source changes. Discard them and continue?")) {
    globalThis.history?.forward?.();
    return;
  }
  clearSourceEditor();
  if (!restoreNavigationState(navigation)) return;
  navigationRestoreInProgress = true;
  render();
  focusPageStart();
}

function syncFeatureDocumentTabs(revealCurrent = true) {
  const shell = app?.querySelector("[data-doc-tabs-shell]");
  const tabs = shell?.querySelector("[data-feature-doc-tabs]");
  const leftButton = shell?.querySelector('[data-doc-scroll="left"]');
  const rightButton = shell?.querySelector('[data-doc-scroll="right"]');
  if (!shell || !tabs || !leftButton || !rightButton) return;
  tabs.setAttribute("aria-label", "Feature documents. Use Control+Alt+Left or Right Arrow to switch documents.");
  tabs.setAttribute("aria-keyshortcuts", "Control+Alt+ArrowLeft Control+Alt+ArrowRight");

  shell.classList.remove("is-overflowing");
  const isOverflowing = tabs.scrollWidth > tabs.clientWidth + 1;
  shell.classList.toggle("is-overflowing", isOverflowing);

  if (revealCurrent && isOverflowing) {
    const activeTab = tabs.querySelector('.doc-tab[aria-current="page"]');
    if (activeTab) {
      const tabsBounds = tabs.getBoundingClientRect();
      const activeBounds = activeTab.getBoundingClientRect();
      if (activeBounds.left < tabsBounds.left) tabs.scrollLeft -= tabsBounds.left - activeBounds.left;
      else if (activeBounds.right > tabsBounds.right) tabs.scrollLeft += activeBounds.right - tabsBounds.right;
    }
  }

  const updateButtons = () => {
    const maxScroll = Math.max(0, tabs.scrollWidth - tabs.clientWidth);
    leftButton.disabled = !shell.classList.contains("is-overflowing") || tabs.scrollLeft <= 1;
    rightButton.disabled = !shell.classList.contains("is-overflowing") || tabs.scrollLeft >= maxScroll - 1;
  };
  tabs.addEventListener("scroll", updateButtons, { passive: true });
  updateButtons();
}

function syncDiagramTabs(revealCurrent = true) {
  const shell = app?.querySelector("[data-diagram-tabs-shell]");
  const tabs = shell?.querySelector("[data-diagram-tabs]");
  const leftButton = shell?.querySelector('[data-diagram-scroll="left"]');
  const rightButton = shell?.querySelector('[data-diagram-scroll="right"]');
  if (!shell || !tabs || !leftButton || !rightButton) return;

  shell.classList.remove("is-overflowing");
  const isOverflowing = tabs.scrollWidth > tabs.clientWidth + 1;
  shell.classList.toggle("is-overflowing", isOverflowing);
  if (revealCurrent && isOverflowing) {
    const activeTab = tabs.querySelector('.diagram-tab[aria-selected="true"]');
    if (activeTab) {
      const bounds = tabs.getBoundingClientRect();
      const activeBounds = activeTab.getBoundingClientRect();
      if (activeBounds.left < bounds.left) tabs.scrollLeft -= bounds.left - activeBounds.left;
      else if (activeBounds.right > bounds.right) tabs.scrollLeft += activeBounds.right - bounds.right;
    }
  }
  const updateButtons = () => {
    const maxScroll = Math.max(0, tabs.scrollWidth - tabs.clientWidth);
    leftButton.disabled = !shell.classList.contains("is-overflowing") || tabs.scrollLeft <= 1;
    rightButton.disabled = !shell.classList.contains("is-overflowing") || tabs.scrollLeft >= maxScroll - 1;
  };
  tabs.addEventListener("scroll", updateButtons, { passive: true });
  updateButtons();
}

function render() {
  if (!app || !globalThis.document?.body) return;
  globalThis.document.documentElement.style.colorScheme = state.dark ? "dark" : "light";
  globalThis.document.documentElement.dataset.theme = state.dark ? "dark" : "light";
  const themeColor = globalThis.document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = state.dark ? "#142630" : "#f3f6f7";
  globalThis.document.body.classList.toggle("dark", state.dark);
  const errorNotice = state.errorNotice ? `<div class="toast toast-error" role="alert"><span>${escapeHtml(state.errorNotice.message)}</span><button type="button" class="toast-action" data-action="retry-project">${escapeHtml(state.errorNotice.actionLabel)}</button><button type="button" class="toast-dismiss" data-action="dismiss-error" aria-label="Dismiss error">${icon("close", 15)}</button></div>` : "";
  app.innerHTML = `<a class="skip-link" href="#main-content">Skip to main content</a>${sidebar()}<div class="app-main">${header()}${pageBody()}</div>${state.toast ? `<div class="toast" role="status">${icon("check", 16)}${escapeHtml(state.toast)}</div>` : ""}${errorNotice}${aboutDialog()}`;
  syncFeatureDocumentTabs();
  syncDiagramTabs();
  void renderActiveDiagram();
  const mainContent = app.querySelector("main");
  if (mainContent) {
    mainContent.id = "main-content";
    mainContent.tabIndex = -1;
  }
  if (globalThis.matchMedia?.("(max-width: 900px)").matches) {
    const activeNavLink = app.querySelector(".sidebar-nav-shell .nav-link.active");
    activeNavLink?.scrollIntoView?.({ behavior: "instant", block: "nearest", inline: "nearest" });
  }
  if (["reader", "source"].includes(state.page) && state.sourceLine) {
    app.querySelector(`[data-source-line="${state.sourceLine}"].source-line-focus`)?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }
  if (state.editorNeedsFocus) {
    const textarea = app.querySelector("#source-editor");
    if (textarea) {
      textarea.focus();
      if (state.editorLine) {
        const lines = state.editorValue.split("\n");
        const offset = lines.slice(0, state.editorLine - 1).reduce((total, line) => total + line.length + 1, 0);
        textarea.setSelectionRange(offset, offset);
        textarea.scrollTop = Math.max(0, (state.editorLine - 4) * 22);
      }
    }
    state.editorNeedsFocus = false;
  }
  if (state.aboutOpen) app.querySelector(".about-dialog")?.focus({ preventScroll: true });
  syncBrowserNavigation();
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
  for (const artifact of state.project.extensionArtifacts || []) items.push({ title: artifact.title, detail: `${artifact.extensionName} · ${artifact.path}`, page: "extensions" });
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
  state.errorNotice = null;
  state.toast = message;
  render();
  setTimeout(() => { if (state.toast === message) { state.toast = ""; render(); } }, 2800);
}

function showProjectError(error, context = "folder") {
  const detail = typeof error === "string" ? error : error?.message || "";
  const errorName = typeof error === "object" ? error?.name : "";
  let message = "SpecLens could not read the project. Check that the folder is accessible and contains readable Spec Kit files, then try again.";
  if (errorName === "NotAllowedError" || errorName === "SecurityError") {
    message = "Folder access was denied. Allow access in the browser prompt, then choose the project folder again.";
  } else if (detail.startsWith(".speclens.json")) {
    message = `${detail} Correct the project mapping, then open the folder again.`;
  } else if (detail.startsWith("Installed Spec Kit extensions")) {
    message = `${detail} Correct .specify/extensions.yml, then open the folder again.`;
  } else if (detail.startsWith(".specify/extensions.yml")) {
    message = `${detail} Correct the extension list, then open the folder again.`;
  } else if (context === "files" && detail) {
    message = `${detail} Choose a folder with supported Spec Kit files, or correct its extension mappings.`;
  }
  state.toast = "";
  state.errorNotice = { message, actionLabel: context === "files" ? "Choose folder" : "Try again" };
  render();
}

export async function parseProject(files) {
  const selected = [...files];
  if (!selected.length) return null;
  const firstPath = (selected[0].webkitRelativePath || selected[0].name || "Local project").replace(/\\/g, "/");
  const rootName = firstPath.split("/")[0] || "Local project";
  const configFile = selected.find(file => {
    const fullPath = (file.webkitRelativePath || file.name || "").replace(/\\/g, "/");
    const segments = fullPath.split("/");
    const relativePath = segments.length > 1 ? segments.slice(1).join("/") : fullPath;
    return relativePath.toLowerCase() === ".speclens.json";
  });
  let extensions = [];
  let installedExtensions = [];
  try {
    extensions = parseExtensionDefinitions(configFile ? await configFile.text() : "");
    const installedConfigFile = selected.find(file => {
      const fullPath = (file.webkitRelativePath || file.name || "").replace(/\\/g, "/");
      const segments = fullPath.split("/");
      const relativePath = segments.length > 1 ? segments.slice(1).join("/") : fullPath;
      return relativePath.toLowerCase() === ".specify/extensions.yml";
    });
    installedExtensions = parseInstalledExtensions(installedConfigFile ? await installedConfigFile.text() : "");
  } catch (error) {
    showProjectError(error, "files");
    return null;
  }
  const projectPaths = selected.map(file => {
    const fullPath = (file.webkitRelativePath || file.name).replace(/\\/g, "/");
    const segments = fullPath.split("/");
    return segments.length > 1 ? segments.slice(1).join("/") : fullPath;
  });
  extensions = inferExtensionDefinitions(projectPaths.map(path => ({ path, content: "" })), extensions);
  const projectFiles = await Promise.all(selected.map(async file => {
    const fullPath = (file.webkitRelativePath || file.name).replace(/\\/g, "/");
    const segments = fullPath.split("/");
    const relativePath = segments.length > 1 ? segments.slice(1).join("/") : fullPath;
    if ([".speclens.json", ".specify/extensions.yml"].includes(relativePath.toLowerCase())
      || !isRecognizedSpecKitPath(relativePath, extensions)) return null;
    return {
      path: relativePath,
      content: await file.text(),
      ...(Number.isFinite(file.lastModified) ? { lastModified: file.lastModified } : {})
    };
  }));
  loadedSnapshot = { name: rootName, files: projectFiles.filter(Boolean), extensions, installedExtensions };
  return parseProjectSnapshot(loadedSnapshot);
}

export function parseProjectSnapshot(snapshot) {
  const model = parseSpecKitProject({
    name: snapshot.name,
    files: snapshot.files,
    extensions: snapshot.extensions || [],
    installedExtensions: snapshot.installedExtensions || []
  });
  return {
    ...model,
    ...(snapshot.history !== undefined ? { history: snapshot.history } : {}),
    source: model.features.length || model.installedExtensions.length ? "Local Spec Kit project" : model.extensionArtifacts.length ? "Local extension artifacts" : "Local Markdown project",
    features: model.features.map(feature => ({
      ...feature,
      updated: Number.isFinite(feature.lastModified) ? `File date ${formatDate(feature.lastModified)}` : "Current workspace"
    }))
  };
}

function activateProject(project, { directoryHandle = null, fileHandles = new Map(), writeMode = "readonly" } = {}) {
  projectDirectoryHandle = directoryHandle;
  projectFileHandles = fileHandles;
  activeProjectWriteMode = directoryHandle ? "browser" : writeMode;
  editApiEnabled = activeProjectWriteMode !== "readonly";
  state.project = project;
  state.errorNotice = null;
  state.page = "overview";
  state.featureSlug = project.features[0]?.slug || "";
  state.traceabilityFeature = project.features[0]?.slug || "*";
  state.diagramFeature = "*";
  state.selectedDiagramId = "";
  state.taskFeatureScope = "*";
  state.taskCompletionFilter = "all";
  state.userStoryFeatureScope = "*";
  state.clarificationFeatureScope = "*";
  state.checklistFeatureScope = "*";
  state.contractFeatureScope = "*";
  state.extensionScope = "";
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
  const loadedKinds = [
    project.features.length ? `${project.features.length} feature${project.features.length === 1 ? "" : "s"}` : "",
    project.extensionArtifacts?.length ? `${project.extensionArtifacts.length} extension artifact${project.extensionArtifacts.length === 1 ? "" : "s"}` : ""
  ].filter(Boolean).join(" and ");
  showToast(`Loaded ${loadedKinds || "project"} from ${project.name}.`);
}

function shouldReadProjectDirectory(pathSegments, name, extensions = []) {
  if ([".git", "node_modules"].includes(name.toLowerCase())) return false;
  const candidatePath = [...pathSegments, name].join("/");
  const loweredCandidatePath = candidatePath.toLowerCase();
  const configuredPathMatch = extensions.some(extension => extension.paths.some(root =>
    root.toLowerCase() === loweredCandidatePath || root.toLowerCase().startsWith(`${loweredCandidatePath}/`) || loweredCandidatePath.startsWith(`${root.toLowerCase()}/`)
  ));
  if (configuredPathMatch) return true;
  if (!pathSegments.length) return name === "specs" || name === ".specify";
  if (pathSegments[0] === "specs") return true;
  if (pathSegments[0] === ".specify") {
    if (pathSegments.length === 1) return name === "memory" || name === "workflows";
    return pathSegments[1] === "workflows";
  }
  return false;
}

async function readProjectDirectory(directoryHandle) {
  const files = [];
  const fileHandles = new Map();
  let extensions = [];
  let installedExtensions = [];
  try {
    const configHandle = await directoryHandle.getFileHandle(".speclens.json");
    extensions = parseExtensionDefinitions(await (await configHandle.getFile()).text());
  } catch (error) {
    if (error?.name !== "NotFoundError") throw error;
  }
  const visit = async (directory, pathSegments = []) => {
    for await (const [name, entry] of directory.entries()) {
      const currentSegments = [...pathSegments, name];
      const relativePath = currentSegments.join("/");
      if (entry.kind === "directory") {
        if (shouldReadProjectDirectory(pathSegments, name, extensions)) await visit(entry, currentSegments);
      } else if (relativePath.toLowerCase() === ".specify/extensions.yml") {
        const file = await entry.getFile();
        installedExtensions = parseInstalledExtensions(await file.text());
      } else if (relativePath.toLowerCase() !== ".speclens.json"
        && (isRecognizedSpecKitPath(relativePath, extensions)
          || (relativePath.toLowerCase().startsWith("specs/") && isSupportedExtensionTextPath(relativePath)))) {
        const file = await entry.getFile();
        files.push({ path: relativePath, content: await file.text(), lastModified: file.lastModified });
        fileHandles.set(relativePath, entry);
      }
    }
  };
  await visit(directoryHandle);
  extensions = inferExtensionDefinitions(files, extensions);
  return { snapshot: { name: directoryHandle.name || "Local project", files, extensions, installedExtensions }, fileHandles };
}

async function openProjectDirectory() {
  if (typeof globalThis.showDirectoryPicker !== "function") {
    folderInput?.click();
    return;
  }
  try {
    const directoryHandle = await globalThis.showDirectoryPicker({ mode: "readwrite" });
    const permission = await directoryHandle.requestPermission({ mode: "readwrite" });
    if (permission !== "granted") {
      showToast("Write access was not granted, so the project was not opened.");
      return;
    }
    const { snapshot, fileHandles } = await readProjectDirectory(directoryHandle);
    const project = parseProjectSnapshot(snapshot);
    if (!project.features.length && !project.constitution && !project.extensionArtifacts.length && !project.installedExtensions?.length) {
      showToast("No supported project or extension artifacts were found in that folder.");
      return;
    }
    loadedSnapshot = snapshot;
    activateProject(project, { directoryHandle, fileHandles });
  } catch (error) {
    if (error?.name === "AbortError") return;
    showProjectError(error);
  }
}

if (app) app.addEventListener("click", async event => {
  const target = event.target.closest("button, a, [data-action], [data-traceability-open]");
  if (!target) {
    if (event.target.closest?.("[data-about-backdrop]") && event.target.matches("[data-about-backdrop]")) {
      state.aboutOpen = false;
      render();
      app.querySelector('[data-action="about"]')?.focus();
      return;
    }
    if (event.target.classList.contains("modal-backdrop")) { state.selectedRequirement = null; render(); }
    return;
  }
  if (target.dataset.action === "scroll-nav") {
    const nav = app.querySelector(".sidebar-nav-shell nav");
    nav?.scrollBy({ left: Math.max(180, nav.clientWidth * 0.8), behavior: "smooth" });
    return;
  }
  if (target.dataset.docScroll) {
    const tabs = app.querySelector("[data-feature-doc-tabs]");
    if (!tabs || target.disabled) return;
    const direction = target.dataset.docScroll === "left" ? -1 : 1;
    const distance = Math.max(140, Math.round(tabs.clientWidth * 0.78));
    const behavior = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    tabs.scrollBy({ left: direction * distance, behavior });
    return;
  }
  if (target.dataset.diagramScroll) {
    const tabs = app.querySelector("[data-diagram-tabs]");
    if (!tabs || target.disabled) return;
    const direction = target.dataset.diagramScroll === "left" ? -1 : 1;
    const distance = Math.max(160, Math.round(tabs.clientWidth * 0.78));
    const behavior = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    tabs.scrollBy({ left: direction * distance, behavior });
    return;
  }
  if (state.editorSaving && !target.hasAttribute("data-editor-control")) return;
  if (state.editorPath && editorHasChanges() && !target.hasAttribute("data-editor-control")) {
    if (!globalThis.confirm?.("You have unsaved source changes. Discard them and continue?")) return;
    clearSourceEditor();
  } else if (state.editorPath && !target.hasAttribute("data-editor-control")) {
    clearSourceEditor();
  }

  if (target.dataset.action === "open-folder") {
    await openProjectDirectory();
    return;
  }
  if (target.dataset.action === "theme") { state.dark = !state.dark; render(); return; }
  if (target.dataset.action === "about") { state.aboutOpen = true; render(); return; }
  if (target.dataset.action === "dismiss-error") { state.errorNotice = null; render(); return; }
  if (target.dataset.action === "retry-project") {
    state.errorNotice = null;
    render();
    if (typeof globalThis.showDirectoryPicker === "function") void openProjectDirectory();
    else folderInput?.click();
    return;
  }
  if (target.dataset.action === "close-about") { state.aboutOpen = false; render(); app.querySelector('[data-action="about"]')?.focus(); return; }
  if (target.dataset.action === "edit-source") {
    if (openSourceEditor(target.dataset.editorPath, Number(target.dataset.editorLine))) render();
    return;
  }
  if (target.dataset.action === "save-source") { await saveSourceEditor(); return; }
  if (target.dataset.action === "cancel-source") {
    if (editorHasChanges() && !globalThis.confirm?.("Discard your unsaved source changes?")) return;
    restoreSourceEditorReturn();
    render();
    return;
  }
  if (target.dataset.action === "return-source") {
    state.page = state.sourceReturnPage || "workflow";
    state.sourceReturnPage = "";
    state.sourceLine = null;
    state.sourcePath = "";
    render();
    return;
  }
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
    if (openRawSourceLocation(target.dataset.storyFeature, target.dataset.storyPath, Number(target.dataset.storyLine))) render();
    return;
  }
  if (target.dataset.clarificationOpen) {
    if (openSourceLocation(target.dataset.clarificationFeature, target.dataset.clarificationPath, Number(target.dataset.clarificationLine))) render();
    return;
  }
  if (target.dataset.checklistOpen) {
    if (openSourceLocation(target.dataset.checklistFeature, target.dataset.checklistPath, Number(target.dataset.checklistLine))) render();
    return;
  }
  if (target.dataset.artifactOpen) {
    if (openSourceLocation(target.dataset.artifactFeature, target.dataset.artifactPath, Number(target.dataset.artifactLine))) render();
    return;
  }
  if (target.dataset.workflowOpen) {
    if (openSourceLocation(target.dataset.workflowFeature, target.dataset.workflowPath, Number(target.dataset.workflowLine))) render();
    return;
  }
  if (target.dataset.workflowConstitution) {
    state.page = "constitution";
    state.sourceLine = 1;
    state.sourcePath = state.project.constitution?.path || "";
    render();
    return;
  }
  if (target.dataset.apiOpen) {
    if (openSourceLocation(target.dataset.apiFeature, target.dataset.apiPath, Number(target.dataset.apiLine))) render();
    return;
  }
  if (target.dataset.diagramSource) {
    if (openSourceLocation(target.dataset.feature, target.dataset.path, Number(target.dataset.line))) render();
    return;
  }
  if (target.dataset.diagramTab !== undefined) {
    const index = Number(target.dataset.diagramIndex);
    state.selectedDiagramId = target.dataset.diagramId;
    render();
    app.querySelectorAll("[data-diagram-tab]")[index]?.focus({ preventScroll: true });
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
  if (target.dataset.page) { state.page = target.dataset.page; state.query = ""; state.requirementPage = 0; state.selectedRequirement = null; state.sourceLine = null; state.sourcePath = ""; render(); focusPageStart(); return; }
  if (target.dataset.feature || target.dataset.openFeature) {
    state.featureSlug = target.dataset.feature || target.dataset.openFeature;
    state.page = "reader";
    state.doc = target.dataset.doc || "spec";
    state.sourceLine = null;
    state.sourcePath = "";
    state.query = "";
    state.selectedRequirement = null;
    render();
    focusPageStart();
    return;
  }
  if (target.dataset.doc) {
    const isDocumentTab = target.classList.contains("doc-tab");
    state.doc = target.dataset.doc;
    state.sourceLine = null;
    state.sourcePath = "";
    render();
    if (isDocumentTab) app.querySelector('.doc-tab[aria-current="page"]')?.focus({ preventScroll: true });
    return;
  }
  if (target.dataset.filter) { state.requirementFilter = target.dataset.filter; state.requirementPage = 0; render(); return; }
  if (target.dataset.requirementPage !== undefined) {
    state.requirementPage = Number(target.dataset.requirementPage);
    render();
    app.querySelector(".requirements-panel")?.scrollIntoView?.({ behavior: "instant", block: "start" });
    return;
  }
  if (target.dataset.requirement) { state.selectedRequirement = target.dataset.requirement; render(); return; }
  if (target.dataset.searchIndex !== undefined) { openSearchResult(Number(target.dataset.searchIndex)); }
});

if (app) app.addEventListener("input", event => {
  if (event.target.id === "source-editor") {
    state.editorValue = event.target.value;
    const changed = editorHasChanges();
    const saveButton = app.querySelector('[data-action="save-source"]');
    const status = app.querySelector("#source-editor-status");
    if (saveButton) saveButton.disabled = !changed;
    if (status) {
      status.textContent = changed ? "Unsaved changes" : "All changes saved";
      status.classList.toggle("dirty", changed);
      status.classList.toggle("saved", !changed);
    }
    const preview = app.querySelector("#source-editor-preview-content");
    if (preview) preview.innerHTML = state.editorPlainText ? renderSourceText(state.editorValue) : renderMarkdown(state.editorValue, { featureSlug: state.featureSlug });
    return;
  }
  if (event.target.id === "global-search") updateSearchResults();
  if (event.target.id === "requirement-search") {
    state.query = event.target.value;
    state.requirementPage = 0;
    const cursor = event.target.selectionStart;
    render();
    const input = document.querySelector("#requirement-search");
    input?.focus(); input?.setSelectionRange(cursor, cursor);
  }
});

if (app) app.addEventListener("change", event => {
  if (event.target.matches("[data-extension-scope]")) {
    state.extensionScope = event.target.value;
    render();
  }
  if (event.target.matches("[data-feature-document]")) {
    state.doc = event.target.value;
    state.sourceLine = null;
    state.sourcePath = "";
    render();
  }
  if (event.target.matches("[data-traceability-scope]")) {
    state.traceabilityFeature = event.target.value;
    render();
  }
  if (event.target.matches("[data-diagram-scope]")) {
    state.diagramFeature = event.target.value;
    render();
  }
  if (event.target.matches("[data-task-feature]")) {
    state.taskFeatureScope = event.target.value;
    render();
  }
  if (event.target.matches("[data-user-story-feature]")) {
    state.userStoryFeatureScope = event.target.value;
    render();
  }
  if (event.target.matches("[data-clarification-feature]")) {
    state.clarificationFeatureScope = event.target.value;
    render();
  }
  if (event.target.matches("[data-checklist-feature]")) {
    state.checklistFeatureScope = event.target.value;
    render();
  }
  if (event.target.matches("[data-contract-feature]")) {
    state.contractFeatureScope = event.target.value;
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
  const editingField = event.target.closest?.("input, textarea, select, [contenteditable='true'], [role='textbox']");
  if (state.page === "reader" && !state.editorPath && !state.aboutOpen && !editingField
    && event.ctrlKey && event.altKey && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
    const tabs = [...app.querySelectorAll("[data-feature-doc-tabs] [data-doc]")];
    const currentIndex = tabs.findIndex(tab => tab.getAttribute("aria-current") === "page");
    if (tabs.length > 1) {
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (Math.max(0, currentIndex) + direction + tabs.length) % tabs.length;
      event.preventDefault();
      state.doc = tabs[nextIndex].dataset.doc;
      state.sourceLine = null;
      state.sourcePath = "";
      render();
      app.querySelectorAll("[data-feature-doc-tabs] [data-doc]")[nextIndex]?.focus({ preventScroll: true });
    }
    return;
  }
  const diagramTab = event.target.closest?.("[data-diagram-tab]");
  if (diagramTab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
    const tabs = [...app.querySelectorAll("[data-diagram-tab]")];
    const index = tabs.indexOf(diagramTab);
    const nextIndex = event.key === "Home" ? 0
      : event.key === "End" ? tabs.length - 1
        : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    if (tabs[nextIndex]) {
      event.preventDefault();
      state.selectedDiagramId = tabs[nextIndex].dataset.diagramId;
      render();
      app.querySelectorAll("[data-diagram-tab]")[nextIndex]?.focus({ preventScroll: true });
    }
    return;
  }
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
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s" && state.editorPath) {
    event.preventDefault();
    void saveSourceEditor();
    return;
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#global-search")?.focus();
  }
  if (event.key === "Escape" && state.aboutOpen) {
    state.aboutOpen = false;
    render();
    app.querySelector('[data-action="about"]')?.focus();
    return;
  }
  if (event.key === "Escape" && state.editorPath) {
    if (state.editorSaving) return;
    if (editorHasChanges() && !globalThis.confirm?.("Discard your unsaved source changes?")) return;
    restoreSourceEditorReturn();
    render();
    return;
  }
  if (event.key === "Escape" && state.selectedRequirement) { state.selectedRequirement = null; render(); }
});

globalThis.addEventListener?.("beforeunload", event => {
  if (!editorHasChanges()) return;
  event.preventDefault();
  event.returnValue = "";
});

globalThis.addEventListener?.("popstate", handleBrowserBackForward);

if (folderInput) folderInput.addEventListener("change", async event => {
  const project = await parseProject(event.target.files);
  if (!project) return;
  if (!project.features.length && !project.constitution && !project.extensionArtifacts.length && !project.installedExtensions?.length) {
    showProjectError("No supported project or extension artifacts found.", "files");
    return;
  }
  activateProject(project);
  event.target.value = "";
});

let traceabilityResizeTimer;
globalThis.addEventListener?.("resize", () => {
  syncFeatureDocumentTabs(true);
  syncDiagramTabs(true);
  if (state.page !== "traceability") return;
  globalThis.clearTimeout?.(traceabilityResizeTimer);
  traceabilityResizeTimer = globalThis.setTimeout?.(() => render(), 120);
});

if (app) {
  if (restoreNavigationState(globalThis.history?.state?.[NAVIGATION_HISTORY_KEY])) {
    navigationHistoryInitialized = true;
    lastNavigationSignature = navigationSignature();
  }
  render();
}
