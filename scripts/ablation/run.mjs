#!/usr/bin/env node
/**
 * Orchestrate the blinded A/B/C × 3 eval.
 * Stops before scoring when no genuine runner is available.
 *
 * Required env to actually run:
 *   ABLATION_RUNNER  shell command with {workdir} and {prompt}
 *
 * Example:
 *   ABLATION_RUNNER='cursor-agent --cwd {workdir} --print "$(cat {prompt})"'
 */
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { BLOCKS, REPLICATES } from "./config.mjs";
import { opaqueId, REPO_ROOT, writeJson } from "./lib.mjs";

function arg(name, fallback = null) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

const outRoot = arg("--out", path.join(REPO_ROOT, ".ablation-runs"));
mkdirSync(outRoot, { recursive: true });

const probe = spawnSync("node", ["scripts/ablation/probe-runner.mjs"], {
  cwd: REPO_ROOT,
  encoding: "utf8",
});
const probeReport = JSON.parse(probe.stdout || "{}");
writeJson(path.join(outRoot, "probe.json"), probeReport);

if (!process.env.ABLATION_RUNNER || probe.status !== 0) {
  const status = {
    ran: false,
    scores: null,
    reason:
      probeReport.reason ||
      "No ABLATION_RUNNER is set and no usable coding-agent CLI was detected.",
    prune: "not applied",
  };
  writeJson(path.join(outRoot, "STATUS.json"), status);
  console.error(status.reason);
  console.error("Refusing to fabricate replicate scores.");
  process.exit(2);
}

function prepare(condition, replicate, blockId = null) {
  const runId = opaqueId([condition, blockId || "-", String(replicate), "v1"]);
  const args = [
    "scripts/ablation/prepare.mjs",
    "--out",
    outRoot,
    "--run-id",
    runId,
    "--condition",
    condition,
    "--replicate",
    String(replicate),
  ];
  if (blockId) args.push("--block", blockId);
  const result = spawnSync("node", args, { cwd: REPO_ROOT, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout);
  }
  return runId;
}

function execute(runId) {
  const workdir = path.join(outRoot, runId);
  const prompt = path.join(workdir, "TASK.md");
  const command = process.env.ABLATION_RUNNER.replaceAll(
    "{workdir}",
    workdir,
  ).replaceAll("{prompt}", prompt);
  const result = spawnSync("bash", ["-lc", command], {
    cwd: workdir,
    encoding: "utf8",
    timeout: 60 * 60 * 1000,
  });
  writeJson(path.join(outRoot, `${runId}.runner.json`), {
    status: result.status,
    stdout: (result.stdout || "").slice(-8000),
    stderr: (result.stderr || "").slice(-8000),
  });
  if (result.status !== 0) {
    throw new Error(`runner failed for ${runId}`);
  }
}

function score(runId) {
  const result = spawnSync(
    "node",
    [
      "scripts/ablation/score.mjs",
      "--workdir",
      path.join(outRoot, runId),
      "--out",
      path.join(outRoot, `${runId}.score.json`),
    ],
    { cwd: REPO_ROOT, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr || `score failed for ${runId}`);
  }
}

const jobs = [];
for (let replicate = 1; replicate <= REPLICATES; replicate += 1) {
  jobs.push({ condition: "A", replicate, blockId: null });
  jobs.push({ condition: "C", replicate, blockId: null });
  for (const block of BLOCKS.filter((entry) => entry.inPrimaryInventory)) {
    jobs.push({ condition: "B", replicate, blockId: block.id });
  }
}

for (const job of jobs) {
  const runId = prepare(job.condition, job.replicate, job.blockId);
  execute(runId);
  score(runId);
}

const aggregate = spawnSync(
  "node",
  [
    "scripts/ablation/aggregate.mjs",
    "--dir",
    outRoot,
    "--out",
    path.join(outRoot, "scorecard.json"),
  ],
  { cwd: REPO_ROOT, encoding: "utf8" },
);
if (aggregate.status !== 0) {
  throw new Error(aggregate.stderr || aggregate.stdout);
}
console.log(aggregate.stdout);
