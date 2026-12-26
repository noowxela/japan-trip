# japan-trip verification map

Maintained source for verifying user-facing behaviour of japan-trip. Read this index, then the feature file for the journey you are proving.

## Baseline preconditions

- `launch` has started the production server at `http://127.0.0.1:4311` and `doctor` passes.
- Each drive starts in a fresh browser context, 390×844, locale `zh-CN`, so the UI is in Chinese unless the journey switches language.
- Without `NOTION_*` env, trip-data pages show 「尚未配置 Notion」. `doctor` reports this.

## Proof and skip reporting

- Capture the action and the resulting state, not only the final screen.
- Report an unreachable path with the attempted command and the unmet precondition (for example missing Notion env). Do not report a skipped entry point as verified through another path.

## Features

- [Japanese phrase cards](./phrases.md): category filter and full-screen card on `/phrases` (works without Notion).
- [Settings: language and appearance](./settings.md): switch to English and Dark, survives reload (works without Notion).
- [Bottom navigation](./nav.md): 总览 / 地图 / 花费 / 更多 tabs.
- [Notion setup notice](./setup-notice.md): what trip-data pages show when Notion is not configured; entry point for trip-data journeys once Notion env exists.
