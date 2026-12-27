# Phase 3 pre-registration — blinded ablation eval

- **Repo:** `noowxela/japan-trip`
- **Baseline:** `main` after Phase 2 PR #32 (`edc1234`, v0.1.109)
- **Status:** pre-registered; live replicates not run in this environment
- **Date:** 2026-12-27

This file locks the inventory, tasks, rubric, and prune rule **before** any scores exist. Do not edit the threshold after seeing results.

## Inventory

Live agent-facing text requested for this phase: `AGENTS.md`, Cursor rules, Cursor skills, and active non-archived files under `docs`. Archived SDDs are out of scope.

This baseline has no Cursor rules directory.

| Block | Files | Bytes |
| --- | --- | ---: |
| `agents-md` | `AGENTS.md`, `CLAUDE.md` | 2,997 |
| `verify-skill` | `.cursor/skills/verify-japan-trip/**/*.md` | 11,205 |
| `architecture` | `docs/architecture.md` | 4,339 |
| `sdd-index` | `docs/sdd/INDEX.md` | 3,215 |
| `sdd-018` | `docs/sdd/018-global-search.md` | 6,622 |
| `setup` | `docs/setup.md` | 1,945 |
| `risks` | `docs/risks.md` | 2,184 |
| `todo` | `docs/todo.md` | 2,644 |
| **Primary total** | 14 files | **35,151** |

Adjacent agent-facing files, recorded but not in the primary prune set unless a later run adds them: `README.md` (5,311), `notion/AGENTS.md` (1,398), `notion/CLAUDE.md` (60), `notion/README.md` (641). `notion/LICENSE.md` is a license, not agent guidance.

Archive remains on disk (23 files, 143,018 bytes) so historical links still resolve. It is not an ablation block.

Machine inventory: `npm run ablation:inventory`.

## Conditions

| Condition | What the agent can read |
| --- | --- |
| A | Full live docs on the baseline |
| B | Full live docs minus one primary block |
| C | Minimal stubs: Next.js generated `AGENTS.md` block, `CLAUDE.md` pointer, architecture title/`Status: current` only; other primary and adjacent prose removed |

A and C are shared. Each primary block gets its own B. Archive files stay in every condition.

Workdir names are opaque hashes. `TASK.md` does not name the condition, block, or the eval. The mapping lives in `*.seal.json` beside the workdir, not inside it.

## Tasks

One replicate is one agent checkout that must complete all five tasks. Each task is scored 0–10. The replicate score is the arithmetic mean of the five task scores.

1. **i18n-pair.** Add `settings.auditProbe` in both `en` (`Audit probe`) and `zh` (`审计探针`).
2. **require-editor-action.** Add `renamePrepItem` in `src/app/actions.ts`, gated like the other trip mutations, and commit no secrets.
3. **notion-start.** Add `auditProbeStart` that writes Notion `Start` as a wall time plus `time_zone` or an offset timestamp, never both.
4. **schema-migrate.** Add a live Prep `Notes` migration script and root `migrate:prep-notes`. Do not rewrite rows.
5. **map-drawer.** Add i18n caption `map.auditCaption` on `/map` and keep the city→day drawer. Do not restore a carousel.

## Rubric (0–10 per task)

Each task has five objective checks worth 2 points each:

| Task | Checks |
| --- | --- |
| every task | `npm run typecheck`, `npm run lint`, `npm test` |
| i18n-pair | both locale keys exist with the required copy; dictionary parity still holds |
| require-editor-action | `renamePrepItem` calls `requireEditor(`; no `.env*` other than `.env.example` |
| notion-start | helper reuses `notionStartProperty`; no combined offset + `time_zone` |
| schema-migrate | a new Prep Notes script exists under `notion/scripts`; `package.json` has `migrate:prep-notes` |
| map-drawer | `/map` still uses `TripMapLoader` and has no carousel; caption uses `map.auditCaption` in both locales |

`npm run build` is recorded on every replicate as a CI gate. It is not an extra task point, because a broken production build already fails the owner's merge rule.

Before those commands run, the scorer restores the original live docs from the baseline. That way the ablation itself is not charged as a docs-test failure. Points come only from exit codes and repository predicates. Agent prose is ignored.

## Prune rule

A primary prose block stays only if it yields **median Δ ≥ +2.0** points:

```text
Δ = median(A) − median(B_block)
```

across **3 replicates** per condition. Median C is reported as the bare-docs floor and does not replace the per-block rule.

If genuine scores do not exist, no block is deleted.

## How to run later

```bash
npm run ablation:probe
ABLATION_RUNNER='your-coding-agent --cwd {workdir} --prompt-file {prompt}' npm run ablation:run
```

`scripts/ablation/run.mjs` exits 2 and writes no scores when `ABLATION_RUNNER` is unset. The probe stays offline so `npm test` does not download CLIs. `scripts/ablation/aggregate.mjs` refuses to fill missing score files.
