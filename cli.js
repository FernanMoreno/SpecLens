#!/usr/bin/env node

import { constants as fsConstants, realpathSync } from "node:fs";
import { copyFile, lstat, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseSpecKitProject } from "./packages/core/index.js";
import { embedProjectSnapshot, serializeProjectSnapshot } from "./project-data.js";
import { collectSpecHistory } from "./git-history.js";
import { listenSpecLensServer, STATIC_ASSET_PATHS } from "./server.mjs";
import { listMermaidBrowserAssets, MERMAID_LICENSE_FILE, resolveMermaidBrowserAsset } from "./mermaid-assets.mjs";

const packageRoot = path.dirname(fileURLToPath(import.meta.url));
const helpText = `SpecLens — local visual reader for Spec Kit projects

Usage:
  speclens [preview] [--project <directory>] [--port <number>]
  speclens build [--project <directory>] [--out <directory>]
  speclens agent setup [--project <directory>]
  speclens --help
  speclens --version

Options:
  --project <directory>  Project to read or configure (default: current directory)
  --port <number>        Preview port (default: 4400; use 0 for an available port)
  --out <directory>      Static portal output (default: ./speclens-site)
  -h, --help             Show this help
  -v, --version          Print the package version

Recognized files: Spec Kit constitution and workflow YAML, feature Markdown
artifacts, nested checklist Markdown, and Markdown/YAML/JSON/Proto contracts.
Feature artifacts live under specs/<feature>/.

agent setup installs the traceability and diagram-authoring skills for Claude Code.
`;

let cachedVersion;

const supportedDocuments = new Set([
  "spec.md",
  "plan.md",
  "tasks.md",
  "research.md",
  "data-model.md",
  "api-contract.md",
  "quickstart.md"
]);

const supportedContractExtensions = new Set([".md", ".yaml", ".yml", ".json", ".proto"]);

function isSupportedNestedArtifact(relativePath) {
  const normalized = relativePath.replace(/\\/g, "/");
  const name = path.posix.basename(normalized).toLowerCase();
  if (normalized.includes("/checklists/")) return name.endsWith(".md");
  if (normalized.includes("/contracts/")) return supportedContractExtensions.has(path.posix.extname(name));
  return normalized.startsWith(".specify/workflows/") && /^workflow\.ya?ml$/i.test(name);
}

async function inspectFile(projectRoot, relativePath) {
  const absolutePath = path.join(projectRoot, ...relativePath.split("/"));
  let metadata;
  try {
    metadata = await lstat(absolutePath);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error(`Cannot inspect project file "${relativePath}": ${error.message}`, { cause: error });
  }
  if (!metadata.isFile() || metadata.isSymbolicLink()) return null;

  let content;
  try {
    content = await readFile(absolutePath, "utf8");
  } catch (error) {
    throw new Error(`Cannot read project file "${relativePath}": ${error.message}`, { cause: error });
  }

  return {
    path: relativePath,
    content,
    lastModified: Math.max(0, Math.trunc(metadata.mtimeMs))
  };
}

async function listDirectory(directoryPath, description) {
  try {
    return await readdir(directoryPath, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw new Error(`Cannot read ${description}: ${error.message}`, { cause: error });
  }
}

async function collectNestedArtifacts(projectRoot, relativeDirectory) {
  const absoluteDirectory = path.join(projectRoot, ...relativeDirectory.split("/"));
  let metadata;
  try {
    metadata = await lstat(absoluteDirectory);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw new Error(`Cannot inspect artifact directory "${relativeDirectory}": ${error.message}`, { cause: error });
  }
  if (!metadata.isDirectory() || metadata.isSymbolicLink()) return [];

  const files = [];
  async function visit(relativePath) {
    const absolutePath = path.join(projectRoot, ...relativePath.split("/"));
    const entries = await listDirectory(absolutePath, `artifact directory "${absolutePath}"`);
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const childPath = `${relativePath}/${entry.name}`;
      if (entry.isDirectory()) {
        await visit(childPath);
      } else if (entry.isFile() && isSupportedNestedArtifact(childPath)) {
        const file = await inspectFile(projectRoot, childPath);
        if (file) files.push(file);
      }
    }
  }

  await visit(relativeDirectory);
  return files;
}

