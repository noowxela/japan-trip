# Deferred work

Open follow-ups only. Completed SDD work lives in [archive](sdd/archive/README.md).

| From | Item | Notes |
| --- | --- | --- |
| [002](sdd/archive/002-tests-ci-lint.md) | E2E / Playwright in CI | Default CI is lint, typecheck, unit tests, docs check, and production build. Browser proof uses `.cursor/skills/verify-japan-trip/SKILL.md` |
| [002](sdd/archive/002-tests-ci-lint.md) | Notion integration tests | Need secrets + fixtures; keep out of default CI |
| [003](sdd/archive/003-unified-schedule-zh.md) | Plural / ICU i18n | Tiny `t()` only; revisit if more locales or complex plurals |
| [004](sdd/archive/004-offline-mode.md) | Broader offline writes | Outbox kinds are listed by `OUTBOX_KINDS`. Notes and agenda edits stay online-only |
| [005](sdd/archive/005-visual-tokens-dark-mode.md) | Clear map style → auto | No UI to reset an explicit map style to auto |
| [015](sdd/archive/015-offline-navigation.md) | Device verify offline soft nav on iOS PWA | Chromium-only so far |
| [015](sdd/archive/015-offline-navigation.md) | Nested `/budget/[id]` offline soft nav | Not browser-checked for nested routes |
| [015](sdd/archive/015-offline-navigation.md) | Offline Playwright check in CI | Needs a prod build + mock Notion |
| [016](sdd/archive/016-settle-up-split.md) | Mark transfers as settled | Non-goal; balances are always since trip start |
| [016](sdd/archive/016-settle-up-split.md) | Historical FX per Yen expense | Non-goal; today's rate is used for all Yen rows |
| [017](sdd/archive/017-weather-rain-hint.md) | Weather for `Other`-city days / day-trip towns | v1 uses Tokyo / Kyoto / Osaka city-centre coords |
| [019](sdd/archive/019-hours-countdown.md) | Render `CountdownWidget` on home | Widget exists and is unused; home strip uses `departureCountdown` instead |
| [009](sdd/archive/009-compact-all-pages.md) | Prep swipe-to-delete (with Undo) | Left over from the compact-pages pass |

## Device checks still open

Spot-check on a phone after the related change: dark mode FOUC, dense schedule/budget, morning countdown prefs, schedule sheet drag, Split with offline add, cached weather offline, subway offline + outbox replay.

## Backlog — not chosen

- Overview 当天倒数 — countdown to next stop with walk time
- 大字模式 — temporary large-text mode
- 交通卡和车票 — JR Pass / Suica / shinkansen QR offline wallet
- 收据拍照 — receipt photo on expense, stored to Notion
- 旅行日记 — daily journal with photos (scope freeze until an approved SDD)

Global search is [SDD 018](sdd/018-global-search.md) (draft). Weather and settle-up shipped in SDD 017 and 016.
