import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { embedProjectSnapshot } from "./project-data.js";

const appRoot = path.dirname(fileURLToPath(import.meta.url));
export const STATIC_ASSET_PATHS = Object.freeze([
  "app.js",
  "styles.css",
  "sample-data.js",
  "project-data.js",
  "git-history.js",
  "packages/core/index.js"
]);

const allowedAssets = new Set(["index.html", ...STATIC_ASSET_PATHS]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function isOutsideRoot(root, filename) {
  const relative = path.relative(root, filename);
  return relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
}

export function createSpecLensServer({ root = appRoot, snapshot = null } = {}) {
  const staticRoot = path.resolve(root);
  return http.createServer(async (request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD" }).end("Method not allowed");
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }

    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const filename = path.resolve(staticRoot, relative);
    if (isOutsideRoot(staticRoot, filename)) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    const assetPath = path.relative(staticRoot, filename).replace(/\\/g, "/");
    if (!allowedAssets.has(assetPath)) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }

    try {
      let body = await readFile(filename);
      if (assetPath === "index.html" && snapshot) {
        body = Buffer.from(embedProjectSnapshot(body.toString("utf8"), snapshot), "utf8");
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

export function listenSpecLensServer({ root = appRoot, snapshot = null, port = 4400, host = "127.0.0.1" } = {}) {
  const server = createSpecLensServer({ root, snapshot });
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
