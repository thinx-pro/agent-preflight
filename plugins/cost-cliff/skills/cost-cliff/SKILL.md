---
name: cost-cliff
description: Replay the user's own Claude Code and Codex session logs against other models' price tables, including long-prompt price tiers that list prices hide, to see which model would really have been cheapest for their work. Compare spend per accepted task and human rework across two routes. Also compare two flat rate cards on the same usage when a provider changes prices. Check which billing route a client used after a quota failure or revoked grant. Use when the user asks "would Haiku / Sonnet / GPT have been cheaper?", "what did my sessions cost?", is choosing a model for agent work, or wonders why a cheap model's bill came out high.
---

# cost-cliff

`${CLAUDE_SKILL_DIR}` below is the folder that contains this SKILL.md; if it was not substituted, use that path. Needs Node 18+. Reads local logs only; nothing is sent anywhere.

## Run

```bash
node "${CLAUDE_SKILL_DIR}/tool/bin/cost-cliff.js" --no-color
```

By default it reads `~/.claude/projects` and `~/.codex/sessions` for the last 30 days.

- `--since 7d|all|YYYY-MM-DD`, `--project <text>`, `--source claude|codex`.
- `--models <id,id>` to choose models (`--list-models` shows them).
- `--html report.html` writes a self-contained report the user can open.
- `--json` for further analysis.

## Report

1. The replay table: estimated cost per model for the same trajectory.
2. The prompt-size histogram and the share of requests over each model's tier line, e.g. "55% of your requests are over Haiku's 100K line; that's 72% of its bill."
3. One recommendation, with the caveat that the replay assumes the other model would have taken the same steps, which it would not exactly.

Prices come from the bundled `prices.json` with its date. Say the date, and if the user has newer prices, they can pass `--prices <file>`. Cross-vendor token counts use `--openai-ratio` (default 1), which is an assumption; say so when comparing Claude and GPT.

## Comparing a price change

For a before/after estimate use the user's scenario file. To demonstrate, run:

```sh
node "${CLAUDE_SKILL_DIR}/tool/bin/cost-cliff.js" --rate-change "${CLAUDE_SKILL_DIR}/tool/examples/repriced.json"
```

Report the named scope, both USD totals and the signed change by bucket. Ask for missing rates, the cached subset and total billable output before estimating a real workload. Label example values as synthetic. This mode needs no session logs, account access or API calls. Ask before saving a new scenario.

## Compare two routes on the same tasks

Run `node "${CLAUDE_SKILL_DIR}/tool/bin/cost-cliff.js" --paired-tasks "${CLAUDE_SKILL_DIR}/tool/examples/paired-tasks.json"` for a synthetic example. For a real comparison request the paired observations, shared acceptance criteria and consistent USD billing basis. Report each route's total spend, accepted count, cost per accepted task and human rework minutes. Explain a null unit cost as zero accepted tasks. Ask before writing a scenario.

For a cache comparison, run `node "${CLAUDE_SKILL_DIR}/tool/bin/cost-cliff.js" --paired-tasks "${CLAUDE_SKILL_DIR}/tool/examples/cache-pairs.json"`. Request chronological normalized request records for every run. Report cache-read tokens over total input and within-run provider changes alongside accepted-task cost. Distinguish observed changes from their possible causes.

## Check a saved fallback receipt

Run `node "${CLAUDE_SKILL_DIR}/tool/bin/cost-cliff.js" --fallback plan.json receipt.json`. Ask for the independently saved allowed route and a complete normalized post-trigger attempt history. Use aliases for accounts. Report attempt numbers and mismatched fields, or an incomplete input error. A matching receipt describes the supplied attempts only. Never request API keys or initiate retries.

## Compare reasoning effort

Run `node "${CLAUDE_SKILL_DIR}/tool/bin/cost-cliff.js" --effort-pairs pairs.json` when asked which tasks benefited from more reasoning time. Ask for matched observations with baseline first in the routes array. Name gained and lost tasks, signed spend and rework changes. Report incremental cost only for a positive net gain and label synthetic examples.
