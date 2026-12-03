---
name: token-blame
description: Break down where Claude Code tokens went and audit pauses that rebuild the prompt cache — main conversation vs each subagent type, inherited models, per-pause TTL evidence and list-price premiums. Use when the user asks "where did my tokens go?", "why did I hit my limit so fast?", "did stepping away rebuild my cache?", "should I use cache keep-alive?", or wants to configure subagent models.
---

# token-blame

`${CLAUDE_SKILL_DIR}` below is the folder that contains this SKILL.md; if it was not substituted, use that path. Needs Node 18+. Reads local session logs only.

## Run

```bash
node "${CLAUDE_SKILL_DIR}/tool/bin/token-blame.js" --since 7d --pauses --no-color
```

Logs default to `$CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`.

- `--project <text>`: one project only.
- `--to <model>`: model to replay subagents on (default `haiku-5.5`).
- `--pauses`: list each pause at least 5 minutes long; `--pause-after 30m` changes the threshold.
- `--ttl auto|5m|1h`: override TTL inference only when the user knows the billing/cache mode. `auto` uses the latest earlier cache write and labels a missing inference as `assumed-5m`.
- `--md` (no task descriptions) or `--json` for all pause events.
- `--no-desc`: hide subagent task descriptions.

## Report

1. Main thread vs subagents share of cost, and the top subagent types.
2. Subagents that ran on the inherited (main) model, and what they would have cost on the cheaper one.
3. Cache rebuilds: how many, how big, and the listed cause (expired cache after idle, model switch, compaction, …).
4. Pause audit: gap, inferred/overridden TTL and its evidence source, large rewrite tokens and premium above cache-read price. Separate `expired-rebuild`, `past-ttl-no-large-rebuild`, `within-ttl-no-large-rebuild`, model switches and context changes.
5. The concrete settings change the output suggests (for example a `model:` line in a subagent definition), shown as text for the user to apply.

Do not edit agent definitions or settings, change TTL, or send keep-alive requests unless the user explicitly asks. Prices are list prices from the bundled table; subscription users pay differently, so present costs as relative sizes. A rebuild premium is not net keep-alive savings: keep-alive requests also cost money and can change server behavior. State the TTL source and never infer an account billing mode from logs alone.
