import http from "node:http";
import { lstat, readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { embedProjectSnapshot, isRecognizedSpecKitPath } from "./project-data.js";
import { resolveMermaidBrowserAsset } from "./mermaid-assets.mjs";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
export const STATIC_ASSET_PATHS = Object.freeze([
  "app.js",
  "document-labels.js",
  "speclens-mark.svg",
  "styles.css",
  "project-data.js",
  "git-history.js",
  "packages/core/index.js",
  "packages/core/extensions.js"
]);

const allowedAssets = new Set(["index.html", ...STATIC_ASSET_PATHS]);
const MAX_EDIT_REQUEST_BYTES = 5 * 1024 * 1024;
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8"
};

function isOutsideRoot(root, filename) {
  const relative = path.relative(root, filename);
  return relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  }).end(JSON.stringify(payload));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let failed = false;
    request.on("data", chunk => {
      size += chunk.length;
      if (size > MAX_EDIT_REQUEST_BYTES) {
        if (!failed) {
          failed = true;
          reject(Object.assign(new Error("Edit request is too large."), { status: 413 }));
          request.resume();
        }
        return;
      }
      if (!failed) chunks.push(chunk);
    });
    request.on("end", () => {
      if (failed) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("Request body must be valid JSON."), { status: 400 }));
      }
    });
    request.on("error", error => {
      if (!failed) reject(error);
    });
  });
}

async function saveProjectDocument({ request, response, url, projectRoot, extensions = [] }) {
  const hostName = url.hostname.toLowerCase();
  if (!["localhost", "127.0.0.1"].includes(hostName) || request.headers.origin !== url.origin) {
    sendJson(response, 403, { error: "Document edits are only accepted from this local SpecLens preview." });
    return;
  }
  if (!projectRoot) {
    sendJson(response, 403, { error: "This SpecLens instance is read only. Start the local CLI preview to save edits." });
    return;
  }
  if (!String(request.headers["content-type"] || "").toLowerCase().startsWith("application/json")) {
    sendJson(response, 415, { error: "Use application/json to save a document." });
    return;
  }

  let payload;
  try {
    payload = await readJsonBody(request);
  } catch (error) {
    sendJson(response, error.status || 400, { error: error.message || "Could not read the edit request." });
    return;
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)
    || !isRecognizedSpecKitPath(payload.path, extensions)
    || typeof payload.content !== "string"
    || typeof payload.expectedContent !== "string") {
    sendJson(response, 400, { error: "A supported project-relative path, content, and expectedContent are required." });
    return;
  }
  if (Buffer.byteLength(payload.content, "utf8") > MAX_EDIT_REQUEST_BYTES) {
    sendJson(response, 413, { error: "The edited document is too large to save." });
    return;
  }

  const root = path.resolve(projectRoot);
  const segments = payload.path.split("/");
  let filename = root;
  try {
    for (let index = 0; index < segments.length; index += 1) {
      filename = path.join(filename, segments[index]);
      const metadata = await lstat(filename);
      if (metadata.isSymbolicLink()) {
        sendJson(response, 403, { error: "Symbolic links cannot be edited from SpecLens." });
        return;
      }
      if (index < segments.length - 1 && !metadata.isDirectory()) {
        sendJson(response, 403, { error: "The document path contains a non-directory segment." });
        return;
      }
      if (index === segments.length - 1 && !metadata.isFile()) {
        sendJson(response, 404, { error: "Only an existing project document can be edited." });
        return;
      }
    }

    const [realRoot, realFilename] = await Promise.all([realpath(root), realpath(filename)]);
    if (isOutsideRoot(realRoot, realFilename)) {
      sendJson(response, 403, { error: "The document is outside the selected project." });
      return;
    }
    const currentContent = await readFile(realFilename, "utf8");
    if (currentContent !== payload.expectedContent) {
      sendJson(response, 409, { error: "This document changed on disk after it was opened. Reload it before saving." });
      return;
    }
    await writeFile(realFilename, payload.content, "utf8");
    const updated = await lstat(realFilename);
    sendJson(response, 200, {
      ok: true,
      path: payload.path,
      content: payload.content,
      lastModified: Math.max(0, Math.trunc(updated.mtimeMs))
    });
  } catch (error) {
    sendJson(response, 500, { error: `Could not save this document: ${error.message}` });
  }
}

export function createSpecLensServer({ root = appRoot, projectRoot = null, snapshot = null } = {}) {
  const staticRoot = path.resolve(root);
  const writableProjectRoot = projectRoot ? path.resolve(projectRoot) : null;
  const projectExtensions = snapshot?.extensions || [];
  return http.createServer(async (request, response) => {
    let url;
    try {
      url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/documents/save") {
      await saveProjectDocument({ request, response, url, projectRoot: writableProjectRoot, extensions: projectExtensions });
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
      return;
    }

    let relative;
    try {
      const pathname = decodeURIComponent(url.pathname);
      relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }

    const staticFilename = path.resolve(staticRoot, relative);
    if (isOutsideRoot(staticRoot, staticFilename)) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    const assetPath = path.relative(staticRoot, staticFilename).replace(/\\/g, "/");
    const isMermaidAsset = assetPath.startsWith("vendor/mermaid/");
    const filename = isMermaidAsset
      ? resolveMermaidBrowserAsset(assetPath.slice("vendor/mermaid/".length))
      : staticFilename;
    if (!filename || (!isMermaidAsset && !allowedAssets.has(assetPath))) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }

    try {
      let body = await readFile(filename);
      if (assetPath === "index.html" && snapshot) {
        let html = embedProjectSnapshot(body.toString("utf8"), snapshot);
        html = html.replace("<!-- SPECLENS_EDIT_API -->", writableProjectRoot ? '<meta name="speclens-edit-api" content="enabled" />' : "");
        body = Buffer.from(html, "utf8");
      }
      response.writeHead(200, {
        "Content-Type": types[path.extname(filename)] || "application/octet-stream",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store"
      });
      if (request.method === "HEAD") response.end();
      else response.end(body);
    } catch {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
    }
  });
}

export function listenSpecLensServer({ root = appRoot, projectRoot = null, snapshot = null, port = 4400, host = "127.0.0.1" } = {}) {
  const server = createSpecLensServer({ root, projectRoot, snapshot });
  return new Promise((resolve, reject) => {
    const onError = error => {
      server.removeListener("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.removeListener("error", onError);
      resolve(server);
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, host);
  });
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  const port = Number(process.env.PORT || 4400);
  listenSpecLensServer({ port })
    .then(() => console.log(`SpecLens preview: http://localhost:${port}`))
    .catch(error => {
      console.error(`Cannot start SpecLens preview: ${error.message}`);
      process.exitCode = 1;
    });
}
