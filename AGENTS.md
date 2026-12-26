<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Rules

| Rule | Enforced by |
| --- | --- |
| The production build must succeed (routes, imports, `next.config.ts`, Serwist bundle). | `.github/workflows/ci.yml` step `Build` (`npm run build`) |
| Lint, types and unit tests pass before merge. | `.github/workflows/ci.yml` steps `Lint`, `Typecheck`, `Test` |
| UI changes are proven by driving the real app, with evidence, not by saying it works. | `.cursor/skills/verify-japan-trip/SKILL.md` (`launch`, `doctor`, `drive <feature>`, `cleanup`) |
| Never commit `.env*` other than `.env.example`, or Notion/VAPID/cron secrets. | `.gitignore` (`.env*`, `!.env.example`) |
