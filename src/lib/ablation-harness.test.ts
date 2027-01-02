import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

function run(script: string, args: string[] = []) {
  return spawnSync("node", [script, ...args], {
    cwd: repoRoot,
    encoding: "utf8",
  });
}

describe("phase 3 ablation harness", () => {
  it("inventories the live agent-facing blocks and finds no .cursor/rules", () => {
    const result = run("scripts/ablation/inventory.mjs");
    expect(result.status, result.stderr).toBe(0);
    const inventory = JSON.parse(result.stdout) as {
      rulesDirExists: boolean;
      primary: Array<{ id: string; bytes: number }>;
      archive: { files: number };
    };
    expect(inventory.rulesDirExists).toBe(false);
    expect(inventory.primary.map((block) => block.id)).toEqual([
      "agents-md",
      "verify-skill",
      "architecture",
      "sdd-index",
      "sdd-018",
      "setup",
      "risks",
      "todo",
    ]);
    expect(inventory.primary.every((block) => block.bytes > 0)).toBe(true);
    expect(inventory.archive.files).toBe(23);
  });

  it("blinds the task file and keeps condition labels in the seal only", () => {
    const out = mkdtempSync(path.join(tmpdir(), "ablation-"));
    try {
      const prepared = run("scripts/ablation/prepare.mjs", [
        "--out",
        out,
        "--run-id",
        "deadbeefcafebabe",
        "--condition",
        "B",
        "--block",
        "risks",
        "--replicate",
        "1",
      ]);
      expect(prepared.status, prepared.stderr).toBe(0);
      const task = readFileSync(path.join(out, "deadbeefcafebabe", "TASK.md"), "utf8");
      expect(task).not.toMatch(/\bcondition\b/i);
      expect(task).not.toMatch(/\bablation\b/i);
      expect(task).not.toMatch(/\bblock\b/i);
      expect(task).not.toMatch(/\brisks\b/);
      const workspace = path.join(out, "deadbeefcafebabe");
      for (const hidden of [
        "scripts/ablation",
        "src/lib/ablation-harness.test.ts",
        "docs/audit",
      ]) {
        expect(existsSync(path.join(workspace, hidden)), hidden).toBe(false);
      }
      const workspacePackage = JSON.parse(
        readFileSync(path.join(workspace, "package.json"), "utf8"),
      ) as { scripts: Record<string, string> };
      expect(
        Object.keys(workspacePackage.scripts).some((name) =>
          name.startsWith("ablation:"),
        ),
      ).toBe(false);
      const seal = JSON.parse(
        readFileSync(path.join(out, "deadbeefcafebabe.seal.json"), "utf8"),
      ) as { condition: string; blockId: string };
      expect(seal.condition).toBe("B");
      expect(seal.blockId).toBe("risks");
      expect(
        existsSync(path.join(out, "deadbeefcafebabe", "docs/risks.md")),
      ).toBe(false);
      expect(
        existsSync(path.join(out, "deadbeefcafebabe", "docs/architecture.md")),
      ).toBe(true);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it("refuses to aggregate when real score files are missing", () => {
    const out = mkdtempSync(path.join(tmpdir(), "ablation-"));
    try {
      const result = run("scripts/ablation/aggregate.mjs", [
        "--dir",
        out,
        "--out",
        path.join(out, "scorecard.json"),
      ]);
      expect(result.status).not.toBe(0);
      expect(result.stderr + result.stdout).toMatch(/expected 3 replicates/);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it("stops the orchestrator instead of writing fabricated scores", () => {
    const out = mkdtempSync(path.join(tmpdir(), "ablation-"));
    try {
      const result = spawnSync(
        "node",
        ["scripts/ablation/run.mjs", "--out", out],
        {
          cwd: repoRoot,
          encoding: "utf8",
          env: { ...process.env, ABLATION_RUNNER: "" },
        },
      );
      expect(result.status).toBe(2);
      const status = JSON.parse(
        readFileSync(path.join(out, "STATUS.json"), "utf8"),
      ) as { ran: boolean; scores: null };
      expect(status.ran).toBe(false);
      expect(status.scores).toBeNull();
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
