import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

describe("legacy route redirects", () => {
  const config = readFileSync(path.join(repoRoot, "next.config.ts"), "utf8");
  const spendPage = readFileSync(
    path.join(repoRoot, "src/app/spend/page.tsx"),
    "utf8",
  );

  it("keeps schedule, spend, and budget aliases in next.config.ts", () => {
    expect(config).toContain('source: "/budget/new"');
    expect(config).toContain('destination: "/budget"');
    expect(config).toContain('source: "/spend"');
    expect(config).toContain('source: "/today"');
    expect(config).toContain('destination: "/schedule?day=today&mode=now"');
    expect(config).toContain('source: "/days/:id"');
    expect(config).toContain('destination: "/schedule?day=:id"');
  });

  it("keeps the /spend page redirect as a fallback", () => {
    expect(spendPage).toContain('redirect("/budget")');
  });
});
