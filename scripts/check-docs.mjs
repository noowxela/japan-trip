#!/usr/bin/env node
/**
 * Agent-facing markdown consistency check.
 *
 * Fails when:
 * - a relative Markdown link does not resolve
 * - a backticked repo path in active docs does not exist
 * - an agent-facing Markdown file uses CRLF
 *
 * Historical mentions belong in docs/sdd/archive/ (path existence is skipped
 * there; links still have to resolve). Draft SDDs may name files they plan
 * to add.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SKIP_DIRS = new Set([
  "node_modules",
  ".next",
  ".git",
  "coverage",
  "out",
  "build",
]);

const ALLOWED_MISSING_PATHS = new Set([
  // Workspace idea outside this repo.
  "spec001.md",
  // Draft SDD 018 planned files.
  "src/lib/search.ts",
  "src/components/search-provider.tsx",
]);

const BACKTICK_PATH =
  /`((?:src|docs|notion|scripts|\.github|\.cursor)\/[^`\s]+)`/g;
const MD_LINK = /!?\[([^\]]*)\]\(([^)]+)\)/g;

function walkMarkdown(dir, acc = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) walkMarkdown(full, acc);
    else if (entry.endsWith(".md")) acc.push(full);
  }
  return acc;
}

function isArchive(rel) {
  return rel.startsWith(`docs${path.sep}sdd${path.sep}archive${path.sep}`);
}

function isDraftSdd(rel, text) {
  return (
    rel.startsWith(`docs${path.sep}sdd${path.sep}`) &&
    !isArchive(rel) &&
    /\*\*Status:\*\*\s*`draft`/.test(text)
  );
}

function stripHashQuery(href) {
  return href.split("#")[0].split("?")[0];
}

function resolveLink(fromFile, href) {
  const cleaned = stripHashQuery(href.trim());
  if (!cleaned) return { skip: true };
  if (/^[a-z][a-z0-9+.-]*:/i.test(cleaned)) return { skip: true };
  if (cleaned.startsWith("/")) return { skip: true };
  const resolved = path.resolve(path.dirname(fromFile), cleaned);
  return { skip: false, resolved, cleaned };
}

function pathExists(candidate) {
  if (existsSync(candidate)) return true;
  // Allow directory prefixes written with a trailing slash.
  if (candidate.endsWith(path.sep) && existsSync(candidate.slice(0, -1))) {
    return true;
  }
  return false;
}

export function checkDocs(root = ROOT) {
  const errors = [];
  const files = walkMarkdown(root);

  for (const file of files) {
    const rel = path.relative(root, file);
    const raw = readFileSync(file);
    if (raw.includes(Buffer.from("\r\n"))) {
      errors.push(`${rel}: CRLF line endings (use LF)`);
    }
    const text = raw.toString("utf8");
    const archive = isArchive(rel);
    const draft = isDraftSdd(rel, text);

    for (const match of text.matchAll(MD_LINK)) {
      const href = match[2].trim();
      const resolved = resolveLink(file, href);
      if (resolved.skip) continue;
      if (!pathExists(resolved.resolved)) {
        errors.push(`${rel}: broken link (${href})`);
      }
    }

    if (archive) continue;

    for (const match of text.matchAll(BACKTICK_PATH)) {
      const mentioned = match[1].replace(/[.,;:]+$/, "");
      if (ALLOWED_MISSING_PATHS.has(mentioned)) continue;
      if (mentioned.includes("*")) continue;
      const candidates = [path.join(root, mentioned)];
      if (rel.startsWith(`notion${path.sep}`)) {
        candidates.push(path.join(root, "notion", mentioned));
      }
      const skillMatch = rel.match(
        new RegExp(`^\\.cursor\\${path.sep}skills\\${path.sep}([^\\${path.sep}]+)\\${path.sep}`),
      );
      if (skillMatch) {
        candidates.push(
          path.join(root, ".cursor", "skills", skillMatch[1], mentioned),
        );
      }
      if (candidates.some((candidate) => pathExists(candidate))) continue;
      if (draft) continue;
      errors.push(`${rel}: missing path \`${mentioned}\``);
    }
  }

  return { ok: errors.length === 0, errors, files: files.length };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const result = checkDocs();
  if (!result.ok) {
    for (const error of result.errors) console.error(error);
    console.error(`check-docs: ${result.errors.length} problem(s)`);
    process.exit(1);
  }
  console.log(`check-docs: ${result.files} markdown files ok`);
}
