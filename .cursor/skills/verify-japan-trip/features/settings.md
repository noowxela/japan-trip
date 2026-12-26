# Settings: language and appearance

更多 lets the user switch the UI language (中文 / English) and appearance (跟随系统 / 浅色 / 深色), and links to trip tools. Choices persist across reloads.

## Sub-features

- `settings-language` switches between 中文 and English.
- `settings-appearance` switches between 跟随系统, 浅色 and 深色.
- `settings-persist` keeps both choices after a reload.
- `settings-links` lists trip tools (准备, 衣物, 常用日语, 手信, 列表, 地点, 住宿, 交通).

## How to get to it (user POV)

- Tap 更多 in the bottom nav.
- Open `/settings` directly.

## Driving it with verify.mjs

Preconditions:

- Server healthy; Notion not required.

- **Open.** Run `node .cursor/skills/verify-japan-trip/scripts/verify.mjs drive settings`. Heading `更多` is visible.
- **Language.** The drive clicks `English` in group `语言`. The heading becomes `More`.
- **Appearance.** The drive clicks `Dark` in group `Appearance`. Its `aria-pressed` becomes `true` and `<html>` gets `data-theme="dark"`.
- **Persist.** The drive reloads. Heading is still `More`, `English` and `Dark` are still pressed.
- **Proof.** Files in `/tmp/verify-japan-trip-evidence/settings/`.

## Gotchas

- Accessible names change with language: after switching, look for `More`, `Language`, `Appearance`.
- Notion status text (「未配置」) is expected without credentials.
