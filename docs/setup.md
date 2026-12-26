# Setup

Full install, Notion bootstrap, run, and push setup live in the [README](../README.md). This file tracks steps that are easy to miss.

## Before deploying a schema change

New Notion columns ship through one-shot scripts under `notion/scripts/`. They add missing schema only; they do not rewrite rows.

Run the matching command against the live workspace (`NOTION_TOKEN` from `.env.local`) **before** deploying code that writes the column. If the command cannot reach Notion, add the property by hand with the exact name.

| Column / option | Database | Command |
| --- | --- | --- |
| v2 Start / map / Spend columns | several | `npm run migrate:v2` |
| `Visited` | Transit | `npm run migrate:transit-visited` |
| `Skipped` (checkbox) | Places and Transit | `npm run migrate:skipped` |
| `Maps URL`, `Lat`, `Lng` | Stays | `npm run migrate:stay-maps` |
| `Split with` (multi-select) | Spend | `npm run migrate:v2` — [SDD 016](sdd/archive/016-settle-up-split.md) |
| `Ride-hailing` category | Spend | `npm run migrate:spend-ride-hailing` |
| `Ride-hailing` Mode option | Transit | `npm run migrate:transit-ride-hailing` |
| `Train` Mode option | Transit | `npm run migrate:transit-train` |
| `Place` (relation) | Spend → Places | `npm run migrate:spend-place` |
| `Transit` (relation) | Spend → Transit | `npm run migrate:spend-transit` |
| `Each Paid Own` (checkbox) | Spend | `npm run migrate:spend-each-paid-own` |

Until an optional column exists, writes that need it skip that field and still save the rest, except `Skipped`: marking a stop skipped errors until the checkbox exists.

## External services (no keys)

| Service | Used for | Notes |
| --- | --- | --- |
| Frankfurter / open.er-api | MYR→JPY | Fallback rate `JPY_PER_RM` |
| Open-Meteo | Daily weather on Schedule + evening rain push | [SDD 017](sdd/archive/017-weather-rain-hint.md); free non-commercial tier |
| Nominatim | Geocoding | Landmark table first |
