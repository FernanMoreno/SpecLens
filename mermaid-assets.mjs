import { createRequire } from "node:module";
import { readdir } from "node:fs/promises";
import path from "node:path";

const require = createRequire(import.meta.url);
const mermaidDist = path.dirname(require.resolve("mermaid"));
const mermaidPackageRoot = path.resolve(mermaidDist, "..");
const mainAsset = "mermaid.esm.min.mjs";
const chunkPrefix = "chunks/mermaid.esm.min/";

export const MERMAID_LICENSE_FILE = path.join(mermaidPackageRoot, "LICENSE");

export async function listMermaidBrowserAssets() {
  const chunkDirectory = path.join(mermaidDist, "chunks", "mermaid.esm.min");
  const chunks = (await readdir(chunkDirectory, { withFileTypes: true }))
    .filter(entry => entry.isFile() && /^[A-Za-z0-9._-]+\.mjs$/.test(entry.name))
    .map(entry => `${chunkPrefix}${entry.name}`)
    .sort();
  return [mainAsset, ...chunks];
}

export function resolveMermaidBrowserAsset(assetPath) {
  if (assetPath === mainAsset) return path.join(mermaidDist, mainAsset);
  if (typeof assetPath !== "string" || !assetPath.startsWith(chunkPrefix)) return null;
  const filename = assetPath.slice(chunkPrefix.length);
  if (!/^[A-Za-z0-9._-]+\.mjs$/.test(filename)) return null;
  return path.join(mermaidDist, "chunks", "mermaid.esm.min", filename);
}
