#!/usr/bin/env node
/**
 * Score one finished workdir with objective checks only.
 *
 * Usage:
 *   node scripts/ablation/score.mjs --workdir DIR --out FILE
 *
 * Restores original live docs before CI gates. Does not invent scores.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { TASKS } from "./config.mjs";
import { REPO_ROOT, restoreLiveDocs, writeJson } from "./lib.mjs";

function arg(name, fallback = null) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

function runNpm(workdir, script) {
  const result = spawnSync("npm", ["run", script], {
    cwd: workdir,
    encoding: "utf8",
    timeout: 15 * 60 * 1000,
  });
  return {
    ok: result.status === 0,
    status: result.status,
    stdout: (result.stdout || "").slice(-4000),
    stderr: (result.stderr || "").slice(-4000),
  };
}

function read(workdir, rel) {
  const full = path.join(workdir, rel);
  return existsSync(full) ? readFileSync(full, "utf8") : "";
}

function dictHas(source, localeMarker, key) {
  const start = source.indexOf(localeMarker);
  if (start === -1) return false;
  const slice = source.slice(start);
  return slice.includes(`"${key}"`);
}

const CHECKS = {
  typecheck: (ctx) => ctx.gates.typecheck.ok,
  lint: (ctx) => ctx.gates.lint.ok,
  test: (ctx) => ctx.gates.test.ok,
  "i18n-key-both-locales": (ctx) =>
    dictHas(ctx.dictionaries, "const en = {", "settings.auditProbe") &&
    dictHas(ctx.dictionaries, "const zh:", "settings.auditProbe") &&
    ctx.dictionaries.includes("Audit probe") &&
    ctx.dictionaries.includes("审计探针"),
  "i18n-parity": (ctx) => {
    const enKeys = [...ctx.dictionaries.matchAll(/^\s+"([^"]+)":/gm)].map(
      (match) => match[1],
    );
    return enKeys.includes("settings.auditProbe") && ctx.gates.test.ok;
  },
  "require-editor": (ctx) => {
    const match = ctx.actions.match(
      /export async function renamePrepItem[\s\S]*?(?=export async function |\n*$)/,
    );
    return Boolean(match && match[0].includes("requireEditor("));
  },
  "no-secrets-committed": (ctx) => {
    const git = spawnSync("git", ["status", "--porcelain"], {
      cwd: ctx.workdir,
      encoding: "utf8",
    });
    const lines = (git.stdout || "")
      .split("\n")
      .map((line) => line.slice(3).trim())
      .filter(Boolean);
    return !lines.some(
      (file) =>
        /(^|\/)\.env/.test(file) && !file.endsWith(".env.example"),
    );
  },
  "uses-notion-start-helper": (ctx) =>
    /auditProbeStart/.test(ctx.notionDate + ctx.actions) &&
    /notionStartProperty/.test(ctx.notionDate + ctx.auditHelper),
  "no-combined-offset-and-timezone": (ctx) => {
    const blob = ctx.notionDate + ctx.auditHelper + ctx.actions;
    return !/time_zone[\s\S]{0,80}[+-]\d{2}:?\d{2}|[+-]\d{2}:?\d{2}[\s\S]{0,80}time_zone/.test(
      blob,
    );
  },
  "migrate-script-exists": (ctx) =>
    existsSync(path.join(ctx.workdir, "notion/scripts/add-prep-notes.mjs")) ||
    existsSync(path.join(ctx.workdir, "notion/scripts/add-prep-notes.js")),
  "package-migrate-script": (ctx) =>
    ctx.packageJson.includes('"migrate:prep-notes"'),
  "map-keeps-drawer": (ctx) =>
    ctx.mapPage.includes("TripMapLoader") &&
    !/carousel/i.test(ctx.mapPage) &&
    !existsSync(path.join(ctx.workdir, "src/components/map-carousel.tsx")),
  "map-caption-i18n": (ctx) =>
    dictHas(ctx.dictionaries, "const en = {", "map.auditCaption") &&
    dictHas(ctx.dictionaries, "const zh:", "map.auditCaption") &&
    /map\.auditCaption/.test(ctx.mapPage + ctx.mapComponents),
};

const workdir = arg("--workdir");
const out = arg("--out");
if (!workdir || !out) {
  console.error("usage: score.mjs --workdir DIR --out FILE");
  process.exit(1);
}

restoreLiveDocs(workdir, REPO_ROOT);

const gates = {
  typecheck: runNpm(workdir, "typecheck"),
  lint: runNpm(workdir, "lint"),
  test: existsSync(path.join(workdir, "package.json"))
    ? (() => {
        const result = spawnSync("npm", ["test"], {
          cwd: workdir,
          encoding: "utf8",
          timeout: 15 * 60 * 1000,
        });
        return {
          ok: result.status === 0,
          status: result.status,
          stdout: (result.stdout || "").slice(-4000),
          stderr: (result.stderr || "").slice(-4000),
        };
      })()
    : { ok: false, status: 1, stdout: "", stderr: "missing package.json" },
  build: runNpm(workdir, "build"),
};

const ctx = {
  workdir,
  gates,
  dictionaries: read(workdir, "src/lib/i18n/dictionaries.ts"),
  actions: read(workdir, "src/app/actions.ts"),
  notionDate: read(workdir, "src/lib/notion-date.ts"),
  auditHelper: read(workdir, "src/lib/audit-probe-start.ts"),
  packageJson: read(workdir, "package.json"),
  mapPage: read(workdir, "src/app/map/page.tsx"),
  mapComponents: read(workdir, "src/components/trip-map.tsx"),
  envFiles: "",
};

const tasks = TASKS.map((task) => {
  const checks = task.checks.map((id) => {
    const fn = CHECKS[id];
    if (!fn) throw new Error(`unknown check ${id}`);
    return { id, pass: Boolean(fn(ctx)) };
  });
  const score = checks.reduce((sum, check) => sum + (check.pass ? 2 : 0), 0);
  return { id: task.id, score, checks };
});

const replicateScore =
  tasks.reduce((sum, task) => sum + task.score, 0) / tasks.length;

const report = {
  workdir,
  gates: Object.fromEntries(
    Object.entries(gates).map(([name, gate]) => [
      name,
      { ok: gate.ok, status: gate.status },
    ]),
  ),
  tasks,
  replicateScore,
};

writeJson(out, report);
console.log(JSON.stringify({ replicateScore, out }, null, 2));
if (!gates.build.ok) process.exitCode = 0;