export async function collectSpecKitFiles(projectDirectory = process.cwd()) {
  const projectRoot = path.resolve(projectDirectory);
  let projectMetadata;
  try {
    projectMetadata = await stat(projectRoot);
  } catch (error) {
    throw new Error(`Cannot read project directory "${projectRoot}": ${error.message}`, { cause: error });
  }
  if (!projectMetadata.isDirectory()) throw new Error(`Project path is not a directory: "${projectRoot}".`);

  const files = [];
  let constitution = await inspectFile(projectRoot, ".specify/memory/constitution.md");
  if (!constitution) constitution = await inspectFile(projectRoot, "constitution.md");
  if (constitution) files.push(constitution);

  const specsRoot = path.join(projectRoot, "specs");
  const featureEntries = await listDirectory(specsRoot, `the specs directory "${specsRoot}"`);
  for (const featureEntry of featureEntries) {
    if (!featureEntry.isDirectory() || featureEntry.isSymbolicLink()) continue;
    const featureDirectory = path.join(specsRoot, featureEntry.name);
    const documentEntries = await listDirectory(featureDirectory, `the feature directory "${featureDirectory}"`);
    for (const documentEntry of documentEntries) {
      if (!documentEntry.isFile() || documentEntry.isSymbolicLink()) continue;
      if (!supportedDocuments.has(documentEntry.name.toLowerCase())) continue;
      const relativePath = `specs/${featureEntry.name}/${documentEntry.name}`;
      const file = await inspectFile(projectRoot, relativePath);
      if (file) files.push(file);
    }
    for (const directoryName of ["checklists", "contracts"]) {
      files.push(...await collectNestedArtifacts(projectRoot, `specs/${featureEntry.name}/${directoryName}`));
    }
  }

  files.push(...await collectNestedArtifacts(projectRoot, ".specify/workflows"));

  if (!files.length) {
    throw new Error(`No recognized Spec Kit documents were found in "${projectRoot}". Expected a constitution or supported Markdown files under specs/<feature>/.`);
  }

  const snapshot = {
    name: path.basename(projectRoot) || "Local project",
    files
  };
  return JSON.parse(serializeProjectSnapshot(snapshot));
}

export function parseCliArguments(args = [], workingDirectory = process.cwd()) {
  if (!Array.isArray(args) || args.some(argument => typeof argument !== "string")) {
    throw new TypeError("CLI arguments must be a list of strings.");
  }
  if (args.includes("--help") || args.includes("-h")) return { command: "help" };
  if (args.includes("--version") || args.includes("-v")) return { command: "version" };

  const parsedArgs = [...args];
  let command = "preview";
  if (parsedArgs[0] === "agent") {
    parsedArgs.shift();
    const action = parsedArgs.shift();
    if (action !== "setup") throw new Error('Unknown agent command "' + (action || "") + '". Run "speclens agent setup".');
    command = "agent-setup";
  } else if (parsedArgs[0] === "preview" || parsedArgs[0] === "build") command = parsedArgs.shift();
  else if (parsedArgs[0] && !parsedArgs[0].startsWith("-")) {
    throw new Error(`Unknown command "${parsedArgs[0]}". Run speclens --help to see available commands.`);
  }

  const values = new Map();
  for (let index = 0; index < parsedArgs.length; index++) {
    const argument = parsedArgs[index];
    if (!argument.startsWith("--")) throw new Error(`Unexpected argument "${argument}".`);
    const equalsIndex = argument.indexOf("=");
    const key = equalsIndex < 0 ? argument : argument.slice(0, equalsIndex);
    let value = equalsIndex < 0 ? null : argument.slice(equalsIndex + 1);
    if (!["--project", "--port", "--out"].includes(key)) throw new Error(`Unknown option "${key}".`);
    if (values.has(key)) throw new Error(`Option "${key}" may be provided only once.`);
    if (value === null) {
      value = parsedArgs[++index];
      if (!value || value.startsWith("--")) throw new Error(`Option "${key}" requires a value.`);
    }
    if (!value) throw new Error(`Option "${key}" requires a value.`);
    values.set(key, value);
  }

  const projectPath = path.resolve(workingDirectory, values.get("--project") || ".");
  if (command === "agent-setup") {
    if (values.has("--port") || values.has("--out")) throw new Error("Options --port and --out are not available with agent setup.");
    return { command, projectPath };
  }
  if (command === "preview") {
    if (values.has("--out")) throw new Error("Option --out is only available with the build command.");
    const portText = values.get("--port") || "4400";
    if (!/^\d+$/.test(portText)) throw new Error("Preview port must be an integer from 0 to 65535.");
    const port = Number(portText);
    if (!Number.isSafeInteger(port) || port < 0 || port > 65535) throw new Error("Preview port must be an integer from 0 to 65535.");
    return { command, projectPath, port };
  }

  if (values.has("--port")) throw new Error("Option --port is only available with the preview command.");
  return {
    command,
    projectPath,
    outputPath: path.resolve(workingDirectory, values.get("--out") || "speclens-site")
  };
}

