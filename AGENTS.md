<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Rules

| Rule | Enforced by |
| --- | --- |
| The production build must succeed (routes, imports, `next.config.ts`, Serwist bundle). | `.github/workflows/ci.yml` step `Build` (`npm run build`) |
| Lint, types, unit tests, and docs checks pass before merge. | `.github/workflows/ci.yml` (`npm run lint`, `typecheck`, `test`, `check:docs`) |
| UI changes are proven by driving the real app, with evidence, not by saying it works. | `.cursor/skills/verify-japan-trip/SKILL.md` (`launch`, `doctor`, `drive <feature>`, `cleanup`) |
| Never commit `.env*` other than `.env.example`, or Notion/VAPID/cron secrets. | `.gitignore` (`.env*`, `!.env.example`) |
| Trip mutations in `src/app/actions.ts` call `requireEditor()`, except locale/theme/unlock/lock. | `src/app/actions-guard.test.ts` |
| zh and en dictionaries share the same keys. | `Record<DictKey, string>` plus `src/lib/i18n/dictionaries.test.ts` |
| Notion `Start` is an offset timestamp or a wall time plus `time_zone`, never both. | `src/lib/notion-date.ts` and `src/lib/notion-date.test.ts` |
| Legacy routes `/today`, `/days/:id`, `/spend`, `/budget/new` keep redirecting. | `next.config.ts` and `src/lib/next-redirects.test.ts` |
| `resourceId` values in `notion/src/main.ts` stay stable after apply. | `src/lib/notion-resource-ids.test.ts` |
| Active Markdown links and repo paths resolve; agent docs use LF. | `scripts/check-docs.mjs` |

## Judgment

These are owner decisions and operational constraints. Checks do not replace them.

- Scope freeze: Firebase, a journal tab, and boarding-pass booking UI need a numbered SDD, questions, and approval. See `docs/architecture.md`.
- `/map` stays on the SDD 008 drawer. The SDD 009 map carousel was reverted; do not restore it from `docs/sdd/archive/009-compact-all-pages.md`.
- Run the matching Notion schema migration against the live workspace before deploying code that writes a new column. Order and commands: `docs/setup.md`.
- Never print, edit, or commit secrets. Do not open `.env*` except `.env.example`.
- Current design lives in `docs/architecture.md`, `docs/sdd/INDEX.md`, and draft `docs/sdd/018-global-search.md`. Implemented specs are historical under `docs/sdd/archive/`.
- Change specs stay `draft` until approved. Do not implement a draft SDD in the same turn that writes it.
