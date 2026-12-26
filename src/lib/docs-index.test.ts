import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
const sddDir = path.join(repoRoot, "docs/sdd");
const archiveDir = path.join(sddDir, "archive");
const indexPath = path.join(sddDir, "INDEX.md");

function sddFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => /^\d{3}-.+\.md$/.test(name))
    .map((name) => path.join(dir, name));
}

function statusOf(file: string): string {
  const text = readFileSync(file, "utf8");
  const match = text.match(/^- \*\*Status:\*\*\s*`([^`]+)`/m);
  if (!match) throw new Error(`${path.relative(repoRoot, file)} has no Status line`);
  return match[1];
}

function indexRows(text: string): Array<{
  id: string;
  href: string;
  status: string;
}> {
  const rows: Array<{ id: string; href: string; status: string }> = [];
  for (const line of text.split("\n")) {
    const match = line.match(
      /^\| \[(\d{3})\]\(([^)]+)\) \| [^|]+ \| ([^|]+) \|/,
    );
    if (!match) continue;
    rows.push({
      id: match[1],
      href: match[2].trim(),
      status: match[3].trim(),
    });
  }
  return rows;
}

describe("SDD index", () => {
  const index = readFileSync(indexPath, "utf8");
  const rows = indexRows(index);
  const active = sddFiles(sddDir);
  const archived = sddFiles(archiveDir);

  it("lists architecture as 000", () => {
    const row = rows.find((entry) => entry.id === "000");
    expect(row?.href).toBe("../architecture.md");
    expect(row?.status).toBe("current");
    expect(readFileSync(path.join(repoRoot, "docs/architecture.md"), "utf8")).toMatch(
      /\*\*Status:\*\*\s*current/,
    );
  });

  it("matches every SDD Status line and keeps implemented specs in archive", () => {
    const byId = new Map(rows.map((row) => [row.id, row]));

    for (const file of [...active, ...archived]) {
      const name = path.basename(file);
      const id = name.slice(0, 3);
      const row = byId.get(id);
      expect(row, `INDEX missing ${name}`).toBeTruthy();
      expect(row?.status).toBe(statusOf(file));

      const hrefTarget = path.resolve(sddDir, row!.href);
      expect(hrefTarget).toBe(file);

      if (statusOf(file) === "implemented") {
        expect(file.startsWith(archiveDir + path.sep)).toBe(true);
      }
      if (statusOf(file) === "draft") {
        expect(path.dirname(file)).toBe(sddDir);
      }
    }
  });

  it("does not list SDD files that are missing on disk", () => {
    for (const row of rows) {
      if (row.id === "000") continue;
      const target = path.resolve(sddDir, row.href);
      expect(readdirSync(path.dirname(target))).toContain(path.basename(target));
    }
  });
});
