# Notion schema project

This folder describes the Japan Trip Notion databases as code and applies them with API fallback scripts. The app runs `npm run setup:notion` from the repo root, which calls `npm run setup:api` here.

## Layout

- `src/main.ts` is the canonical schema (databases, properties, stable `resourceId`s).
- `src/lib/` is the vendored Notion-as-Code runtime — never edit it.
- `scripts/` holds one-shot live-workspace migrations used by the root `migrate:*` commands.

## Rules

- Every resource needs a stable, unique `resourceId`. Never change a `resourceId` after a successful apply. The set is pinned by `src/lib/notion-resource-ids.test.ts` at the repo root.
- Do not seed trip rows from this project.
- Never print or commit tokens. Do not open `.env*` except `.env.example`.
- Live column adds: follow `docs/setup.md` at the repo root. Migrate the live workspace before deploying code that writes a new column.

## Commands

- `npm install` — once, in this folder if you are working here directly.
- `npm run setup:api` — create databases through the public API. Needs `NOTION_TOKEN` (or `NOTION_API_TOKEN`) and `NOTION_PARENT_PAGE_ID`. Writes data-source IDs to `../.env.local`.
- Root `npm run migrate:*` — add later columns on the live workspace.

`ntn notion-as-code apply` is the upstream alpha CLI path. This repo's supported setup is the API fallback above.
