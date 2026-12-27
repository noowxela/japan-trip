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

function run(command, args) {
  return spawnSync(command, args, {
    encoding: "utf8",
    timeout: 20000,
  });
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

const agentSdk = run("npx", ["--yes", "@grok/agent-sdk@0.8.7", "whoami", "--json"]);
const agentSdkSignedIn = agentSdk.status === 0;

const override = process.env.ABLATION_RUNNER || null;
const usable = Boolean(override) || (found.length > 0 && envNames.length > 0);

const report = {
  usable,
  override,
  foundOnPath: found,
  missingFromPath: missing,
  modelEnvNamesPresent: envNames,
  agentSdk: {
    attempted: true,
    signedIn: agentSdkSignedIn,
    status: agentSdk.status,
    stderr: (agentSdk.stderr || "").trim().slice(0, 500),
    stdout: (agentSdk.stdout || "").trim().slice(0, 500),
  },
  reason: usable
    ? "A runner override or a PATH CLI plus model credentials is present."
    : "No coding-agent CLI with model credentials is available in this environment.",
};

console.log(JSON.stringify(report, null, 2));
process.exit(usable ? 0 : 2);
