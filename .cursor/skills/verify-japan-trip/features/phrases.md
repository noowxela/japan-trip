# Japanese phrase cards

常用日语 shows bundled Japanese phrases a traveller can show to staff, drivers or hotel front desk. The user filters by category and taps a card to show it large.

## Sub-features

- `phrases-list` shows the bundled phrase cards under 常用句.
- `phrases-filter` narrows the cards with the 分类 toolbar (全部, 过敏 / 饮食, 点餐, 问路, 交通, 紧急, 购物, 酒店, 我的).
- `phrases-open` opens a card full screen in Japanese.
- `phrases-custom` adds a custom phrase under 我的 (not driven yet).

## How to get to it (user POV)

- 更多 (bottom nav) → 常用日语.
- Open `/phrases` directly.

## Driving it with verify.mjs

Preconditions:

- Server healthy at `http://127.0.0.1:4311`; Notion is not required (offline fallback uses bundled phrases).

- **Open.** Run `node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive phrases`. The page shows heading `常用日语` and the `分类` toolbar.
- **Filter.** The drive clicks `紧急` in the `分类` toolbar. The card count drops (for example 61 → 8) and stays above 0.
- **Open card.** The drive clicks the first remaining card. A dialog containing that card's Japanese text appears.
- **Proof.** `aria.txt`, `page.png` and `meta.json` (with the before/after counts and card text) in `/tmp/verify-japan-trip-evidence/phrases/`.

## Gotchas

- `/phrases` renders inside a `dialog "更多"` container; scope checks to the page body, not `main` only.
- 酒店 address cards depend on cached stays; without Notion they say 「还没有住宿」.
