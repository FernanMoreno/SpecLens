import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function availablePort() {
  const probe = createServer();
  await new Promise((resolve, reject) => {
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", resolve);
  });
  const { port } = probe.address();
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  return port;
}

test("local server serves the app and rejects paths outside the project", async context => {
  const port = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [path.join(root, "server.mjs")], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdio: "ignore"
  });

  context.after(async () => {
    if (child.exitCode !== null) return;
    child.kill();
    await Promise.race([
      new Promise(resolve => child.once("exit", resolve)),
      new Promise(resolve => setTimeout(resolve, 2_000))
    ]);
  });

  let response;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      response = await fetch(origin);
      break;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  assert.ok(response, "server should start within three seconds");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  assert.match(await response.text(), /SpecLens/);

  const appResponse = await fetch(`${origin}/app.js`);
  assert.equal(appResponse.status, 200);
  assert.match(appResponse.headers.get("content-type"), /javascript/);

  const traversalResponse = await fetch(`${origin}/%2e%2e%2fREADME.md`);
  assert.equal(traversalResponse.status, 403);
});
