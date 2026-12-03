# token-blame

**`git blame` for Claude Code tokens, with a per-pause cache audit.** Attribute usage to the main conversation and each subagent type, see which subagents inherited an expensive model, and inspect the evidence behind cache rebuilds after time away.

Part of [agent-preflight](https://github.com/thinx-pro/agent-preflight): offline, dependency-free checks for coding agents. Requires Node.js 18 or later. Session logs and reports stay on your machine.

![token-blame pause audit on the bundled synthetic example](assets/pauses.png)

<sub>Screenshot: the bundled synthetic pause example, not real usage or a measured bill.</sub>

## Install as a Claude Code skill

```text
/plugin marketplace add thinx-pro/agent-preflight
/plugin install token-blame@agent-preflight
```

Then ask Claude where your tokens went, whether stepping away rebuilt the cache, or which pauses crossed its TTL. The skill reads local Claude Code logs and does not change settings or send keep-alive requests.

## Quick start from this repository

```bash
cd plugins/token-blame/skills/token-blame/tool
node bin/token-blame.js examples/pauses.jsonl --pauses --no-color --no-desc
npm test
```

The bundled synthetic example has **5 requests and 3 pauses**: one expired rebuild writing **21K tokens** with a **$0.10 list-price premium**, one gap past TTL without a large rebuild, and one gap recovered within an observed 1-hour TTL. `examples/expected.json` records those expected results. `examples/clean.jsonl` is the negative control with no pauses or rebuilds.

To inspect your own logs:

```bash
node bin/token-blame.js --since 7d --pauses --no-desc
node bin/token-blame.js --pause-after 30m --ttl auto --md > cache-pauses.md
node bin/token-blame.js --pauses --json > token-report.json
```

With no path, token-blame reads `$CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`. You can also pass a session JSONL file or a directory. Markdown omits task descriptions; `--no-desc` hides them in text output.

## What the pause audit shows

A pause is the gap between two consecutive logged API requests in one main-conversation or subagent stream. It is not direct proof that the user was idle.

| Field | Meaning |
|---|---|
| Gap | Elapsed time between the two logged requests |
| TTL and source | The inferred or explicitly overridden TTL, with its evidence label |
| Outcome | `expired-rebuild`, `past-ttl-no-large-rebuild`, `within-ttl-no-large-rebuild`, or another rebuild reason such as `model-switch` or `context-shrank` |
| Cache written / read | Tokens written to and read from cache on the resumed request |
| Premium | The rebuild's list-price cost above reading the same tokens from cache; absent when there is no large rebuild |

Text and Markdown list up to `--top` pauses (default 5). JSON always includes all pause events under `pauses.events`, including timestamps, stream, TTL source, outcome and cache counts.

### TTL controls

- `--pause-after 30s|5m|1h` sets the reporting threshold; the default is 5 minutes. Other positive integer durations with `s`, `m` or `h` are accepted.
- `--ttl auto` is the default. It uses the latest earlier cache-write type in that stream and reports `observed-5m-write` or `observed-1h-write`.
- Without earlier cache-write evidence, auto reports `assumed-5m`; it does not infer the account's billing or cache mode.
- `--ttl 5m` or `--ttl 1h` explicitly overrides inference and labels the result `override-5m` or `override-1h`.

A large rewrite is at least 10K cache-write tokens and at least half of the resumed prompt. Change the first condition with `--min-rebuild <n>`. Classification is heuristic: an expired outcome does not prove that a particular provider cache entry was retained or evicted.

## Other reports

- **WHO:** tokens, share and list-price cost for the main conversation and each subagent type, including the model mix.
- **SUBAGENTS:** inherited-model share, opening-prompt median and a cheaper-model replay. The replay assumes unchanged token counts and treats the first request after a model switch as a cold cache write.
- **CACHE REBUILDS:** large rewrites grouped as expired, model switch, context shrink or rebuilt before TTL.
- **BIGGEST SUBAGENT RUNS:** the most expensive individual runs; descriptions can be hidden.
- **FINDINGS:** observations and possible configuration changes, shown for review rather than applied automatically.

For example, a subagent definition can select a model explicitly:

```markdown
---
name: Explore
description: Fast read-only codebase search
tools: Read, Grep, Glob
model: haiku
---
```

Review the suggested model before changing an agent definition. A cheaper model may require more turns or perform worse.

## Limits

- **List price is not your bill.** Costs come from the dated bundled `prices.json`. Subscriptions and account-specific pricing can differ.
- **Premium is not net keep-alive savings.** Keep-alive requests also consume tokens and money. token-blame never sends them or recommends them automatically.
- **Logs do not prove server-side eviction or account billing mode.** TTL inference is labeled so assumptions remain visible.
- Only Claude Code logs are parsed. Other agent formats are not yet supported.
- The bundled examples are synthetic regression fixtures, not benchmarks or evidence of savings on real workloads.

## Development

```bash
npm test       # Node's built-in test runner; no dependencies
npm run demo   # generate synthetic logs and render the demo report
```

## License

MIT
