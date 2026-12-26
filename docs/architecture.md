# 000 — Architecture snapshot

- **Repo:** `noowxela/japan-trip`
- **Status:** current
- **Date:** 2026-12-26
- **Not this document:** Firebase, journal, and boarding-pass bookings are out of scope until a numbered SDD is approved. Live source of truth is **Notion**.

## What it is

Mobile-first itinerary companion PWA. Notion holds trip data; this Next.js app is the on-the-go UI (schedule, map, spend, prep). App version comes from `package.json`. Stack versions live in `package.json`, `.nvmrc`, and `.github/workflows/ci.yml`.

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js App Router, React 19, TypeScript, Tailwind 4 |
| Deploy | Vercel (`@vercel/analytics`, `@vercel/speed-insights`) |
| Data | `@notionhq/client` v5, `dataSources.query` |
| Maps | Leaflet + react-leaflet; geocode via Nominatim + landmark table |
| FX | Live MYR→JPY with static fallback `JPY_PER_RM` |
| Weather | Open-Meteo daily forecast, cached server-side; empty object on failure |
| Test / CI | Vitest under `src/**/*.test.ts`. CI: lint, typecheck, test, docs check, production build. No Notion secrets in CI |
| PWA | `src/app/manifest.ts`. Serwist SW at `/serwist/sw.js` in production only. Offline: navigation caches, localStorage itinerary snapshot, IndexedDB outbox. Web Push via `web-push`. Crons are paused (`vercel.json` `"crons": []`) because the November 2026 trip is over |

Setup: `npm run setup:notion` then `npm run migrate:v2`. IDs land in `.env.local` (`NOTION_*_DS`). Never commit that file.

## Data flow

- **Read:** server components call cached getters in `src/lib/trip.ts` → `src/lib/notion.ts`.
- **Write (online):** forms → `src/app/actions.ts` → Notion → `revalidatePath` / `updateTag`.
- **Offline read:** Serwist caches visited documents; `TripCacheSync` writes the itinerary snapshot. Schedule, `/phrases`, and `/~offline` can fall back to it. Phrase deck data is bundled in `src/lib/phrases.ts`.
- **Offline write:** the outbox replays `OUTBOX_KINDS` from `src/lib/outbox-core.ts` (`toggleVisited`, `toggleSkipped`, `addSpend`, `togglePrep`). Toggles send desired state; spend uses `clientId` + `createdAt` for idempotency. Notion `Start` goes through `notionStartProperty`. A failed spend write returns an `ActionResult` error.

Pages are `force-dynamic`. No webhooks, no poll, no multi-device conflict UI.

## Notion databases

| Env | Role |
| --- | --- |
| `NOTION_DAYS_DS` | Trip days. Live `City` is multi-select; writes match the column type (`src/lib/day-city.ts`) |
| `NOTION_PLACES_DS` | Stops, including `Visited`, `Skipped`, and pending |
| `NOTION_STAYS_DS` | Hotels (check-in/out, address, optional Maps URL / lat / lng) |
| `NOTION_TRANSIT_DS` | Legs, including `Visited` and `Skipped` |
| `NOTION_SPEND_DS` | Expenses. `Split with` empty = everyone. Optional `Place` and `Transit` relations are XOR. `Each Paid Own` counts Amount × participants |
| `NOTION_EDITORS_DS` | Optional editor name + PIN |
| `NOTION_PREP_DS` | Optional packing/checklist |

Canonical schema: `notion/src/main.ts`. Live column adds: `docs/setup.md` and `notion/scripts/`.

## Surfaces

Bottom nav: Overview `/`, Schedule `/schedule` (hides nav), Map `/map`, Expenses `/budget`, More `/settings`. Default locale is zh.

Primary day UI: `/schedule?day=<id|today>&mode=<now|edit>`. Redirects in `next.config.ts`: `/today`, `/days/:id`, `/spend`, `/budget/new`.

Also: `/map`, `/lists`, `/places`, `/stays`, `/transit`, `/days`, `/prep` (includes the on-device eSIM section), `/clothes`, `/phrases`, `/gifts`, `/settings/apple-pay`, `/settings/cookies`. Offline shell: `/~offline`.

`/map` uses the SDD 008 city→day drawer. The later carousel experiment was reverted.

i18n: `src/lib/i18n/dictionaries.ts`. Theme cookie `theme` (`system` \| `light` \| `dark`).

## Auth

Viewers need no login. Editors use a PIN from the Editors DB and an HMAC-signed httpOnly cookie. Gating is in server actions (`requireEditor`), not middleware. If the Editors DB is unset, everyone can edit. Outbox replay keeps an entry when the editor cookie is missing.

## Do not change in this snapshot

Firebase, journal tab, boarding-pass booking UI. Those need a numbered change SDD after questions and approval.

Draft work still open: [SDD 018 global search](sdd/018-global-search.md). Historical specs: [SDD index](sdd/INDEX.md).