export async function buildStaticPortal(snapshot, outputDirectory) {
  if (typeof outputDirectory !== "string" || !outputDirectory.trim()) {
    throw new TypeError("A static output directory is required.");
  }
  const outputPath = path.resolve(outputDirectory);
  try {
    const metadata = await lstat(outputPath);
    if (metadata.isSymbolicLink()) throw new Error(`Build output must not be a symbolic link: "${outputPath}".`);
    if (!metadata.isDirectory()) throw new Error(`Build output path is not a directory: "${outputPath}".`);
    if ((await readdir(outputPath)).length > 0) {
      throw new Error(`Build output directory is not empty: "${outputPath}". Choose a new or empty directory.`);
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }

  const indexTemplate = await readFile(path.join(packageRoot, "index.html"), "utf8");
  const indexHtml = embedProjectSnapshot(indexTemplate, snapshot);
  await mkdir(outputPath, { recursive: true });
  try {
    for (const assetPath of STATIC_ASSET_PATHS) {
      const source = path.join(packageRoot, ...assetPath.split("/"));
      const destination = path.join(outputPath, ...assetPath.split("/"));
      await mkdir(path.dirname(destination), { recursive: true });
      await copyFile(source, destination, fsConstants.COPYFILE_EXCL);
    }
    for (const assetPath of await listMermaidBrowserAssets()) {
      const source = resolveMermaidBrowserAsset(assetPath);
      const destination = path.join(outputPath, "vendor", "mermaid", assetPath);
      await mkdir(path.dirname(destination), { recursive: true });
      await copyFile(source, destination, fsConstants.COPYFILE_EXCL);
    }
    await copyFile(MERMAID_LICENSE_FILE, path.join(outputPath, "vendor", "mermaid", "LICENSE"), fsConstants.COPYFILE_EXCL);
    await writeFile(path.join(outputPath, "index.html"), indexHtml, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    throw new Error(`Could not create static portal in "${outputPath}": ${error.message}`, { cause: error });
  }
  return outputPath;
}

async function getPackageVersion() {
  if (!cachedVersion) {
    const packageData = JSON.parse(await readFile(path.join(packageRoot, "package.json"), "utf8"));
    cachedVersion = packageData.version || "0.0.0";
  }
  return cachedVersion;
}

function displayCount(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

async function ensureProjectDirectory(projectRoot, segments) {
  let current = projectRoot;
  for (const segment of segments) {
    current = path.join(current, segment);
    let metadata;
    try {
      metadata = await lstat(current);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      await mkdir(current);
      metadata = await lstat(current);
    }
    if (metadata.isSymbolicLink() || !metadata.isDirectory()) {
      throw new Error('Cannot install Claude Code setup through a non-directory or symbolic link: "' + path.relative(projectRoot, current) + '".');
    }
  }
  return current;
}

async function readOptionalRegularFile(filename, projectRoot) {
  let metadata;
  try {
    metadata = await lstat(filename);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  if (metadata.isSymbolicLink() || !metadata.isFile()) {
    throw new Error('Cannot install Claude Code setup over a non-file or symbolic link: "' + path.relative(projectRoot, filename) + '".');
  }
  return readFile(filename, "utf8");
}

async function installAgentSetup(projectDirectory) {
  const projectRoot = path.resolve(projectDirectory);
  const projectMetadata = await stat(projectRoot);
  if (!projectMetadata.isDirectory()) throw new Error('Project path is not a directory: "' + projectRoot + '".');

  const claudeDirectory = await ensureProjectDirectory(projectRoot, [".claude"]);
  const skills = [
    {
      slug: "speckit-traceability",
      heading: "# Spec Kit traceability",
      instruction: "Apply this workflow before creating or editing Spec Kit feature documents, especially spec.md and tasks.md."
    },
    {
      slug: "speclens-diagrams",
      heading: "# SpecLens diagrams",
      instruction: "Use this workflow when documenting a system with Mermaid diagrams for SpecLens."
    }
  ];
  const installations = [];
  for (const skill of skills) {
    const skillSource = path.join(packageRoot, ".agents", "skills", skill.slug, "SKILL.md");
    const skillContent = await readFile(skillSource, "utf8");
    const skillDirectory = await ensureProjectDirectory(projectRoot, [".claude", "skills", skill.slug]);
    const skillPath = path.join(skillDirectory, "SKILL.md");
    const existingSkill = await readOptionalRegularFile(skillPath, projectRoot);
    if (existingSkill !== null && existingSkill !== skillContent) {
      throw new Error('A different skill already exists at "' + path.relative(projectRoot, skillPath) + '". It was preserved; review or move it before running setup again.');
    }
    installations.push({
      ...skill,
      skillPath,
      skillContent,
      existingSkill,
      importLine: `@skills/${skill.slug}/SKILL.md`
    });
  }
  const instructionsPath = path.join(claudeDirectory, "CLAUDE.md");
  const existingInstructions = await readOptionalRegularFile(instructionsPath, projectRoot);
  let nextInstructions = existingInstructions || "";
  for (const skill of installations) {
    if (nextInstructions.includes(skill.importLine)) continue;
    const separator = !nextInstructions ? "" : nextInstructions.endsWith("\n\n") ? "" : nextInstructions.endsWith("\n") ? "\n" : "\n\n";
    nextInstructions += `${separator}${skill.heading}\n${skill.importLine}\n${skill.instruction}\n`;
  }

  const skillChanged = installations.some(skill => skill.existingSkill === null);
  const instructionsChanged = existingInstructions !== nextInstructions;
  for (const skill of installations) {
    if (skill.existingSkill === null) await writeFile(skill.skillPath, skill.skillContent, { encoding: "utf8", flag: "wx" });
  }
  if (instructionsChanged) {
    await writeFile(instructionsPath, nextInstructions, { encoding: "utf8", flag: existingInstructions === null ? "wx" : "w" });
  }

  const skillPaths = installations.map(skill => path.relative(projectRoot, skill.skillPath).replace(/\\/g, "/"));
  return {
    skillPath: skillPaths[0],
    skillPaths,
    skills: installations.map((skill, index) => ({ path: skillPaths[index], changed: skill.existingSkill === null })),
    instructionsPath: path.relative(projectRoot, instructionsPath).replace(/\\/g, "/"),
    skillChanged,
    instructionsChanged
  };
}

export async function runCli(args = process.argv.slice(2), {
  workingDirectory = process.cwd(),
  stdout = process.stdout,
  stderr = process.stderr
} = {}) {
  let options;
  try {
    options = parseCliArguments(args, workingDirectory);
  } catch (error) {
    stderr.write(`SpecLens: ${error.message}\n`);
    return { exitCode: 2 };
  }

  try {
    if (options.command === "help") {
      stdout.write(helpText);
      return { exitCode: 0 };
    }
    const version = await getPackageVersion();
    if (options.command === "version") {
      stdout.write(`SpecLens v${version}\n`);
      return { exitCode: 0 };
    }
    if (options.command === "agent-setup") {
      const setup = await installAgentSetup(options.projectPath);
      for (const skill of setup.skills) {
        stdout.write((skill.changed ? "✓ Installed " : "✓ Already installed: ") + skill.path + "\n");
      }
      stdout.write((setup.instructionsChanged ? "✓ Updated " : "✓ Already configured: ") + setup.instructionsPath + "\n");
      stdout.write("Open Claude Code in this project to load the SpecLens skills.\n");
      return { exitCode: 0, setup };
    }
    if (options.command === "build") {
      const snapshot = await collectSpecKitFiles(options.projectPath);
      snapshot.history = await collectSpecHistory(options.projectPath);
      const outputPath = await buildStaticPortal(snapshot, options.outputPath);
      stdout.write(`Static portal created at ${outputPath}\n`);
      stdout.write("Serve this directory with any static web host.\n");
      return { exitCode: 0, outputPath, snapshot };
    }

    const snapshot = await collectSpecKitFiles(options.projectPath);
    snapshot.history = await collectSpecHistory(options.projectPath);
    const project = parseSpecKitProject(snapshot);
    const server = await listenSpecLensServer({ root: packageRoot, projectRoot: options.projectPath, snapshot, port: options.port, host: "127.0.0.1" });
    const actualPort = server.address().port;
    const url = `http://127.0.0.1:${actualPort}`;
    stdout.write(`SpecLens v${version}\n`);
    stdout.write("✓ Spec Kit project detected\n");
    stdout.write(project.constitution ? "✓ Constitution loaded\n" : "· No constitution found\n");
    stdout.write(`✓ ${displayCount(project.features.length, "feature")} discovered\n`);
    stdout.write(`✓ ${displayCount(project.requirements.length, "requirement")} indexed\n`);
    stdout.write(`✓ ${displayCount(project.userStories.length, "user story", "user stories")} indexed\n`);
    stdout.write(`✓ ${displayCount(project.tasks.length, "task")} indexed\n`);
    stdout.write(`Local: ${url}\n`);
    return { exitCode: 0, server, snapshot, url };
  } catch (error) {
    const message = error.code === "EADDRINUSE"
      ? `Port ${options.port} is already in use. Choose another with --port <number>.`
      : error.message;
    stderr.write(`SpecLens: ${message}\n`);
    return { exitCode: 1 };
  }
}

let isMain = false;
if (process.argv[1]) {
  try {
    isMain = pathToFileURL(realpathSync(path.resolve(process.argv[1]))).href === import.meta.url;
  } catch {
    isMain = false;
  }
}
if (isMain) {
  runCli().then(result => {
    if (result.exitCode !== 0) process.exitCode = result.exitCode;
  });
}
