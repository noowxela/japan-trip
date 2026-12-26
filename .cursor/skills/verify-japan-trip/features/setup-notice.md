# Notion setup notice and trip-data pages

总览, 行程, 地图 and 花费 read trip data from Notion. When `NOTION_TOKEN` or the data source ids are missing, they show 「尚未配置 Notion」 with setup instructions instead of an error.

## Sub-features

- `setup-notice-overview` shows the notice on `/` when Notion is not configured.
- `overview-days` shows day cards when Notion is configured (needs `NOTION_*` env).
- `schedule-day` shows a day's agenda (needs `NOTION_*` env).
- `budget-spend` lists and edits expenses (needs `NOTION_*` env and editor access).

## How to get to it (user POV)

- Open the app root `/`, or tap 总览.

## Driving it with verify.mjs

Preconditions:

- Server healthy.

- **Notice.** Run `node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive setup-notice`. Without Notion env, `main` contains 「尚未配置 Notion」 and the bottom nav is present. `meta.json` records `notionConfigured`.
- **Trip data.** With `NOTION_*` env exported before `launch`, the same page should show day cards instead. That path has not been driven yet; extend this drive before claiming it.

## Gotchas

- A passing setup-notice drive proves the unconfigured state only. Do not report overview, schedule, map or budget journeys as verified from it.
