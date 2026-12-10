export type DocumentType = "spec" | "plan" | "tasks" | "research" | "data-model" | "api-contract" | "quickstart" | "checklist" | "contract";

export interface SourceReference {
  /** Repository-relative source path. */
  path: string;
  /** One-based source line. */
  line: number;
}

export interface ApiOperation {
  /** Stable key derived from the feature, document path, and source line. */
  id: string;
  feature: string;
  featureSlug: string;
  /** Explicit HTTP method normalized to uppercase. */
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS" | "TRACE";
  /** Explicit path preserved as authored. */
  path: string;
  /** Optional authored heading suffix. */
  title: string;
  /** Markdown heading level from 2 through 6. */
  headingLevel: number;
  /** Authored Markdown after the heading and before its exclusive boundary. */
  body: string;
  /** One-based source line for the first body line. */
  bodyStartLine: number;
  /** One-based inclusive last line owned by this operation. */
  endLine: number;
  source: SourceReference;
}

export type ValidationIssueCode =
  | "DUPLICATE_REQUIREMENT_ID"
  | "UNRESOLVED_REQUIREMENT_REFERENCE";

export interface ValidationIssue {
  code: ValidationIssueCode;
  severity: "error";
  /** Identifier spelling retained from the source document. */
  identifier: string;
  feature: string;
  featureSlug: string;
  /** Primary source location used for issue ordering and navigation. */
  source: SourceReference;
  /** All affected locations; duplicate issues include every definition. */
  sources: SourceReference[];
  message: string;
}

export type TraceabilityNodeType = "requirement" | "userStory" | "task";

export interface TraceabilityNode {
  type: TraceabilityNodeType;
  /** Authored requirement ID or generated user-story key; tasks have no authored ID by default. */
  id?: string;
  idOrigin?: "authored" | "generated";
  label: string;
  feature: string;
  featureSlug: string;
  source: SourceReference;
}

export interface TraceabilityLink {
  /** Stable key derived from the feature, endpoints, and evidence location. */
  id: string;
  relation: "references";
  explicit: true;
  /** Identifier token as authored at the evidence location. */
  identifier: string;
  feature: string;
  featureSlug: string;
  from: TraceabilityNode;
  to: TraceabilityNode;
  /** One-based source location containing the explicit reference. */
  source: SourceReference;
}

export interface Document {
  type: DocumentType;
  path: string;
  /** Original decoded Markdown string; never normalized by the parser. */
  content: string;
  lastModified?: number;
}

export interface ExtensionDefinition {
  /** Stable extension id used to select a trusted adapter. */
  id: string;
  /** Human-readable label shown in the extension artifact view. */
  name?: string;
  /** Project-relative directories whose text artifacts SpecLens may read. */
  paths: string[];
  /** Built-in or application-registered adapter id; defaults to `generic`. */
  adapter?: string;
}

export interface InstalledExtension {
  id: string;
  name: string;
}

export interface ExtensionArtifact {
  id: string;
  extensionId: string;
  extensionName: string;
  adapterId: string;
  adapterLabel: string;
  title: string;
  path: string;
  format: string;
  content: string;
  status: string;
  priority: string;
  plannedAt: string;
  depends: string[];
  category: string;
  source: SourceReference;
}

export interface ExtensionArtifactAdapter {
  id: string;
  label: string;
  matches: (artifact: Pick<ExtensionArtifact, "path" | "content" | "format">) => boolean;
  parse: (artifact: Omit<ExtensionArtifact, "status" | "priority" | "plannedAt" | "depends" | "category">) => Partial<Pick<ExtensionArtifact, "status" | "priority" | "plannedAt" | "depends" | "category">>;
}

export interface ChecklistItem {
  text: string;
  checked: boolean;
  section?: string;
  source: SourceReference;
}

export interface Clarification {
  question: string;
  answer: string;
  session?: string;
  feature: string;
  featureSlug: string;
  source: SourceReference;
}

export interface Checklist {
  feature: string;
  featureSlug: string;
  kind: "builtin" | "custom";
  path: string;
  title: string;
  total: number;
  checked: number;
  unchecked: number;
  gate: "passed" | "open" | "not-evaluated";
  items: ChecklistItem[];
}

export interface ContractArtifact {
  feature: string;
  featureSlug: string;
  path: string;
  format: "markdown" | "yaml" | "json" | "protobuf" | "text";
  content: string;
  source: SourceReference;
}

export interface WorkflowStage {
  id: string;
  label: string;
  kind: "artifact" | "gate" | "command";
  state: "present" | "open" | "not-found" | "not-evaluated" | "unrecorded" | "progress";
  detail: string;
  /** Source artifact or response expected from the stage; this is not execution evidence. */
  expected?: string;
  sources: SourceReference[];
}

export interface ConfiguredWorkflowStep {
  id: string;
  kind: "command" | "gate";
  command?: string;
  verdictInput?: string;
  message?: string;
  outcome: "unrecorded";
  source: SourceReference;
}

export interface ConfiguredWorkflow {
  name: string;
  path: string;
  steps: ConfiguredWorkflowStep[];
}

export interface ConstitutionDocument {
  path: string;
  content: string;
}

export interface Requirement {
  id: string;
  description: string;
  type: "Functional" | "Non-functional";
  feature: string;
  featureSlug: string;
  source: SourceReference;
}

