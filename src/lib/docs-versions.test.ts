import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

function read(rel: string) {
  return readFileSync(path.join(repoRoot, rel), "utf8");
}

describe("docs versions", () => {
  const pkg = JSON.parse(read("package.json")) as {
    dependencies: { next: string };
    devDependencies: { vitest: string };
    engines: { node: string };
  };
  const ci = read(".github/workflows/ci.yml");
  const nvmrc = read(".nvmrc").trim();
  const architecture = read("docs/architecture.md");
  const agents = read("AGENTS.md");

  it("keeps CI Node aligned with .nvmrc and engines", () => {
    expect(nvmrc).toBe("24");
    expect(pkg.engines.node).toBe(">=24");
    expect(ci).toMatch(/node-version:\s*24/);
  });

  it("does not restate stale Next, Vitest, or CI Node versions in architecture", () => {
    expect(architecture).not.toMatch(/Next\.js 16\.3/);
    expect(architecture).not.toMatch(/Vitest 3/);
    expect(architecture).not.toMatch(/Node 22/);
    expect(architecture).not.toMatch(/timeline-skeleton\.tsx/);
    expect(pkg.dependencies.next.startsWith("16.")).toBe(true);
    expect(pkg.devDependencies.vitest).toMatch(/5\./);
  });

  it("keeps the Next.js generated AGENTS.md block and CI gates", () => {
    expect(agents).toContain("BEGIN:nextjs-agent-rules");
    expect(agents).toContain("END:nextjs-agent-rules");
    expect(ci).toContain("npm run lint");
    expect(ci).toContain("npm run typecheck");
    expect(ci).toContain("npm test");
    expect(ci).toContain("npm run check:docs");
    expect(ci).toContain("npm run build");
  });
});
