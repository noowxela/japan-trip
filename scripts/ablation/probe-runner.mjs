#!/usr/bin/env node
/**
 * Detect whether this environment can execute genuine coding-agent replicates.
 * Prints JSON. Exit 0 only when a usable runner is found.
 */
import { spawnSync } from "node:child_process";
import { RUNNER_CANDIDATES } from "./config.mjs";

function which(name) {
  const result = spawnSync("bash", ["-lc", `command -v ${name}`], {
    encoding: "utf8",
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

const found = [];
const missing = [];
for (const name of RUNNER_CANDIDATES) {
  const resolved = which(name);
  if (resolved) found.push({ name, path: resolved });
  else missing.push(name);
}

const envNames = Object.keys(process.env)
  .filter((key) =>
    /^(OPENAI|ANTHROPIC|GEMINI|GROK|XAI|CURSOR_API|LLM_|AZURE_OPENAI|GOOGLE_API)/.test(
      key,
    ),
  )
  .sort();

const override = process.env.ABLATION_RUNNER || null;
const usable = Boolean(override) || (found.length > 0 && envNames.length > 0);

const report = {
  usable,
  override,
  foundOnPath: found,
  missingFromPath: missing,
  modelEnvNamesPresent: envNames,
  reason: usable
    ? "A runner override or a PATH CLI plus model credentials is present."
    : "No coding-agent CLI with model credentials is available in this environment.",
};

console.log(JSON.stringify(report, null, 2));
process.exit(usable ? 0 : 2);
