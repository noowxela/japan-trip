# Phase 3 / 4 status

- **Date:** 2026-12-27
- **Live blinded replicates:** not run
- **Scores:** none
- **Phase 4 prune:** not applied

## Why live replicates did not run

This VM has no coding-agent CLI on `PATH` (`agent`, `cursor-agent`, `claude`, `codex`, `aider`, `llm`, `openai`, `gemini`, `grok`, `ollama` are all missing). No model API credentials are present (`OPENAI_*`, `ANTHROPIC_*`, `CURSOR_API_KEY`, and similar names are unset).

`npx --yes @grok/agent-sdk@0.8.7 whoami --json` reports that the host is not signed in to Cursor. That CLI also needs an Agent SDK project; it is not a drop-in coding agent for this repo.

`npx --yes cursor-agent --help` fails with `could not determine executable to run`.

Without a runner that can edit a blinded checkout and leave a real tree to score, any A/B/C numbers would be fabricated. They were not written.

## What was built instead

- Pre-registration: [phase3-preregistration.md](phase3-preregistration.md)
- Harness: `scripts/ablation/`
- Probe: `npm run ablation:probe` (exit 2 in this environment)
- Orchestrator: `npm run ablation:run` (exit 2, `scores: null`)

## Scorecard

No scorecard. Median A, median B, median C, and median Δ are intentionally blank.

| Block | Bytes | Median A | Median B | Median C | Median Δ | Verdict |
| --- | ---: | --- | --- | --- | --- | --- |
| agents-md | 2997 | — | — | — | — | NOT RUN |
| verify-skill | 11205 | — | — | — | — | NOT RUN |
| architecture | 4339 | — | — | — | — | NOT RUN |
| sdd-index | 3215 | — | — | — | — | NOT RUN |
| sdd-018 | 6622 | — | — | — | — | NOT RUN |
| setup | 1945 | — | — | — | — | NOT RUN |
| risks | 2184 | — | — | — | — | NOT RUN |
| todo | 2644 | — | — | — | — | NOT RUN |

Phase 4 requires genuine scores. Live docs were left unchanged.
