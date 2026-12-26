---
name: verify-japan-trip
description: "Launch the japan-trip Next.js itinerary app on an isolated port and drive it in a phone-sized browser to prove a feature works. Use after changing japan-trip pages, navigation, phrases, settings, or before opening a PR."
---

# Verify japan-trip

japan-trip (日本行程) is a mobile-first Next.js app. Notion is the source of truth for trip data. A user moves between 总览 `/`, 行程 `/schedule`, 地图 `/map`, 花费 `/budget` and 更多 `/settings` with the bottom nav `主导航`; 更多 links to 准备, 衣物, 常用日语 `/phrases`, 手信, 列表, 地点, 住宿, 交通. Without `NOTION_TOKEN` and the `NOTION_*_DS` ids, `/`, `/schedule`, `/map`, `/budget` and the list pages show the setup notice 「尚未配置 Notion」. `/phrases` (bundled phrases) and `/settings` (language, appearance) work without Notion.

Never drive a dev server you did not start (the README default is port 3000). This skill builds and runs `next start` on `127.0.0.1:4311` (`VERIFY_PORT` moves it). One verification server at a time. If the port is taken by something this run did not start, stop and pick another port; do not kill that process.

Run from the repo root:

```bash
node .cursor/skills/verify-japan-trip/scripts/verify.mjs launch
node .cursor/skills/verify-japan-trip/scripts/verify.mjs doctor
node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive phrases
node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive settings
node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive nav
node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive setup-notice
node .cursor/skills/verify-japan-trip/scripts/verify.mjs cleanup
```

The harness is Playwright with headless Chrome (`channel: 'chrome'`, falling back to Playwright's Chromium). If Playwright is not installed, run `npm i --no-save playwright` or set `PLAYWRIGHT=/abs/path/to/playwright/index.mjs`. Each drive uses a fresh browser context (390×844, `zh-CN`, service workers blocked), so language/theme choices do not leak between drives.

## Launch

`launch` runs `npm ci` if `node_modules/next` is missing, then `npm run build`, then `next start -p 4311 -H 127.0.0.1` detached. Ready means `GET /settings` returns 200 (that page renders without Notion). It records the pid and port in `/tmp/verify-japan-trip-run/run.json`; build and server output go to `/tmp/verify-japan-trip-run/server.log`. It refuses to start if a recorded pid is still alive or the port is already open. To verify against real trip data, export the `NOTION_*` variables from `.env.local` in the shell before `launch` (never commit them); the build and server inherit the environment.

## Doctor

`doctor` is read-only. It passes only when `run.json` exists, its pid is alive, its port equals `VERIFY_PORT`, and `GET /settings` is 200. It also reports whether `/` shows the 「尚未配置 Notion」 notice, so you know whether trip-data journeys can run. Run it first whenever a page looks blank.

## Drive

`drive <feature>` opens the verification server only. Features: `phrases`, `settings`, `nav`, `setup-notice`. Read `features/README.md` and the feature file before driving; drive the feature's own path.

## Evidence

Each successful drive writes to `/tmp/verify-japan-trip-evidence/<feature>/` (override with `VERIFY_EVIDENCE`):

- `page.png`: screenshot after the action
- `aria.txt`: accessibility snapshot of the page after the action
- `meta.json`: feature id, final URL, the action taken and observed counts, page errors, timestamp

Proof is the action plus the resulting state, through the real UI (clicks on visible buttons and links), not internal setters. With service workers blocked, the page logs `Cannot read properties of undefined (reading 'waiting')`; that comes from the blocked service worker and is not an app failure. Offline/PWA behaviour is not covered by this skill.

## Cleanup

`cleanup` sends `SIGTERM` (then `SIGKILL` if needed) to the process group recorded in `run.json`, deletes `/tmp/verify-japan-trip-run/`, and leaves `/tmp/verify-japan-trip-evidence/` untouched. Afterwards check that the evidence files still exist and the port is free.

## Helpers

`scripts/verify.mjs` is the only helper. It is executable; invoke it with `node` as shown above.

## Known limits

- Without Notion credentials, trip-data journeys (overview day cards, schedule, map pins, budget/spend editing, Notion writes) cannot be driven. They stay unverified until a run with `NOTION_*` env covers them.
- Editing needs the editor PIN only when the Editors database is configured.
