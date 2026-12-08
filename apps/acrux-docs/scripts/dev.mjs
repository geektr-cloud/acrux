import { spawn } from "node:child_process";
import { watch } from "node:fs";
import { fileURLToPath } from "node:url";

const uiRoot = fileURLToPath(new URL("../../../packages/acrux-ui", import.meta.url));
const server = spawn("pnpm", ["exec", "vitepress", "dev"], { stdio: "inherit" });
const watchers = [watch(`${uiRoot}/src`, { recursive: true }, scheduleRegistryBuild)];
const manifestWatcher = watch(`${uiRoot}/registries/acrux-ui.json`, scheduleRegistryBuild);
watchers.push(manifestWatcher);

let timer;
let building = false;
let queued = false;
let closing = false;

function scheduleRegistryBuild() {
  clearTimeout(timer);
  timer = setTimeout(runRegistryBuild, 150);
}

async function runRegistryBuild() {
  if (closing) return;
  if (building) {
    queued = true;
    return;
  }
  building = true;
  console.log("[acrux-docs] UI source changed; rebuilding registry…");
  const child = spawn("pnpm", ["run", "registry:build"], { stdio: "inherit" });
  child.on("exit", (code) => {
    building = false;
    if (code !== 0) console.error(`[acrux-docs] registry build failed (${code})`);
    if (queued) {
      queued = false;
      void runRegistryBuild();
    }
  });
}

function close(code = 0) {
  if (closing) return;
  closing = true;
  clearTimeout(timer);
  for (const watcher of watchers) watcher.close();
  if (!server.killed) server.kill("SIGTERM");
  process.exitCode = code;
}

server.on("exit", (code) => close(code ?? 0));
process.on("SIGINT", () => close());
process.on("SIGTERM", () => close());
