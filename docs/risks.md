# Open risks

| Risk | Severity | Notes |
| --- | --- | --- |
| CI does not exercise Notion reads/writes | medium | Unit tests are pure-logic only; env/token failures still only show at runtime |
| Offline schedule cache is same-tab only for storage events | low | Same-tab `writeTripCache` may not notify other subscribers until refresh/interval |
| Stale SW HTML/RSC until revisit | medium | NetworkFirst pages cache; force-dynamic shells need a prior online visit |
| SW RSC cache keys depend on Next internals | medium | SDD 015 keys on `Next-Router-State-Tree` refetch depth and strips `_rsc`; re-run the offline check after Next upgrades |
| RSC warm fetch on full loads | low | One extra server render (Notion reads) per page per 30 min |
| Outbox stalled without editor cookie | medium | Replay keeps entries and surfaces「需要编辑权限」 until unlock |
| Soft editor PIN security | medium | Token on the server exposes trip data; PIN is readable Notion text; mutations gated, reads are not |
| Theme FOUC if script blocked | low | Inline boot script in root layout; cookie covers light/dark; system relies on script |
| Map style sticky after dark auto | low | First explicit pick persists; no reset-to-auto control yet |
| Esri Canvas maxZoom 16 | low | Light/Dark Canvas layers stop at z16; Soft/Streets/Sat go higher |
| Delete Undo window | low | Toast ~6s; restore needs editor cookie |
| Hobby cron hour precision | low | Countdown `0 1 * * *` may fire 01:00–01:59 UTC; crons are currently paused |
| Env-fallback push prefs | low | `PUSH_SUBSCRIPTIONS` cannot PATCH prefs; Settings disables switches with hint |
| Open-Meteo dependency | low | On failure Schedule shows no weather and the evening push skips the rain line |
| Weather is city-centre only | low | Day trips (Nara, Kobe) get the base city's forecast |
| Settle-up uses today's FX for Yen | low | Transfer amounts drift a little day to day |
| `Split with` missing in Notion | low | Writes retry without it, so splits silently fall back to everyone until migrate runs |
| `Skipped` missing in Notion | medium | Marking a stop skipped errors until `npm run migrate:skipped` or a manual checkbox |
