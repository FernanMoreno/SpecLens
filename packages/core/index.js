import { inferExtensionDefinitions, isExtensionArtifactPath, normalizeInstalledExtensions, parseExtensionArtifacts } from "./extensions.js";

const DOCUMENT_TYPES = new Set([
  "spec",
  "plan",
  "tasks",
  "research",
  "data-model",
  "api-contract",
  "quickstart",
  "checklist",
  "contract"
]);
const REQUIREMENT_ID_PATTERN = /\b((?:NFR|FR|REQ)[-_]?\d+)\b/gi;
const STORY_ID_PATTERN = /\b(US[-_]?\d+)\b/gi;
const REQUIREMENT_DEFINITION_PATTERN = /^\s*[-*]?\s*(?:\*\*((?:NFR|FR|REQ)[-_]?\d+)\*\*|((?:NFR|FR|REQ)[-_]?\d+))\s*[:–-]\s*(.+?)\s*$/i;

/**
 * @typedef {object} SourceReference
 * @property {string} path Project-relative source path.
 * @property {number} line One-based source line.
 *
 * @typedef {object} SemanticItem
 * @property {string} feature Feature title.
 * @property {string} featureSlug Feature folder name.
 * @property {SourceReference} source Source file and line.
 *
 * @typedef {object} DocumentRecord
 * @property {"spec"|"plan"|"tasks"|"research"|"data-model"|"api-contract"|"quickstart"|"checklist"|"contract"} type
 * @property {string} path Project-relative source path.
 * @property {string} content Original decoded Markdown text.
 * @property {number} [lastModified]
 */

function normalizePath(path) {
  return String(path || "")
    .replace(/\\/g, "/")
    .replace(/^(?:\.\/)+/, "")
    .replace(/\/{2,}/g, "/");
}

function splitLines(content) {
  return String(content ?? "").split(/\r\n|\n|\r/);
}

function lineForMatching(line, index) {
  return index === 0 ? line.replace(/^\uFEFF/, "") : line;
}

function folderTitle(slug) {
  return slug.replace(/^\d+[-_]?/, "").replace(/[-_]+/g, " ").trim()
    .replace(/(^|\s)\S/g, value => value.toUpperCase());
}