export interface UserStory {
  /** Stable convenience key derived from the heading sequence. */
  id: string;
  idOrigin: "generated";
  sourceHeading: string;
  title: string;
  priority?: string;
  description: string;
  narrative: string;
  narrativeStartLine?: number;
  acceptanceTitle?: string;
  acceptanceStartLine?: number;
  acceptanceScenarios: AcceptanceScenario[];
  acceptanceNotes: AcceptanceNote[];
  otherContent: string;
  otherContentStartLine?: number;
  feature: string;
  featureSlug: string;
  source: SourceReference;
  /** Inclusive final line in the original spec.md story block. */
  endLine: number;
}

export interface AcceptanceStep {
  text: string;
  source: SourceReference;
}

export interface AcceptanceScenario {
  /** Display order generated by SpecLens within this story. */
  index: number;
  given: AcceptanceStep;
  when: AcceptanceStep;
  then: AcceptanceStep;
  source: SourceReference;
}

export interface AcceptanceNote {
  text: string;
  source: SourceReference;
}

export interface Task {
  description: string;
  completed: boolean;
  feature: string;
  featureSlug: string;
  source: SourceReference;
  /** Explicit leading task ID, such as T001. */
  taskId?: string;
  /** Present only when the task source includes a [P] marker. */
  parallelizable?: boolean;
  /** Exact US label authored in task text, such as US1 or US-001. */
  storyId?: string;
  /** Phase sequence number read from an explicit Phase N heading. */
  phaseNumber?: number;
  /** Authored phase title after the Phase N prefix. */
  phaseTitle?: string;
  /** User-story number explicitly written inside the phase heading. */
  phaseStoryNumber?: number;
  /** Authored story title extracted from the phase heading. */
  phaseStoryTitle?: string;
  /** Priority explicitly written in the phase heading. */
  phasePriority?: string;
  /** Latest deeper Markdown heading in the task document. */
  sectionTitle?: string;
}

export interface ModelAttribute {
  type: string;
  name: string;
  key?: "PK" | "FK" | "UK";
  description?: string;
  source: SourceReference;
}

export interface ModelEntity {
  name: string;
  feature: string;
  featureSlug: string;
  source: SourceReference;
  attributes: ModelAttribute[];
}

export interface ModelRelationship {
  fromEntity: string;
  fromCardinality: string;
  connector: "--" | "..";
  toCardinality: string;
  toEntity: string;
  label?: string;
  source: SourceReference;
}

export interface DataModelDiagram {
  id: string;
  title: string;
  feature: string;
  featureSlug: string;
  source: SourceReference;
  supported: boolean;
  unsupportedLines: number[];
  entities: ModelEntity[];
  relationships: ModelRelationship[];
}

export interface MermaidDiagram {
  /** Stable key derived from the feature, document path, and source line. */
  id: string;
  /** Nearest Markdown heading above the fenced diagram, when present. */
  title: string;
  kind: string;
  kindLabel: string;
  feature: string;
  featureSlug: string;
  source: SourceReference;
  /** Mermaid source exactly as authored inside the fenced block. */
  code: string;
}

export interface Feature {
  id: string;
  slug: string;
  name: string;
  description: string;
  progress: number;
  lastModified?: number;
  documents: Document[];
  /** Convenience content map retained for the existing reader UI. */
  docs: Partial<Record<DocumentType, string>>;
  requirements: Requirement[];
  userStories: UserStory[];
  clarifications: Clarification[];
  tasks: Task[];
  checklists: Checklist[];
  contracts: ContractArtifact[];
}

export interface SpecProject {
  name: string;
  adapter: "spec-kit";
  extensions: ExtensionDefinition[];
  installedExtensions: InstalledExtension[];
  extensionArtifacts: ExtensionArtifact[];
  constitution?: ConstitutionDocument;
  features: Feature[];
  requirements: Requirement[];
  userStories: UserStory[];
  clarifications: Clarification[];
  tasks: Task[];
  checklists: Checklist[];
  workflowStages: WorkflowStage[];
  configuredWorkflows: ConfiguredWorkflow[];
}

export interface ParseSpecKitProjectInput {
  name: string;
  extensions?: ExtensionDefinition[];
  installedExtensions?: InstalledExtension[];
  /** Trusted in-process adapters; repository files never load executable code. */
  extensionAdapters?: ExtensionArtifactAdapter[];
  files: Array<{
    /** Path relative to the project root. */
    path: string;
    /** Decoded source text. */
    content: string;
    lastModified?: number;
  }>;
}

/** Parse Spec Kit artifacts and inferred/configured extension outputs into a source-preserving project model. */
export function parseSpecKitProject(input: ParseSpecKitProjectInput): SpecProject;

/** Parse generic and adapter-backed extension text artifacts without executing repository code. */
export function parseExtensionArtifacts(files: ParseSpecKitProjectInput["files"], extensions?: ExtensionDefinition[], adapters?: ExtensionArtifactAdapter[]): ExtensionArtifact[];

/** Register trusted application code for one extension; project files are never imported or executed. */
export function registerExtensionAdapter(adapter: ExtensionArtifactAdapter): () => boolean;

/** Return deterministic feature-local requirement validation issues without mutating the project. */
export function validateSpecKitProject(project: SpecProject): ValidationIssue[];

/** Extract direct feature-local links supported by authored requirement or story ID mentions. */
export function extractTraceabilityLinks(project: SpecProject): TraceabilityLink[];

/** Extract supported Mermaid ER diagram blocks from feature-local data-model documents. */
export function extractDataModelDiagrams(project: SpecProject): DataModelDiagram[];

/** Extract authored Mermaid diagram blocks from every feature document. */
export function extractMermaidDiagrams(project: SpecProject): MermaidDiagram[];

/** Extract explicitly headed API operations from feature-local api-contract documents. */
export function extractApiOperations(project: SpecProject): ApiOperation[];
