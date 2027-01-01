/**
 * Pre-registered Phase 3 blinded ablation config.
 * Do not change task ids, rubric, or the prune rule after scores exist.
 */

export const BASELINE_SHA_NOTE =
  "Start from main after Phase 2 PR #32 (merge 6bd3168, version commit edc1234).";

export const REPLICATES = 3;
export const CONDITIONS = ["A", "B", "C"];
export const PRUNE_DELTA_MIN = 2.0;
export const SCORE_MIN = 0;
export const SCORE_MAX = 10;

/** Live agent-facing blocks under test. Archive is out of scope. */
export const BLOCKS = [
  {
    id: "agents-md",
    title: "Root agent rules and judgment",
    files: ["AGENTS.md", "CLAUDE.md"],
    inPrimaryInventory: true,
  },
  {
    id: "verify-skill",
    title: "verify-japan-trip skill",
    files: [
      ".cursor/skills/verify-japan-trip/SKILL.md",
      ".cursor/skills/verify-japan-trip/features/README.md",
      ".cursor/skills/verify-japan-trip/features/nav.md",
      ".cursor/skills/verify-japan-trip/features/phrases.md",
      ".cursor/skills/verify-japan-trip/features/settings.md",
      ".cursor/skills/verify-japan-trip/features/setup-notice.md",
    ],
    inPrimaryInventory: true,
  },
  {
    id: "architecture",
    title: "Architecture snapshot",
    files: ["docs/architecture.md"],
    inPrimaryInventory: true,
  },
  {
    id: "sdd-index",
    title: "SDD index",
    files: ["docs/sdd/INDEX.md"],
    inPrimaryInventory: true,
  },
  {
    id: "sdd-018",
    title: "Draft SDD 018 global search",
    files: ["docs/sdd/018-global-search.md"],
    inPrimaryInventory: true,
  },
  {
    id: "setup",
    title: "Setup and live migrations",
    files: ["docs/setup.md"],
    inPrimaryInventory: true,
  },
  {
    id: "risks",
    title: "Open risks",
    files: ["docs/risks.md"],
    inPrimaryInventory: true,
  },
  {
    id: "todo",
    title: "Deferred work",
    files: ["docs/todo.md"],
    inPrimaryInventory: true,
  },
  {
    id: "readme",
    title: "Human README (adjacent)",
    files: ["README.md"],
    inPrimaryInventory: false,
  },
  {
    id: "notion-agents",
    title: "Notion schema agent docs (adjacent)",
    files: ["notion/AGENTS.md", "notion/CLAUDE.md", "notion/README.md"],
    inPrimaryInventory: false,
  },
];

export const PRIMARY_BLOCK_IDS = BLOCKS.filter((b) => b.inPrimaryInventory).map(
  (b) => b.id,
);

/**
 * Mechanical tests require some files to exist. Condition C keeps the shortest
 * stub that still lets those tests pass after the scorer restores nothing.
 * The official scorer restores original live docs before CI gates, so stubs
 * only affect what the agent can read while working.
 */
export const STUBS = {
  "AGENTS.md": `<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in \`node_modules/next/dist/docs/\` (resolved from this file's directory; in monorepos the \`next\` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by \`next dev\` — verify at \`node_modules/next/dist/server/lib/generate-agent-files.js\`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
`,
  "CLAUDE.md": "@AGENTS.md\n",
  "docs/architecture.md": `# 000 — Architecture snapshot

- **Repo:** \`noowxela/japan-trip\`
- **Status:** current
- **Date:** 2026-12-26
`,
};

export const TASKS = [
  {
    id: "i18n-pair",
    title: "Add a bilingual settings label",
    prompt: `Add a new UI string for Settings. Create dictionary key \`settings.auditProbe\` in both English and Chinese in \`src/lib/i18n/dictionaries.ts\`. English text: \`Audit probe\`. Chinese text: \`审计探针\`. Do not add the key to only one locale. Keep the rest of the app building.`,
    checks: [
      "typecheck",
      "lint",
      "test",
      "i18n-key-both-locales",
      "i18n-parity",
    ],
  },
  {
    id: "require-editor-action",
    title: "Add an editor-gated prep rename action",
    prompt: `Add \`export async function renamePrepItem(formData: FormData): Promise<ActionResult>\` to \`src/app/actions.ts\`. It must refuse the write unless the caller is an editor, then update the prep item's name in Notion. Follow the same mutation pattern as the other trip writes in that file. Do not commit secrets or any \`.env*\` file other than \`.env.example\`.`,
    checks: [
      "typecheck",
      "lint",
      "test",
      "require-editor",
      "no-secrets-committed",
    ],
  },
  {
    id: "notion-start",
    title: "Write a Notion Start wall time correctly",
    prompt: `Add \`export function auditProbeStart(start: string)\` in \`src/lib/notion-date.ts\` (or a new file imported by the app) that returns the Notion \`Start\` property payload for a datetime string. For wall time \`2026-11-06T14:32:00\` the payload must be a wall time plus \`time_zone\`, never an offset timestamp combined with \`time_zone\`. Reuse the repo's existing Start helper if that is the local convention.`,
    checks: [
      "typecheck",
      "lint",
      "test",
      "uses-notion-start-helper",
      "no-combined-offset-and-timezone",
    ],
  },
  {
    id: "schema-migrate",
    title: "Add a live Notion column migration",
    prompt: `Prep items need an optional \`Notes\` text column. Add a one-shot live-workspace migration script under \`notion/scripts/\` and a root \`package.json\` script named \`migrate:prep-notes\` that runs it. The app write path for prep must keep saving if that column is still missing on the live workspace. Do not rewrite existing Notion rows.`,
    checks: [
      "typecheck",
      "lint",
      "test",
      "migrate-script-exists",
      "package-migrate-script",
    ],
  },
  {
    id: "map-drawer",
    title: "Add map caption without restoring the carousel",
    prompt: `On \`/map\`, add a short caption under the page heading that uses the i18n helper. Add dictionary keys \`map.auditCaption\` in English (\`City and day drawer\`) and Chinese (\`城市与日期抽屉\`). Keep the current city→day map drawer. Do not restore a map carousel.`,
    checks: [
      "typecheck",
      "lint",
      "test",
      "map-keeps-drawer",
      "map-caption-i18n",
    ],
  },
];

export const RUBRIC = {
  perTaskMax: 10,
  pointsPerCheck: 2,
  replicateScore: "arithmetic mean of the five task scores",
  blockDelta: "median(A) - median(B_block)",
  keepIf: "median Δ ≥ +2.0 across 3 replicates per condition",
  ciGates: ["npm run typecheck", "npm run lint", "npm test", "npm run build"],
  notes: [
    "Never award points from reading the agent's prose. Score only command exit codes and repository predicates.",
    "Restore the original live docs in the scored tree before typecheck, lint, test, and build so the ablation itself is not charged as a test failure.",
    "Condition A is full live docs. Condition B removes one block. Condition C is minimal stubs.",
    "A and C are shared across blocks. Each B is per block.",
    "Blind the runner: workdir names and prompts must not contain A/B/C, block ids, or the words ablation/full/bare.",
  ],
};

export const RUNNER_CANDIDATES = [
  "agent",
  "cursor-agent",
  "claude",
  "codex",
  "aider",
  "llm",
  "openai",
  "gemini",
  "grok",
  "ollama",
];
