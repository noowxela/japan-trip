# SDD index — Japan Trip

Living specs for this repo. Change specs stay `draft` until approved. Current architecture is [000](../architecture.md). Implemented specs are historical records in [archive/](archive/README.md).

| ID | Title | Status | Notes |
| --- | --- | --- | --- |
| [000](../architecture.md) | Architecture snapshot | current | How the app is built today |
| [001](archive/001-schedule-visual-polish.md) | Schedule visual polish | implemented | Archived |
| [002](archive/002-tests-ci-lint.md) | Tests + CI + clean lint | implemented | Archived. CI now also runs docs check and production build |
| [003](archive/003-unified-schedule-zh.md) | Unified Schedule + Chinese UI | implemented | `/today` and `/days/:id` redirect to `/schedule` |
| [004](archive/004-offline-mode.md) | Offline mode (SW + snapshot + outbox) | implemented | Outbox kinds are `OUTBOX_KINDS` in `src/lib/outbox-core.ts` |
| [005](archive/005-visual-tokens-dark-mode.md) | Visual tokens + dark mode | implemented | Archived |
| [006](archive/006-quick-expense-forms.md) | Quick expense + expenses hero + form UX | implemented | Archived |
| [007](archive/007-map-feedback-a11y.md) | Map page + feedback & a11y | implemented | Archived |
| [008](archive/008-compact-schedule-budget-map.md) | Compact schedule/budget + map fixes | implemented | `/map` drawer from this change is current |
| [009](archive/009-compact-all-pages.md) | Compact all pages | implemented | Map carousel (§7) was **reverted**; do not treat §7 as current |
| [010](archive/010-swipe-haptics-push-phrases.md) | Swipe + haptics + Web Push + phrases | implemented | Push crons are paused in `vercel.json` |
| [011](archive/011-phrases-uses-snapshot-stability.md) | /phrases snapshot stability | implemented | Archived |
| [012](archive/012-silent-mark-visited-toast.md) | Silent markVisited toast | implemented | Archived |
| [013](archive/013-daily-countdown-push.md) | Daily countdown push | implemented | Archived |
| [014](archive/014-loading-skeletons.md) | Loading skeletons match compact pages | implemented | Skeletons live in `src/components/page-skeletons.tsx` |
| [015](archive/015-offline-navigation.md) | Offline navigation | implemented | Re-check SW RSC cache keys after Next upgrades |
| [016](archive/016-settle-up-split.md) | Settle-up tab + Split with | implemented | Live Notion needs `Split with` |
| [017](archive/017-weather-rain-hint.md) | Weather + rain hint | implemented | City-centre forecast only |
| [018](018-global-search.md) | Global search | draft | Client-only search over the trip snapshot + phrases |
| [019](archive/019-hours-countdown.md) | Hour-based departure countdown | implemented | `CountdownWidget` is still unused |
| [020](archive/020-schedule-sheet-drag.md) | Schedule sheet drag + tall map snap | implemented | Archived |
| [021](archive/021-flight-path-animation.md) | Flight path plane | implemented | Archived |
| [022](archive/022-expense-save-error.md) | Expense save Notion date error | implemented | Date payload rule is in `src/lib/notion-date.ts` |
| [023](archive/023-schedule-spend-links.md) | Link expenses to a schedule place or transit | implemented | Spend→Place XOR Spend→Transit |
