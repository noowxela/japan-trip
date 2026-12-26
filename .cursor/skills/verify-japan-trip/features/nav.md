# Bottom navigation

The bottom nav `主导航` moves between 总览, 行程, 地图, 花费 and 更多.

## Sub-features

- `nav-overview` opens `/`.
- `nav-schedule` opens `/schedule`.
- `nav-map` opens `/map`.
- `nav-budget` opens `/budget`.
- `nav-more` opens `/settings`.

## How to get to it (user POV)

- The bottom bar on most pages.

## Driving it with verify.mjs

Preconditions:

- Server healthy.

- **Tabs.** Run `node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive nav`. It starts on `/settings` and clicks 总览, 地图, 花费, 更多; each click must land on `/`, `/map`, `/budget`, `/settings`.
- **Schedule.** It then opens `/schedule` and records whether the bottom nav is present.
- **Proof.** `meta.json` lists each tab and the resulting path.

## Gotchas

- Without Notion, `/schedule` shows 「尚未配置 Notion」 with only a 「返回总览」 link and no bottom nav. Clicking 行程 from another tab therefore leaves the nav; that is why the drive does not step through 行程. With Notion configured, re-check 行程.
