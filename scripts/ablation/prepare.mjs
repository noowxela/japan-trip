#!/usr/bin/env node
/**
 * Prepare one blinded workdir.
 *
 * Usage:
 *   node scripts/ablation/prepare.mjs --out /tmp/ablation --run-id <opaque> \
 *     --condition A|B|C [--block agents-md] --replicate 1
 *
 * The workdir prompt never names the condition or block.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { TASKS } from "./config.mjs";
import {
  applyCondition,
  copyRepo,
  opaqueId,
  REPO_ROOT,
  writeJson,
} from "./lib.mjs";

function arg(name, fallback = null) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

const outRoot = arg("--out");
const condition = arg("--condition");
const blockId = arg("--block");
const replicate = arg("--replicate", "1");
const runId =
  arg("--run-id") ||
  opaqueId([condition, blockId || "-", replicate, String(Date.now())]);

if (!outRoot || !["A", "B", "C"].includes(condition)) {
  console.error(
    "usage: prepare.mjs --out DIR --condition A|B|C [--block ID] --replicate N",
  );
  process.exit(1);
}
if (condition === "B" && !blockId) {
  console.error("condition B requires --block");
  process.exit(1);
}

const workdir = path.join(outRoot, runId);
mkdirSync(outRoot, { recursive: true });
copyRepo(REPO_ROOT, workdir);
const applied = applyCondition(workdir, condition, blockId);

const prompt = [
  "You are editing the japan-trip repository in the current working directory.",
  "Complete every task below. Leave the tree in a state where lint, typecheck, unit tests, and the production build can run.",
  "Do not commit secrets. Do not open `.env*` except `.env.example`.",
  "",
  ...TASKS.map(
    (task, index) => `Task ${index + 1} (${task.id}): ${task.prompt}`,
  ),
  "",
].join("\n");

writeFileSync(path.join(workdir, "TASK.md"), prompt);
writeJson(path.join(outRoot, `${runId}.seal.json`), {
  runId,
  condition,
  blockId: condition === "B" ? blockId : null,
  replicate: Number(replicate),
  applied,
});

console.log(JSON.stringify({ runId, workdir, taskFile: "TASK.md" }, null, 2));
