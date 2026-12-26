# Japan Trip — Notion schema

Empty **Days**, **Places**, **Stays**, **Transit**, **Spend**, **Editors**, and **Prep** databases under a **Japan Trip** hub page.

## Apply

From the repo root:

```sh
npm run setup:notion
npm run migrate:v2
```

`setup:notion` runs `npm run setup:api` in this folder. It needs `NOTION_TOKEN` (or `NOTION_API_TOKEN`) and a parent page the integration can write to (`NOTION_PARENT_PAGE_ID`). It writes data-source IDs to `../.env.local`.

Later columns: see [docs/setup.md](../docs/setup.md). Do not change `resourceId` values in `src/main.ts` after a successful apply.

Agent notes: [AGENTS.md](AGENTS.md).
