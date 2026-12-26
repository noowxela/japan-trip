import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

const ACTIONS_ALLOWLIST = new Set([
  "setLocale",
  "setTheme",
  "unlockEditor",
  "lockEditor",
]);

function exportedAsyncFunctions(source: string): Array<{
  name: string;
  body: string;
}> {
  const matches = [...source.matchAll(/export async function (\w+)\s*\(/g)];
  return matches.map((match, index) => {
    const start = match.index ?? 0;
    const end =
      index + 1 < matches.length
        ? (matches[index + 1].index ?? source.length)
        : source.length;
    return { name: match[1], body: source.slice(start, end) };
  });
}

describe("server action editor guard", () => {
  it("requires requireEditor on every trip mutation in actions.ts", () => {
    const source = readFileSync(path.join(repoRoot, "src/app/actions.ts"), "utf8");
    const exported = exportedAsyncFunctions(source);
    expect(exported.length).toBeGreaterThan(10);

    const missing: string[] = [];
    for (const fn of exported) {
      if (ACTIONS_ALLOWLIST.has(fn.name)) {
        expect(fn.body).not.toMatch(/requireEditor\(/);
        continue;
      }
      if (!fn.body.includes("requireEditor(")) missing.push(fn.name);
    }
    expect(missing).toEqual([]);
  });

  it("keeps the visitor-cookie clearer outside the editor gate", () => {
    const source = readFileSync(
      path.join(repoRoot, "src/app/settings/cookies/actions.ts"),
      "utf8",
    );
    expect(source).toContain("export async function clearVisitorCookie");
    expect(source).not.toContain("requireEditor");
  });
});
