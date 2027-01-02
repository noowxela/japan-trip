import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { BLOCKS, STUBS } from "./config.mjs";

export const REPO_ROOT = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "../..",
);

const SKIP_COPY = new Set([
  ".git",
  "node_modules",
  ".next",
  "coverage",
  "out",
  "build",
]);

export function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function opaqueId(parts) {
  return sha256(parts.join("|")).slice(0, 16);
}

export function blockById(id) {
  const block = BLOCKS.find((entry) => entry.id === id);
  if (!block) throw new Error(`unknown block ${id}`);
  return block;
}

export function listMarkdown(root) {
  const acc = [];
  function walk(dir) {
    for (const entry of readdirSync(dir)) {
      if (SKIP_COPY.has(entry)) continue;
      const full = path.join(dir, entry);
      const stat = statSync(full);
      if (stat.isDirectory()) walk(full);
      else if (entry.endsWith(".md") || entry.endsWith(".mdc")) acc.push(full);
    }
  }
  walk(root);
  return acc;
}

export function inventory(root = REPO_ROOT) {
  const files = listMarkdown(root).map((full) => {
    const rel = path.relative(root, full);
    return { path: rel, bytes: statSync(full).size };
  });
  const archive = files.filter((file) =>
    file.path.startsWith("docs/sdd/archive/"),
  );
  const primary = [];
  const adjacent = [];
  for (const block of BLOCKS) {
    const rows = block.files.map((rel) => {
      const found = files.find((file) => file.path === rel);
      return { path: rel, bytes: found ? found.bytes : 0, missing: !found };
    });
    const packed = {
      id: block.id,
      title: block.title,
      inPrimaryInventory: block.inPrimaryInventory,
      files: rows,
      bytes: rows.reduce((sum, row) => sum + row.bytes, 0),
    };
    if (block.inPrimaryInventory) primary.push(packed);
    else adjacent.push(packed);
  }
  return {
    rulesDirExists: existsSync(path.join(root, ".cursor/rules")),
    primary,
    adjacent,
    archive: {
      files: archive.length,
      bytes: archive.reduce((sum, file) => sum + file.bytes, 0),
    },
    primaryBytes: primary.reduce((sum, block) => sum + block.bytes, 0),
  };
}

const HIDDEN_HARNESS_PATHS = [
  "scripts/ablation",
  "src/lib/ablation-harness.test.ts",
  "docs/audit",
];

export function hideHarness(workdir) {
  for (const rel of HIDDEN_HARNESS_PATHS) {
    rmSync(path.join(workdir, rel), { recursive: true, force: true });
  }
  const file = path.join(workdir, "package.json");
  const pkg = readJson(file);
  for (const name of Object.keys(pkg.scripts || {})) {
    if (name.startsWith("ablation:")) delete pkg.scripts[name];
  }
  writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
}

export function restoreHarness(workdir, baselineRoot = REPO_ROOT) {
  for (const rel of HIDDEN_HARNESS_PATHS) {
    const src = path.join(baselineRoot, rel);
    const dest = path.join(workdir, rel);
    rmSync(dest, { recursive: true, force: true });
    if (existsSync(src)) {
      mkdirSync(path.dirname(dest), { recursive: true });
      cpSync(src, dest, { recursive: true });
    }
  }
  const file = path.join(workdir, "package.json");
  if (!existsSync(file)) return;
  let pkg;
  try {
    pkg = readJson(file);
  } catch {
    // Leave invalid agent output unchanged so the checks report the failure.
    return;
  }
  if (!pkg || typeof pkg !== "object") return;
  const baseline = readJson(path.join(baselineRoot, "package.json"));
  pkg.scripts = pkg.scripts || {};
  for (const [name, command] of Object.entries(baseline.scripts || {})) {
    if (name.startsWith("ablation:")) pkg.scripts[name] = command;
  }
  writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
}

export function copyRepo(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from)) {
    if (SKIP_COPY.has(entry)) continue;
    cpSync(path.join(from, entry), path.join(to, entry), { recursive: true });
  }
}

function writeStubOrDelete(root, rel) {
  const full = path.join(root, rel);
  if (STUBS[rel] != null) {
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, STUBS[rel]);
    return;
  }
  if (existsSync(full)) rmSync(full);
}

export function applyCondition(root, condition, blockId = null) {
  if (condition === "A") return { removed: [], stubbed: [] };
  const targets =
    condition === "C"
      ? BLOCKS.flatMap((block) => block.files)
      : blockById(blockId).files;
  const removed = [];
  const stubbed = [];
  for (const rel of targets) {
    writeStubOrDelete(root, rel);
    if (STUBS[rel] != null) stubbed.push(rel);
    else removed.push(rel);
  }
  return { removed, stubbed };
}

export function restoreLiveDocs(workRoot, baselineRoot = REPO_ROOT) {
  for (const block of BLOCKS) {
    for (const rel of block.files) {
      const src = path.join(baselineRoot, rel);
      const dest = path.join(workRoot, rel);
      if (!existsSync(src)) {
        if (existsSync(dest)) rmSync(dest);
        continue;
      }
      mkdirSync(path.dirname(dest), { recursive: true });
      writeFileSync(dest, readFileSync(src));
    }
  }
}

export function median(values) {
  if (!values.length) throw new Error("median of empty list");
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export function verdictForDelta(delta) {
  return delta >= 2.0 ? "KEEP" : "PRUNE";
}

export function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

export function writeJson(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}