function firstHeading(content) {
  const lines = splitLines(content);
  for (let index = 0; index < lines.length; index++) {
    const match = lineForMatching(lines[index], index).match(/^#\s+(.+?)\s*#*\s*$/);
    if (match) return match[1].trim();
  }
  return "";
}

function firstSummaryParagraph(content) {
  const lines = splitLines(content);
  for (let index = 0; index < lines.length; index++) {
    if (!/^##\s+(?:summary|overview)\s*#*\s*$/i.test(lineForMatching(lines[index], index))) continue;
    const paragraph = [];
    for (let cursor = index + 1; cursor < lines.length; cursor++) {
      const line = lineForMatching(lines[cursor], cursor);
      if (/^#{1,6}\s/.test(line)) break;
      if (!line.trim()) {
        if (paragraph.length) break;
        continue;
      }
      paragraph.push(line.trim());
    }
    return paragraph.join(" ");
  }
  return "";
}

function recognizedFeatureDocument(path) {
  const match = path.match(/(?:^|\/)specs\/([^/]+)\/([^/]+)\.md$/i);
  if (match) {
    const type = match[2].toLowerCase();
    if (DOCUMENT_TYPES.has(type)) return { slug: match[1], type };
  }
  const checklist = path.match(/(?:^|\/)specs\/([^/]+)\/checklists\/(?:.+\/)?([^/]+)\.md$/i);
  if (checklist) return { slug: checklist[1], type: "checklist" };
  const contract = path.match(/(?:^|\/)specs\/([^/]+)\/contracts\/(?:.+\/)?([^/]+)\.(md|yaml|yml|json|proto)$/i);
  if (contract) return { slug: contract[1], type: "contract" };
  return null;
}

function findConstitution(files) {
  return files.find(file => /(?:^|\/)\.specify\/memory\/constitution\.md$/i.test(file.path))
    || files.find(file => /(?:^|\/)constitution\.md$/i.test(file.path))
    || null;
}

function parseRequirements(document, feature) {
  const requirements = [];
  forEachOutsideCodeFence(document.content, (line, lineNumber) => {
    const match = line.match(/^\s*[-*]?\s*(?:\*\*((?:FR|NFR|REQ)[-_]?\d+)\*\*|((?:FR|NFR|REQ)[-_]?\d+))\s*[:–-]\s*(.+?)\s*$/i);
    if (!match) return;
    const id = (match[1] || match[2]).toUpperCase();
    requirements.push({
      id,
      description: match[3].trim(),
      type: id.startsWith("NFR") ? "Non-functional" : "Functional",
      feature: feature.name,
      featureSlug: feature.slug,
      source: { path: document.path, line: lineNumber }
    });
  });
  return requirements;
}

function isAcceptanceHeading(line) {
  return Boolean(acceptanceHeadingTitle(line));
}

function acceptanceHeadingTitle(line) {
  const text = String(line).replace(/^\s*#{4,6}\s+/, "").trim();
  return text.match(/^\*{0,2}\s*(Acceptance\s+(?:Scenarios?|Criteria))\s*\*{0,2}\s*:?$/i)?.[1] || "";
}

function isStorySubsectionHeading(line) {
  return /^\s{0,3}#{4,6}\s+/.test(line) || /^\s*\*\*[^*]+\*\*\s*:?\s*$/.test(line);
}

function trimSourceLines(lines) {
  let start = 0;
  let end = lines.length;
  while (start < end && !lines[start].text.trim()) start++;
  while (end > start && !lines[end - 1].text.trim()) end--;
  return {
    text: lines.slice(start, end).map(item => item.text).join("\n"),
    startIndex: start < end ? lines[start].index : null
  };
}

function parseAcceptanceScenarios(lines, outsideCode, documentPath) {
  const stepPattern = /\*{0,2}\b(Given|When|Then)\b\*{0,2}\s*:?\s*/gi;
  const candidates = [];
  let current = null;

  const finishCandidate = () => {
    if (!current) return;
    const { given, when, then } = current.steps;
    if (!current.invalid && given?.text && when?.text && then?.text) {
      candidates.push({
        given,
        when,
        then,
        source: given.source,
        lineIndexes: [...current.lineIndexes]
      });
    }
    current = null;
  };

  for (const item of lines) {
    if (!outsideCode.has(item.index)) continue;
    const markers = [...item.text.matchAll(stepPattern)];
    if (!markers.length) continue;
    const lineIndexes = new Set([item.index]);
    for (let index = 0; index < markers.length; index++) {
      const marker = markers[index];
      const kind = marker[1].toLowerCase();
      const next = markers[index + 1];
      const rawText = item.text.slice(marker.index + marker[0].length, next ? next.index : item.text.length);
      const prefix = index === 0
        ? item.text.slice(0, marker.index).replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, "").trim()
        : "";
      const step = {
        text: [prefix, rawText.trim()].filter(Boolean).join(" "),
        source: { path: documentPath, line: item.index + 1 }
      };

      if (kind === "given") {
        finishCandidate();
        current = { steps: { given: step }, lineIndexes: new Set(lineIndexes), invalid: false };
        continue;
      }

      if (!current) continue;
      current.lineIndexes.add(item.index);
      const expected = kind === "when" ? !current.steps.when && !current.steps.then : Boolean(current.steps.when) && !current.steps.then;
      if (!expected) {
        current.invalid = true;
        continue;
      }
      current.steps[kind] = step;
    }
  }
  finishCandidate();

  const consumed = new Set(candidates.flatMap(candidate => candidate.lineIndexes));
  const scenarios = candidates.map(({ lineIndexes, ...scenario }, index) => ({ index: index + 1, ...scenario }));
  const notes = lines
    .filter(item => item.text.trim() && !consumed.has(item.index))
    .map(item => ({ text: item.text, source: { path: documentPath, line: item.index + 1 } }));
  return { scenarios, notes };
}

function parseUserStories(document, feature) {
  const lines = splitLines(document.content);
  const headings = [];
  const outsideCode = new Set();
  forEachOutsideCodeFence(document.content, (_line, lineNumber) => outsideCode.add(lineNumber - 1));
  for (let index = 0; index < lines.length; index++) {
    if (!outsideCode.has(index)) continue;
    const match = lineForMatching(lines[index], index).match(/^###\s+User Story\s+(\d+)\s*[-–:]\s*(.+?)(?:\s*\(Priority:\s*(P\d)\))?\s*$/i);
    if (match) headings.push({ index, sequence: Number(match[1]), title: match[2].trim(), priority: match[3] });
  }

  return headings.map(({ index, sequence, title, priority }) => {
    let end = index + 1;
    while (end < lines.length && (!outsideCode.has(end) || !/^#{1,3}\s/.test(lineForMatching(lines[end], end)))) end++;
    const body = lines.slice(index + 1, end).map((text, offset) => ({ text, index: index + 1 + offset }));
    const description = body.map(item => item.text).join("\n").trim();
    const acceptanceHeaderIndexes = body.filter(item => outsideCode.has(item.index) && isAcceptanceHeading(item.text));
    const firstAcceptance = acceptanceHeaderIndexes[0] || null;
    const firstAcceptanceIndex = firstAcceptance?.index ?? null;
    const narrativeLines = firstAcceptanceIndex === null
      ? body
      : body.filter(item => item.index < firstAcceptanceIndex);
    const narrative = trimSourceLines(narrativeLines);
    const acceptanceStartLine = firstAcceptanceIndex === null ? null : firstAcceptanceIndex + 1;

    const acceptanceLines = [];
    const otherContentLines = [];
    let inAcceptance = false;
    for (const item of body) {
      if (outsideCode.has(item.index) && isAcceptanceHeading(item.text)) {
        inAcceptance = true;
        continue;
      }
      if (inAcceptance && outsideCode.has(item.index) && isStorySubsectionHeading(item.text)) {
        inAcceptance = false;
        otherContentLines.push(item);
        continue;
      }
      if (inAcceptance) acceptanceLines.push(item);
      else if (firstAcceptanceIndex !== null && item.index > firstAcceptanceIndex) otherContentLines.push(item);
    }
    const { scenarios: acceptanceScenarios, notes: acceptanceNotes } = parseAcceptanceScenarios(acceptanceLines, outsideCode, document.path);
    const otherContent = trimSourceLines(otherContentLines);
    const story = {
      id: `US-${String(sequence).padStart(3, "0")}`,
      idOrigin: "generated",
      sourceHeading: lines[index],
      title,
      description,
      narrative: narrative.text,
      ...(narrative.startIndex !== null ? { narrativeStartLine: narrative.startIndex + 1 } : {}),
      ...(acceptanceStartLine !== null ? { acceptanceStartLine } : {}),
      ...(firstAcceptance ? { acceptanceTitle: acceptanceHeadingTitle(firstAcceptance.text) } : {}),
      acceptanceScenarios,
      acceptanceNotes,
      otherContent: otherContent.text,
      ...(otherContent.startIndex !== null ? { otherContentStartLine: otherContent.startIndex + 1 } : {}),
      feature: feature.name,
      featureSlug: feature.slug,
      source: { path: document.path, line: index + 1 },
      endLine: end
    };
    if (priority) story.priority = priority.toUpperCase();
    return story;
  });
}

function parseTasks(document, feature) {
  const tasks = [];
  let phase = null;
  let sectionTitle = "";
  forEachOutsideCodeFence(document.content, (line, lineNumber) => {
    const sourceLine = lineForMatching(line, lineNumber - 1);
    const heading = sourceLine.match(/^ {0,3}(#{1,6})\s+(.+?)\s*$/);
    if (heading) {
      const level = heading[1].length;
      const headingTitle = heading[2].replace(/[\t ]+#+[\t ]*$/, "").trim();
      const phaseMatch = level === 2 ? headingTitle.match(/^Phase\s+(\d+)\s*:\s*(.+)$/i) : null;
      if (level <= 2) {
        phase = null;
        sectionTitle = "";
        if (phaseMatch) {
          const phaseTitle = phaseMatch[2].trim();
          const storyMatch = phaseTitle.match(/\bUser Story\s+(\d+)\b/i);
          const storyRemainder = storyMatch
            ? phaseTitle.slice(storyMatch.index + storyMatch[0].length)
              .replace(/\s*\(Priority:\s*P\d+\s*\)/i, "")
              .replace(/\s*🎯\s*MVP\s*$/i, "")
              .replace(/^\s*[-–—]\s*/, "")
              .trim()
            : "";
          const priority = phaseTitle.match(/\(Priority:\s*(P\d+)\s*\)/i)?.[1]?.toUpperCase();
          phase = {
            phaseNumber: Number(phaseMatch[1]),
            phaseTitle,
            ...(storyMatch ? { phaseStoryNumber: Number(storyMatch[1]) } : {}),
            ...(storyRemainder ? { phaseStoryTitle: storyRemainder } : {}),
            ...(priority ? { phasePriority: priority } : {})
          };
        }
      } else {
        sectionTitle = headingTitle;
      }
      return;
    }
    const match = line.match(/^\s*[-*]\s+\[([ xX])\]\s+(.+?)\s*$/);
    if (!match) return;
    const description = match[2].trim();
    const taskId = description.match(/^(T\d+)\b/i)?.[1];
    const storyId = description.match(/\[(US[-_]?\d+)\]/i)?.[1];
    tasks.push({
      description,
      completed: match[1].toLowerCase() === "x",
      feature: feature.name,
      featureSlug: feature.slug,
      source: { path: document.path, line: lineNumber },
      ...(taskId ? { taskId } : {}),
      ...(description.match(/\[P\]/i) ? { parallelizable: true } : {}),
      ...(storyId ? { storyId } : {}),
      ...(phase ? { ...phase } : {}),
      ...(sectionTitle ? { sectionTitle } : {})
    });
  });
  return tasks;
}

function normalizedRequirementId(id) {
  return String(id).toLowerCase().replace(/[-_]/g, "");
}

function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

/** Visit source lines outside matching Markdown backtick and tilde fences. */
function forEachOutsideCodeFence(content, visit) {
  let activeFence = null;
  splitLines(content).forEach((line, index) => {
    if (activeFence) {
      const closing = line.match(/^ {0,3}(`+|~+)\s*$/);
      if (closing && closing[1][0] === activeFence.character && closing[1].length >= activeFence.length) {
        activeFence = null;
      }
      return;
    }

    const opening = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (opening && !(opening[1][0] === "`" && opening[2].includes("`"))) {
      activeFence = { character: opening[1][0], length: opening[1].length };
      return;
    }

    visit(line, index + 1);
  });
}

function parseChecklist(document, feature) {
  let section = "";
  const items = [];
  forEachOutsideCodeFence(document.content, (line, lineNumber) => {
    const heading = line.match(/^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
    if (heading) {
      section = heading[1].trim();
      return;
    }
    const checkbox = line.match(/^\s*-\s+\[([ xX])\](?:\s+(.*?))?\s*$/);
    if (!checkbox) return;
    items.push({
      text: (checkbox[2] || "").trim(),
      checked: checkbox[1].toLowerCase() === "x",
      ...(section ? { section } : {}),
      source: sourceReference(document.path, lineNumber)
    });
  });

  const checked = items.filter(item => item.checked).length;
  const unchecked = items.length - checked;
  const name = document.path.split("/").at(-1).replace(/\.md$/i, "");
  return {
    feature: feature.name,
    featureSlug: feature.slug,
    kind: document.path.toLowerCase() === `specs/${feature.slug}/checklists/requirements.md`.toLowerCase() ? "builtin" : "custom",
    path: document.path,
    title: firstHeading(document.content) || name.replace(/[-_]+/g, " "),
    total: items.length,
    checked,
    unchecked,
    gate: items.length === 0 ? "not-evaluated" : unchecked ? "open" : "passed",
    items
  };
}

function parseClarifications(document, feature) {
  const clarifications = [];
  let inClarifications = false;
  let session = "";

  forEachOutsideCodeFence(document.content, (line, lineNumber) => {
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      const title = heading[2].trim();
      if (level <= 2) {
        inClarifications = level === 2 && /^clarifications$/i.test(title);
        session = "";
      } else if (inClarifications && level === 3) {
        const sessionMatch = title.match(/^session\s+(.+)$/i);
        session = sessionMatch ? sessionMatch[1].trim() : "";
      }
      return;
    }
    if (!inClarifications) return;

    const match = line.match(/^\s*[-*]\s*Q:\s*(.*?)\s*(?:→|->|=>)\s*A:\s*(.*?)\s*$/i);
    if (!match) return;
    clarifications.push({
      question: match[1].trim(),
      answer: match[2].trim(),
      ...(session ? { session } : {}),
      feature: feature.name,
      featureSlug: feature.slug,
      source: sourceReference(document.path, lineNumber)
    });
  });

  return clarifications;
}

function contractFormat(path) {
  const extension = path.split(".").at(-1).toLowerCase();
  return ({ md: "markdown", yaml: "yaml", yml: "yaml", json: "json", proto: "protobuf" })[extension] || "text";
}

function yamlScalar(value) {
  const trimmed = String(value || "").trim();
  const uncommented = trimmed.replace(/\s+#.*$/, "");
  if ((uncommented.startsWith("\"") && uncommented.endsWith("\"")) || (uncommented.startsWith("'") && uncommented.endsWith("'"))) {
    return uncommented.slice(1, -1);
  }
  return uncommented;
}

function parseConfiguredWorkflow(document) {
  const lines = splitLines(document.content);
  const nameLine = lines.find(line => /^ {2}name\s*:/i.test(line));
  const workflow = {
    name: nameLine ? yamlScalar(nameLine.replace(/^\s*name\s*:\s*/i, "")) : document.path.split("/").at(-2) || "Configured workflow",
    path: document.path,
    steps: []
  };
  let inSteps = false;
  let activeStep = null;

  lines.forEach((line, index) => {
    if (/^steps\s*:\s*(?:#.*)?$/i.test(line)) {
      inSteps = true;
      activeStep = null;
      return;
    }
    if (!inSteps) return;
    if (/^\S/.test(line) && line.trim() && !/^steps\s*:/i.test(line)) {
      inSteps = false;
      activeStep = null;
      return;
    }
    const stepStart = line.match(/^ {2}-\s+id\s*:\s*(.+?)\s*$/i);
    if (stepStart) {
      activeStep = {
        id: yamlScalar(stepStart[1]),
        kind: "command",
        outcome: "unrecorded",
        source: sourceReference(document.path, index + 1)
      };
      workflow.steps.push(activeStep);
      return;
    }
    if (!activeStep) return;
    const property = line.match(/^ {4}([A-Za-z_][\w-]*)\s*:\s*(.*?)\s*$/);
    if (!property) return;
    const [, key, rawValue] = property;
    const value = yamlScalar(rawValue);
    if (key === "type") activeStep.kind = value.toLowerCase() === "gate" ? "gate" : "command";
    if (key === "command") activeStep.command = value;
    if (key === "verdict_input") activeStep.verdictInput = value;
    if (key === "message") activeStep.message = value;
  });

  return workflow.steps.length ? workflow : null;
}

function buildWorkflowStages(project) {
  const features = project.features || [];
  const specs = features.flatMap(feature => feature.documents.filter(document => document.type === "spec"));
  const plans = features.flatMap(feature => feature.documents.filter(document => document.type === "plan"));
  const taskDocuments = features.flatMap(feature => feature.documents.filter(document => document.type === "tasks"));
  const checklists = project.checklists || [];
  const tasks = project.tasks || [];
  const clarifications = project.clarifications || [];
  const checklistState = checklists.length === 0
    ? "not-evaluated"
    : checklists.some(checklist => checklist.gate === "open")
      ? "open"
      : checklists.every(checklist => checklist.gate === "passed")
        ? "present"
        : "not-evaluated";
  const checkedTasks = tasks.filter(task => task.completed).length;
  const refs = documents => documents.map(document => sourceReference(document.path, 1));

  return [
    { id: "constitution", label: "Constitution", kind: "artifact", state: project.constitution ? "present" : "not-found", detail: project.constitution ? "Project principles are present in the repository." : "No constitution document was found.", expected: ".specify/memory/constitution.md", sources: project.constitution ? [sourceReference(project.constitution.path, 1)] : [] },
    { id: "specify", label: "Specify", kind: "artifact", state: specs.length ? "present" : "not-found", detail: specs.length ? `${specs.length} feature ${specs.length === 1 ? "specification is" : "specifications are"} present; this does not prove a command ran.` : "No feature spec.md was found.", expected: "spec.md · user stories, requirements and built-in checklist", sources: refs(specs) },
    { id: "clarify", label: "Clarify", kind: "command", state: "unrecorded", detail: clarifications.length ? `${clarifications.length} clarification ${clarifications.length === 1 ? "answer is" : "answers are"} recorded in spec.md; command execution is not recorded.` : "No clarification answers were found in spec.md; command execution is not recorded.", expected: "Q/A entries under ## Clarifications in spec.md", sources: [...new Map(clarifications.map(item => [`${item.source.path}:${item.source.line}`, item.source])).values()] },
    { id: "plan", label: "Plan", kind: "artifact", state: plans.length ? "present" : "not-found", detail: plans.length ? `${plans.length} plan.md ${plans.length === 1 ? "file is" : "files are"} present.` : "No plan.md was found.", expected: "plan.md · research.md · data-model.md · contracts/ · quickstart.md (when applicable)", sources: refs(plans) },
    { id: "checklist", label: "Checklist gate", kind: "gate", state: checklistState, detail: checklists.length ? `${checklists.length} checklist ${checklists.length === 1 ? "file" : "files"}; ${checklists.reduce((sum, checklist) => sum + checklist.checked, 0)} checked, ${checklists.reduce((sum, checklist) => sum + checklist.unchecked, 0)} unchecked. Gate is based on source markers.` : "No checklist files were found; gate state is not evaluated.", expected: "checklists/*.md · requirements-quality review", sources: checklists.map(checklist => sourceReference(checklist.path, 1)) },
    { id: "tasks", label: "Tasks", kind: "artifact", state: taskDocuments.length ? "present" : "not-found", detail: taskDocuments.length ? `${tasks.length} task ${tasks.length === 1 ? "item" : "items"} are parsed from tasks.md.` : "No tasks.md was found.", expected: "tasks.md · dependency-ordered tasks", sources: refs(taskDocuments) },
    { id: "analyze", label: "Analyze", kind: "command", state: "unrecorded", detail: "No analyze result is recorded; Spec Kit can report analysis without persisting it.", expected: "No standard file · report appears in the command response", sources: [] },
    { id: "implement", label: "Implement", kind: "command", state: taskDocuments.length && tasks.length ? "progress" : "not-evaluated", detail: taskDocuments.length && tasks.length ? `${checkedTasks} of ${tasks.length} task checkboxes are marked complete. This is task-file progress, not proof that the implement command ran.` : "No task checkbox evidence is available; command execution is unrecorded.", expected: "Code changes · task checkboxes may reflect progress", sources: refs(taskDocuments) },
    { id: "converge", label: "Converge", kind: "command", state: "unrecorded", detail: "No converge result is recorded in the project.", expected: "May append remaining work to tasks.md", sources: [] }
  ];
}

function sourceReference(path, line) {
  return { path, line };
}

function getRequirementDefinitions(specDocument) {
  const definitions = [];
  if (!specDocument) return definitions;

  forEachOutsideCodeFence(specDocument.content, (line, lineNumber) => {
    const match = line.match(REQUIREMENT_DEFINITION_PATTERN);
    if (!match) return;
    const id = match[1] || match[2];
    definitions.push({
      id,
      normalizedId: normalizedRequirementId(id),
      source: sourceReference(specDocument.path, lineNumber)
    });
  });
  return definitions;
}

function createValidationIssue({ code, identifier, feature, sources, message }) {
  const locations = sources.map(source => sourceReference(source.path, source.line));
  return {
    code,
    severity: "error",
    identifier,
    feature: feature.name,
    featureSlug: feature.slug,
    source: sourceReference(locations[0].path, locations[0].line),
    sources: locations,
    message
  };
}

/**
 * Validate feature-local requirement definitions and references without
 * changing the parsed project or any source document.
 *
 * @param {import("./index.d.ts").SpecProject} project
 * @returns {import("./index.d.ts").ValidationIssue[]}
 */
export function validateSpecKitProject(project) {
  const issues = [];

  for (const feature of project?.features || []) {
    const documents = (feature.documents || []).filter(document => DOCUMENT_TYPES.has(document.type));
    const specDocument = documents.find(document => document.type === "spec");
    const definitions = getRequirementDefinitions(specDocument);
    const definitionsById = new Map();
    for (const definition of definitions) {
      const group = definitionsById.get(definition.normalizedId) || [];
      group.push(definition);
      definitionsById.set(definition.normalizedId, group);
    }

    for (const group of definitionsById.values()) {
      if (group.length < 2) continue;
      const locations = group.map(definition => definition.source);
      issues.push(createValidationIssue({
        code: "DUPLICATE_REQUIREMENT_ID",
        identifier: group[0].id,
        feature,
        sources: locations,
        message: `Identifier ${group[0].id} is defined ${group.length} times in ${feature.name}.`
      }));
    }

    const definedIds = new Set(definitionsById.keys());
    for (const document of documents) {
      forEachOutsideCodeFence(document.content, (line, lineNumber) => {
        for (const match of line.matchAll(REQUIREMENT_ID_PATTERN)) {
          const identifier = match[1];
          if (definedIds.has(normalizedRequirementId(identifier))) continue;
          const location = sourceReference(document.path, lineNumber);
          issues.push(createValidationIssue({
            code: "UNRESOLVED_REQUIREMENT_REFERENCE",
            identifier,
            feature,
            sources: [location],
            message: `Reference ${identifier} is not defined in ${feature.name}.`
          }));
        }
      });
    }

  }

  return issues.sort((left, right) =>
    compareText(left.featureSlug, right.featureSlug)
    || compareText(left.source.path, right.source.path)
    || left.source.line - right.source.line
    || compareText(left.code, right.code)
    || compareText(normalizedRequirementId(left.identifier), normalizedRequirementId(right.identifier))
    || compareText(left.identifier, right.identifier)
  );
}

function normalizedStoryId(id) {
  const match = String(id).match(/^US[-_]?0*(\d+)$/i);
  return match ? `us${Number(match[1])}` : String(id).toLowerCase().replace(/[-_]/g, "");
}

function traceabilityNode(type, item, feature) {
  const node = {
    type,
    label: type === "task" ? item.description : type === "userStory" ? item.title : item.description,
    feature: feature.name,
    featureSlug: feature.slug,
    source: sourceReference(item.source.path, item.source.line)
  };
  if (item.id) node.id = item.id;
  if (item.idOrigin) node.idOrigin = item.idOrigin;
  else if (type === "requirement") node.idOrigin = "authored";
  return node;
}

function traceabilityNodeKey(node) {
  return [node.type, node.id || "", node.source.path, node.source.line].join("|");
}

function storyRanges(feature, specDocument) {
  if (!specDocument) return [];
  const lines = splitLines(specDocument.content);
  const outsideCode = new Set();
  forEachOutsideCodeFence(specDocument.content, (_line, lineNumber) => outsideCode.add(lineNumber - 1));

  return (feature.userStories || []).map(story => {
    const startIndex = story.source.line - 1;
    let endIndex = startIndex + 1;
    while (endIndex < lines.length && (!outsideCode.has(endIndex) || !/^#{1,3}\s/.test(lineForMatching(lines[endIndex], endIndex)))) endIndex++;
    return { story, startLine: story.source.line, endLine: (story.endLine || endIndex) + 1 };
  }).sort((left, right) => left.startLine - right.startLine);
}

/**
 * Extract direct traceability links from explicit same-feature ID mentions.
 *
 * @param {import("./index.d.ts").SpecProject} project
 * @returns {import("./index.d.ts").TraceabilityLink[]}
 */
export function extractTraceabilityLinks(project) {
  const links = [];
  const seen = new Set();

  const addLink = (feature, from, to, identifier, source) => {
    const id = [feature.slug, traceabilityNodeKey(from), traceabilityNodeKey(to), source.path, source.line].join("|");
    if (seen.has(id)) return;
    seen.add(id);
    links.push({
      id,
      relation: "references",
      explicit: true,
      identifier,
      feature: feature.name,
      featureSlug: feature.slug,
      from,
      to,
      source: sourceReference(source.path, source.line)
    });
  };

  for (const feature of project?.features || []) {
    const documents = (feature.documents || []).filter(document => DOCUMENT_TYPES.has(document.type));
    const specDocument = documents.find(document => document.type === "spec");
    const tasksDocument = documents.find(document => document.type === "tasks");
    const requirementsById = new Map();
    for (const requirement of feature.requirements || []) {
      const key = normalizedRequirementId(requirement.id);
      const group = requirementsById.get(key) || [];
      group.push(requirement);
      requirementsById.set(key, group);
    }
    const uniqueRequirements = new Map([...requirementsById.entries()]
      .filter(([, group]) => group.length === 1)
      .map(([key, group]) => [key, group[0]]));
    const storiesById = new Map();
    for (const story of feature.userStories || []) {
      const key = normalizedStoryId(story.id);
      const group = storiesById.get(key) || [];
      group.push(story);
      storiesById.set(key, group);
    }
    const uniqueStories = new Map([...storiesById.entries()]
      .filter(([, group]) => group.length === 1)
      .map(([key, group]) => [key, group[0]]));

    const ranges = storyRanges(feature, specDocument);
    if (specDocument && ranges.length) {
      forEachOutsideCodeFence(specDocument.content, (line, lineNumber) => {
        const range = ranges.find(candidate => lineNumber >= candidate.startLine && lineNumber < candidate.endLine);
        if (!range) return;
        for (const match of line.matchAll(REQUIREMENT_ID_PATTERN)) {
          const requirement = uniqueRequirements.get(normalizedRequirementId(match[1]));
          if (!requirement) continue;
          addLink(
            feature,
            traceabilityNode("userStory", range.story, feature),
            traceabilityNode("requirement", requirement, feature),
            match[1],
            sourceReference(specDocument.path, lineNumber)
          );
        }
      });
    }

    if (!tasksDocument) continue;
    for (const task of feature.tasks || []) {
      const taskNode = traceabilityNode("task", task, feature);
      const source = task.source;
      for (const match of task.description.matchAll(REQUIREMENT_ID_PATTERN)) {
        const requirement = uniqueRequirements.get(normalizedRequirementId(match[1]));
        if (!requirement) continue;
        addLink(
          feature,
          taskNode,
          traceabilityNode("requirement", requirement, feature),
          match[1],
          source
        );
      }
      for (const match of task.description.matchAll(STORY_ID_PATTERN)) {
        const story = uniqueStories.get(normalizedStoryId(match[1]));
        if (!story) continue;
        addLink(
          feature,
          traceabilityNode("userStory", story, feature),
          taskNode,
          match[1],
          source
        );
      }
    }
  }

  return links.sort((left, right) =>
    compareText(left.featureSlug, right.featureSlug)
    || compareText(left.source.path, right.source.path)
    || left.source.line - right.source.line
    || compareText(left.from.type, right.from.type)
    || compareText(left.to.type, right.to.type)
    || compareText(left.identifier, right.identifier)
    || compareText(left.id, right.id)
  );
}

const ER_ENTITY_NAME = "[A-Za-z_][A-Za-z0-9_]*";
const ER_RELATIONSHIP_PATTERN = new RegExp(`^(${ER_ENTITY_NAME})\\s+([|o}{]{1,2})(--|\\.\\.)([|o}{]{1,2})\\s+(${ER_ENTITY_NAME})(?:\\s*:\\s*(.+?))?\\s*$`);
const ER_ENTITY_BLOCK_PATTERN = new RegExp(`^(${ER_ENTITY_NAME})\\s*\\{\\s*$`);
const ER_ATTRIBUTE_PATTERN = /^([A-Za-z_][A-Za-z0-9_]*(?:\(\d+(?:,\s*\d+)?\))?)\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+(PK|FK|UK))?(?:\s+"([^"]*)")?\s*$/;

function parseErDiagramLines(lines, lineIndexes, feature, document, diagramId, directiveIndex) {
  const entities = new Map();
  const relationships = [];
  const unsupportedLines = [];
  let activeEntity = null;

  const sourceAt = index => sourceReference(document.path, (lineIndexes[index] ?? index) + 1);
  const ensureEntity = (name, source) => {
    if (!entities.has(name)) {
      entities.set(name, {
        name,
        feature: feature.name,
        featureSlug: feature.slug,
        source,
        attributes: [],
        declared: false
      });
    }
    return entities.get(name);
  };

  for (let index = directiveIndex + 1; index < lines.length; index++) {
    const raw = lineForMatching(lines[index], index);
    const line = raw.trim();
    if (!line || line.startsWith("%%")) continue;

    if (activeEntity) {
      if (line === "}") {
        activeEntity = null;
        continue;
      }
      const attribute = line.match(ER_ATTRIBUTE_PATTERN);
      if (!attribute) {
        unsupportedLines.push(sourceAt(index).line);
        continue;
      }
      activeEntity.attributes.push({
        type: attribute[1],
        name: attribute[2],
        ...(attribute[3] ? { key: attribute[3] } : {}),
        ...(attribute[4] ? { description: attribute[4] } : {}),
        source: sourceAt(index)
      });
      continue;
    }

    const entityBlock = line.match(ER_ENTITY_BLOCK_PATTERN);
    if (entityBlock) {
      const entity = ensureEntity(entityBlock[1], sourceAt(index));
      if (entity.declared) unsupportedLines.push(sourceAt(index).line);
      entity.declared = true;
      entity.source = sourceAt(index);
      activeEntity = entity;
      continue;
    }

    const relationship = line.match(ER_RELATIONSHIP_PATTERN);
    if (relationship) {
      const [, fromEntity, fromCardinality, connector, toCardinality, toEntity, label] = relationship;
      ensureEntity(fromEntity, sourceAt(index));
      ensureEntity(toEntity, sourceAt(index));
      relationships.push({
        fromEntity,
        fromCardinality,
        connector,
        toCardinality,
        toEntity,
        ...(label ? { label: label.trim() } : {}),
        source: sourceAt(index)
      });
      continue;
    }

    unsupportedLines.push(sourceAt(index).line);
  }

  if (activeEntity) unsupportedLines.push(activeEntity.source.line);
  const uniqueUnsupportedLines = [...new Set(unsupportedLines)].sort((left, right) => left - right);
  if (!entities.size) uniqueUnsupportedLines.push(sourceAt(directiveIndex).line);
  const allUnsupportedLines = [...new Set(uniqueUnsupportedLines)].sort((left, right) => left - right);
  const supported = allUnsupportedLines.length === 0;
  return {
    id: diagramId,
    title: "",
    feature: feature.name,
    featureSlug: feature.slug,
    source: sourceAt(directiveIndex),
    supported,
    unsupportedLines: allUnsupportedLines,
    entities: supported ? [...entities.values()].map(({ declared, ...entity }) => entity) : [],
    relationships: supported ? relationships : []
  };
}

function previousHeading(lines, lineIndex, fallback) {
  for (let index = lineIndex - 1; index >= 0; index--) {
    const heading = lineForMatching(lines[index], index).match(/^ {0,3}#{1,4}\s+(.+?)\s*#*\s*$/);
    if (heading) return heading[1].trim();
  }
  return fallback;
}

/**
 * Extract source-mapped entities and direct relationships from supported Mermaid ER blocks.
 * The parser deliberately recognizes a small syntax subset and fails closed on other contents.
 *
 * @param {import("./index.d.ts").SpecProject} project
 * @returns {import("./index.d.ts").DataModelDiagram[]}
 */
export function extractDataModelDiagrams(project) {
  const diagrams = [];
  for (const feature of project?.features || []) {
    for (const document of (feature.documents || []).filter(item => item.type === "data-model")) {
      const lines = splitLines(document.content);
      let activeFence = null;
      let mermaidLines = null;
      let diagramNumber = 0;

      const collectDiagram = (contentLines, unterminated = false) => {
        const directiveIndex = contentLines.findIndex(({ text }) => text.trim() && !text.trim().startsWith("%%"));
        if (directiveIndex < 0 || contentLines[directiveIndex].text.trim() !== "erDiagram") return;
        diagramNumber += 1;
        const blockStart = contentLines[0]?.index ?? 0;
        const blockLines = contentLines.map(({ text }) => text);
        const diagramId = `${feature.slug}:${document.path}:${contentLines[directiveIndex].index + 1}`;
        const parsed = parseErDiagramLines(blockLines, contentLines.map(({ index }) => index), feature, document, diagramId, directiveIndex);
        if (unterminated) {
          parsed.supported = false;
          parsed.unsupportedLines = [...new Set([...parsed.unsupportedLines, activeFence.openingIndex + 1])].sort((left, right) => left - right);
          parsed.entities = [];
          parsed.relationships = [];
        }
        parsed.title = previousHeading(lines, blockStart, `Data model ${diagramNumber}`);
        diagrams.push(parsed);
      };

      for (let index = 0; index < lines.length; index++) {
        const line = lineForMatching(lines[index], index);
        if (activeFence) {
          const closing = line.match(/^ {0,3}(`+|~+)\s*$/);
          if (closing && closing[1][0] === activeFence.character && closing[1].length >= activeFence.length) {
            if (activeFence.language === "mermaid") collectDiagram(mermaidLines || []);
            activeFence = null;
            mermaidLines = null;
          } else if (activeFence.language === "mermaid") {
            mermaidLines.push({ text: line, index });
          }
          continue;
        }

        const opening = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
        if (!opening || (opening[1][0] === "`" && opening[2].includes("`"))) continue;
        const language = opening[2].trim().split(/\s+/, 1)[0].toLowerCase();
        activeFence = { character: opening[1][0], length: opening[1].length, language, openingIndex: index };
        if (language === "mermaid") mermaidLines = [];
      }

      if (activeFence?.language === "mermaid" && mermaidLines) collectDiagram(mermaidLines, true);
    }
  }
  return diagrams;
}

const MERMAID_DIAGRAM_TYPES = [
  [/^(?:flowchart|graph)\b/i, "flowchart", "Flowchart"],
  [/^sequencediagram\b/i, "sequence", "Sequence"],
  [/^classdiagram\b/i, "class", "Class"],
  [/^statediagram(?:[- ](?:v2|beta))?\b/i, "state", "State"],
  [/^erdiagram\b/i, "er", "Entity relationship"],
  [/^gantt\b/i, "gantt", "Gantt"],
  [/^journey\b/i, "journey", "User journey"],
  [/^pie\b/i, "pie", "Pie chart"],
  [/^quadrantchart\b/i, "quadrant", "Quadrant"],
  [/^requirementdiagram\b/i, "requirement", "Requirements"],
  [/^gitgraph\b/i, "gitgraph", "Git graph"],
  [/^mindmap\b/i, "mindmap", "Mind map"],
  [/^timeline\b/i, "timeline", "Timeline"],
  [/^sankey(?:-beta)?\b/i, "sankey", "Sankey"],
  [/^xychart(?:-beta)?\b/i, "xychart", "XY chart"],
  [/^block-beta\b/i, "block", "Block"],
  [/^packet-beta\b/i, "packet", "Packet"],
  [/^architecture-beta\b/i, "architecture", "Architecture"],
  [/^kanban\b/i, "kanban", "Kanban"],
  [/^treemap(?:-beta)?\b/i, "treemap", "Treemap"]
];

function mermaidDiagramType(lines) {
  const directive = lines
    .map(line => line.trim())
    .find(line => line && !line.startsWith("%%") && line !== "---");
  const match = MERMAID_DIAGRAM_TYPES.find(([pattern]) => pattern.test(directive || ""));
  return match ? { kind: match[1], kindLabel: match[2] } : { kind: "mermaid", kindLabel: "Mermaid" };
}

/**
 * Extract authored Mermaid code fences from every feature document, retaining the
 * heading and original source location so diagrams stay tied to their evidence.
 * No diagram content or relationship is inferred from prose.
 *
 * @param {import("./index.d.ts").SpecProject} project
 * @returns {import("./index.d.ts").MermaidDiagram[]}
 */
export function extractMermaidDiagrams(project) {
  const diagrams = [];
  for (const feature of project?.features || []) {
    for (const document of (feature.documents || []).filter(item => /\.md$/i.test(item.path))) {
      const lines = splitLines(document.content);
      let activeFence = null;
      let codeLines = [];
      let currentHeading = "";
      let diagramNumber = 0;

      const collectDiagram = contentLines => {
        const code = contentLines.map(({ text }) => text).join("\n").trim();
        if (!code) return;
        diagramNumber += 1;
        const { kind, kindLabel } = mermaidDiagramType(contentLines.map(({ text }) => text));
        const firstCodeLine = contentLines.find(({ text }) => text.trim() && !text.trim().startsWith("%%") && text.trim() !== "---");
        const source = sourceReference(document.path, (firstCodeLine || contentLines[0]).index + 1);
        diagrams.push({
          id: `${feature.slug}:${document.path}:${source.line}`,
          title: currentHeading || `${kindLabel} ${diagramNumber}`,
          kind,
          kindLabel,
          feature: feature.name,
          featureSlug: feature.slug,
          source,
          code
        });
      };

      for (let index = 0; index < lines.length; index += 1) {
        const line = lineForMatching(lines[index], index);
        if (activeFence) {
          const closing = line.match(/^ {0,3}(`+|~+)\s*$/);
          if (closing && closing[1][0] === activeFence.character && closing[1].length >= activeFence.length) {
            if (activeFence.language === "mermaid") collectDiagram(codeLines);
            activeFence = null;
            codeLines = [];
          } else if (activeFence.language === "mermaid") {
            codeLines.push({ text: line, index });
          }
          continue;
        }

        const opening = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
        if (opening && !(opening[1][0] === "`" && opening[2].includes("`"))) {
          const language = opening[2].trim().split(/\s+/, 1)[0].toLowerCase();
          activeFence = { character: opening[1][0], length: opening[1].length, language };
          codeLines = [];
          continue;
        }

        const heading = line.match(/^ {0,3}#{1,6}[\t ]+(.+?)[\t ]*#*[\t ]*$/);
        if (heading) currentHeading = heading[1].trim();
      }

      if (activeFence?.language === "mermaid") collectDiagram(codeLines);
    }
  }
  return diagrams;
}

const API_METHOD_PATTERN = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE)[\t ]+(\/[^\s]+?)(?:[\t ]+(?:—|–|-)[\t ]+(.+?))?$/i;

/**
 * Extract explicitly headed API operations from existing feature api-contract documents.
 * Operation ranges stop at the next operation or a non-operation heading at the same or
 * a shallower level. Fenced examples are never interpreted as headings.
 *
 * @param {import("./index.d.ts").SpecProject} project
 * @returns {import("./index.d.ts").ApiOperation[]}
 */
export function extractApiOperations(project) {
  const operations = [];

  for (const feature of project?.features || []) {
    for (const document of (feature.documents || []).filter(item => item.type === "api-contract")) {
      const lines = splitLines(document.content);
      const headings = [];
      forEachOutsideCodeFence(document.content, (rawLine, lineNumber) => {
        const line = lineForMatching(rawLine, lineNumber - 1);
        const heading = line.match(/^ {0,3}(#{1,6})[\t ]+(.+?)[\t ]*$/);
        if (!heading) return;
        const text = heading[2].replace(/[\t ]+#+[\t ]*$/, "").trim();
        const parsed = heading[1].length >= 2 ? text.match(API_METHOD_PATTERN) : null;
        headings.push({
          index: lineNumber - 1,
          level: heading[1].length,
          ...(parsed ? {
            operation: {
              method: parsed[1].toUpperCase(),
              path: parsed[2],
              title: (parsed[3] || "").trim()
            }
          } : {})
        });
      });

      const addOperation = (heading, endIndexExclusive) => {
        const sourceLine = heading.index + 1;
        operations.push({
          id: `${feature.slug}:${document.path}:${sourceLine}`,
          feature: feature.name,
          featureSlug: feature.slug,
          method: heading.operation.method,
          path: heading.operation.path,
          title: heading.operation.title,
          headingLevel: heading.level,
          body: lines.slice(heading.index + 1, endIndexExclusive).join("\n"),
          bodyStartLine: sourceLine + 1,
          endLine: Math.max(sourceLine, endIndexExclusive),
          source: sourceReference(document.path, sourceLine)
        });
      };

      let activeOperation = null;
      for (const heading of headings) {
        if (activeOperation && (heading.operation || heading.level <= activeOperation.level)) {
          addOperation(activeOperation, heading.index);
          activeOperation = null;
        }
        if (heading.operation) activeOperation = heading;
      }
      if (activeOperation) addOperation(activeOperation, lines.length);
    }
  }

  return operations;
}

/**
 * Build the shared Spec Kit project model from decoded project-relative files.
 * This function is deterministic and performs no filesystem, network, or DOM I/O.
 *
 * @param {{name: string, files: Array<{path: string, content: string, lastModified?: number}>}} input
 */
export function parseSpecKitProject({ name, files = [], extensions = [], installedExtensions = [], extensionAdapters = [] }) {
  const normalizedFiles = files.map(file => ({
    path: normalizePath(file.path),
    content: String(file.content ?? ""),
    ...(Number.isFinite(file.lastModified) ? { lastModified: file.lastModified } : {})
  }));
  const normalizedExtensions = inferExtensionDefinitions(normalizedFiles, extensions);
  const normalizedInstalledExtensions = normalizeInstalledExtensions(installedExtensions);
  if (normalizedInstalledExtensions.some(extension => extension.id === "improve")
    && !normalizedExtensions.some(extension => extension.id === "improve")) {
    normalizedExtensions.push({ id: "improve", name: "Improve", paths: ["specs/improves"], adapter: "improve" });
    normalizedExtensions.sort((left, right) => left.id.localeCompare(right.id));
  }

  const groups = new Map();
  for (const file of normalizedFiles) {
    const location = recognizedFeatureDocument(file.path);
    if (!location) continue;
    if (!groups.has(location.slug)) groups.set(location.slug, []);
    groups.get(location.slug).push({ ...file, type: location.type });
  }

  const features = [...groups.entries()].map(([slug, documents], index) => {
    const docs = Object.fromEntries(documents
      .filter(document => document.type !== "checklist" && document.type !== "contract")
      .map(document => [document.type, document.content]));
    const spec = documents.find(document => document.type === "spec")?.content || "";
    const title = firstHeading(spec) || folderTitle(slug) || `Feature ${index + 1}`;
    const modified = documents.reduce((latest, document) => Math.max(latest, document.lastModified || 0), 0);

    const feature = {
      id: slug.match(/^(\d+)/)?.[1] || String(index + 1).padStart(3, "0"),
      slug,
      name: title,
      description: firstSummaryParagraph(spec),
      ...(modified ? { lastModified: modified } : {}),
      documents: documents.map(({ type, path, content, lastModified }) => ({
        type,
        path,
        content,
        ...(lastModified ? { lastModified } : {})
      })),
      docs,
      requirements: [],
      userStories: [],
      clarifications: [],
      tasks: [],
      checklists: [],
      contracts: []
    };
    const specDocument = feature.documents.find(document => document.type === "spec");
    const taskDocument = feature.documents.find(document => document.type === "tasks");
    if (specDocument) {
      feature.requirements = parseRequirements(specDocument, feature);
      feature.userStories = parseUserStories(specDocument, feature);
      feature.clarifications = parseClarifications(specDocument, feature);
    }
    if (taskDocument) feature.tasks = parseTasks(taskDocument, feature);
    feature.checklists = documents.filter(document => document.type === "checklist")
      .map(document => parseChecklist(document, feature))
      .sort((left, right) => Number(right.kind === "builtin") - Number(left.kind === "builtin") || compareText(left.path, right.path));
    feature.contracts = documents.filter(document => document.type === "contract")
      .map(document => ({
        feature: feature.name,
        featureSlug: feature.slug,
        path: document.path,
        format: contractFormat(document.path),
        content: document.content,
        source: sourceReference(document.path, 1)
      }))
      .sort((left, right) => compareText(left.path, right.path));
    const taskCount = feature.tasks.length;
    feature.progress = taskCount
      ? Math.round(feature.tasks.filter(task => task.completed).length / taskCount * 100)
      : 0;
    return feature;
  });

  const constitution = findConstitution(normalizedFiles);
  const extensionFiles = normalizedFiles.filter(file => isExtensionArtifactPath(file.path, normalizedExtensions)
    && !recognizedFeatureDocument(file.path)
    && !/^(?:\.specify\/memory\/constitution\.md|constitution\.md|\.specify\/workflows\/(?:[^/]+\/)*workflow\.ya?ml)$/i.test(file.path));
  const extensionArtifacts = parseExtensionArtifacts(extensionFiles, normalizedExtensions, extensionAdapters);
  const requirements = features.flatMap(feature => feature.requirements);
  const userStories = features.flatMap(feature => feature.userStories);
  const clarifications = features.flatMap(feature => feature.clarifications);
  const tasks = features.flatMap(feature => feature.tasks);
  const checklists = features.flatMap(feature => feature.checklists);
  const configuredWorkflows = normalizedFiles
    .filter(file => /^\.specify\/workflows\/(?:[^/]+\/)*workflow\.ya?ml$/i.test(file.path))
    .map(file => parseConfiguredWorkflow(file))
    .filter(Boolean)
    .sort((left, right) => compareText(left.path, right.path));
  const project = {
    name: String(name || "Local project"),
    adapter: "spec-kit",
    extensions: normalizedExtensions,
    installedExtensions: normalizedInstalledExtensions,
    extensionArtifacts,
    ...(constitution ? {
      constitution: {
        path: constitution.path,
        content: constitution.content
      }
    } : {}),
    features,
    requirements,
    userStories,
    clarifications,
    tasks,
    checklists,
    configuredWorkflows
  };
  project.workflowStages = buildWorkflowStages(project);
  return project;
}

export { parseExtensionArtifacts, registerExtensionAdapter } from "./extensions.js";
