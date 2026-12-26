# agent-preflight

**33 skills that check the things your coding agent won't check for itself:** API keys sitting in its session logs, what it could delete from this shell, which hosts it may reach, what a plugin can do before you install it, what your sessions really cost, tests that pass without your fix, processes it left running overnight.

Install once in Claude Code, then just ask: *"did my agent log any of my API keys?"*

![skills 33](https://img.shields.io/badge/skills-33-3f8f5a) ![offline](https://img.shields.io/badge/runs-offline-3f8f5a) ![zero dependencies](https://img.shields.io/badge/dependencies-0-3f8f5a) ![license MIT](https://img.shields.io/badge/license-MIT-blue)

![trace-scrub finding leaked keys in agent session logs](assets/trace-scrub.png)

<sub>The `trace-scrub` skill on a demo home folder with fake tokens. Values are never printed; **LIVE** marks keys still configured on the machine.</sub>

## Install

In Claude Code, add the marketplace once:

```
/plugin marketplace add thinx-pro/agent-preflight
```

Then install **just the skills you want**, one plugin per skill (names in the table below):

```
/plugin install trace-scrub@agent-preflight
/plugin install cost-cliff@agent-preflight
```

or **all 33 at once**:

```
/plugin install all@agent-preflight
```

Restart Claude Code, then ask in plain words. Descriptions add context overhead; the updated total has not been token-counted. Pick either `all` or individual plugins, not both, or the same skill is loaded once per plugin.

From a terminal: `claude plugin marketplace add thinx-pro/agent-preflight`, then `claude plugin install <name>@agent-preflight`.

## The skills

| Ask Claude… | Install name | What it does |
|---|---|---|
| Did the follow-up fix keep the earlier test green? | [repair-check](plugins/repair-check/skills/repair-check/tool) | Compare the same named cases across two JUnit XML reports. |
| Which OpenAI or Claude batch requests failed or went missing? | [batch-match](plugins/batch-match/skills/batch-match/tool) | Join by request ID, locate duplicate receipts, and distinguish canceled or expired Claude requests. |
| Did code search return a valid alternative answer? | [rank-review](plugins/rank-review/skills/rank-review/tool) | Re-score a saved ranking with reviewed labels and list results that still need a decision. |
| Can my pagination client recover from a 503? | [page-drill](plugins/page-drill) | Run paired local APIs and grade the exported IDs. |
| Can my model count across its context window? | [context-count](plugins/context-count) | Compare full-document counts or probe recall at any record position. |
| Does my migrated prompt render the same text? | [prompt-fill](plugins/prompt-fill) | Fill local variables and compare against archived bytes. |
| Which pages lost a table row or unit? | [page-retry](plugins/page-retry) | Compare pinned rows with a paginated text export. |
| Why did the higher tok/s run finish later? | [decode-compare](plugins/decode-compare) | Check per-turn MTP draft counts, compare generation summaries, shortlist settings, or find measured prompt lengths within a first-token wait budget. |
| **Secrets & access** | | |
| "Did my agent log any of my API keys?" | `trace-scrub` | Finds keys and tokens in Claude Code, Codex, Gemini CLI, OpenCode, Cline/Roo and Aider session logs; redacts them in place if you say yes |
| "Where are my OpenAI / Anthropic keys stored?" | `ai-key-map` | Every copy of every AI provider key on the machine, grouped by fingerprint, plus a rotation checklist |
| "Run this, but only let it reach PyPI." | `egress-lock` | Runs a command with outbound network limited to an allowlist and logs every attempt; enforced by the OS on macOS. Cloud metadata always blocked |
| "What could the agent delete if I leave it running?" | `blastmap` (skill: blast-check) | Permission modes, logged-in cloud/kube CLIs, token scopes, publish tokens, SSH keys, Docker socket, mounted shares, then the smallest fixes |
| "Is this plugin safe to install?" | `mod-audit` | Static map of what a Claude Code plugin hooks, runs, reads, writes and contacts; lockfile + upgrade diff |
| "Does this page hide instructions for AI?" | `cloak-diff` | Text people can't see but agents read (hidden prompt injection), crawler-only content |
| "What did the agent send out this week?" | `agent-trail` (skill: outbound-check) | Form posts, pushes, publishes and messages from your transcripts; asks before government, bank or health sites |
| **Cost** | | |
| "Would Haiku have been cheaper for my sessions?" | `cost-cliff` | Shows which tasks gain or lose acceptance at higher effort, compares cost per accepted task, human rework and cache reads across providers, replays session costs, compares rate cards, and flags unplanned billing fallbacks |
| "Where did my tokens go? Did stepping away rebuild my cache?" | [token-blame](plugins/token-blame) | Main thread vs each subagent type, inherited expensive models, per-pause TTL evidence, rebuilds and list-price premiums |
| "I'm leaving this running overnight." | `nightcap` (skill: overnight-preflight) | Pinned tiers, a hard dollar cap and a morning report for paid tools and side effects |
| "What agent processes are still running?" | `agent-ps` | Sessions, daemons, runaway test loops, secret env var names held, old versions eating disk |
| **Verification** | | |
| "Does my new test actually test the fix?" | `fail-first` | Runs changed tests on the code before and after; flags tests that pass without the fix |
| "Would my hooks stop the agent from gaming the tests?" | `cheat-drill` | Scores your hooks against 39 known cheat moves and 15 legitimate controls |
| "Is the Rust port equivalent to the old one?" | `port-diff` (skill: port-verify) | Runs old and new on the same inputs, normalizes noise, grades BREAK / DIFF / SAME |
| "Walk through this README like a new user." | `readme-walk` | Follows the README literally in a clean copy and writes a friction log |
| **Models** | | |
| "Did the agent commit files outside the plan?" | `commit-scope` | Lists files a commit-based search may miss before a refactor, checks the resumed worktree, flags pending files outside the plan, and verifies committed paths after delivery. [Try the demo](plugins/commit-scope/skills/commit-scope/tool/README.md). |
| "Does my local model do tool calls properly?" | `toolcall-smoke` | Check [failed writes and retries](plugins/toolcall-smoke/skills/toolcall-smoke/tool#was-a-failed-write-retried-safely), [prerequisite order](plugins/toolcall-smoke/skills/toolcall-smoke/tool#did-a-dependent-call-start-too-early), measure [host execution overlap](plugins/toolcall-smoke/skills/toolcall-smoke/tool#did-the-host-execute-calls-in-parallel), run 20 endpoint cases or [replay a saved response offline](plugins/toolcall-smoke/skills/toolcall-smoke/tool/README-replay.md) |
| "How often does this loop cross GPUs?" | [loop-placement](plugins/loop-placement) | Compare proposed layer splits and find GPU memory jumps across microbatch settings or inspect startup buffers |
| "How much disk for these model shards?" | [shard-budget](plugins/shard-budget) | Count unique indexed weight bytes before downloading |
| "Do we use DeepSeek anywhere?" | `model-census` | Model ids, endpoints and SDKs in a codebase, mapped to whose weights they're built on; CI deny gate, CycloneDX |

| **Research & evaluation** | | |
| "Extract relevant passages from a long Markdown file or log while retaining source lines and a strict character budget." | `cite-cut` | Give an agent bounded, line-numbered source excerpts instead of an entire file. |
| "Find which archived GitHub releases belong to a date window in a chosen timezone, excluding prereleases by default." | `release-window` | Recover a dated release digest from archived GitHub JSON, without inventing historical trends. |
| "Which plugins would I lose if I switched catalogs?" | `market-compare` | [Compare marketplace listings](plugins/market-compare/skills/market-compare/tool) against your required plugin names. |
| "Which benchmark cases count after reference-answer review?" | `score-scope` | [Compare both means on the same eligible cases](plugins/score-scope/skills/score-scope/tool) and list every exclusion. |
| "Compare two JSONL evaluation result files by case ID; show regressions, missing cases and matched-only means." | `eval-pairs` | See which evaluation cases regressed, even when the average score stayed the same. |

## How it works

- **Each skill carries its own tool.** The scanner code sits next to the `SKILL.md` and runs with the `node` or `python3` you already have. No `npm install`, no packages, nothing downloaded at run time.
- **Offline and read-only by default.** Nothing is sent anywhere. Changes (redacting a log, killing a process, installing a hook) happen only after you say yes; the skills tell Claude to ask.
- **Secret values are never printed.** Keys show as a masked prefix plus a fingerprint, so copies can be matched without revealing them.
- **No hooks are installed by the plugin.** Two skills (`outbound-check`, `overnight-preflight`) can print a hook snippet for you to add if you want enforcement.
- A skill's full instructions load only when it is used; description overhead depends on the client.

Requirements: Claude Code, Node 18+, Python 3.8+ (`agent-ps`, `cheat-drill`, `port-verify`, `readme-walk`). macOS and Linux; Windows is untested.

## Without Claude Code

Every skill folder (`plugins/<name>/skills/<skill>/`) is a self-contained `SKILL.md` + tool, so agents that read SKILL.md folders should be able to use it; this has only been tested with Claude Code. The tools also run directly, e.g.:

```bash
git clone https://github.com/thinx-pro/agent-preflight
node agent-preflight/plugins/trace-scrub/skills/trace-scrub/tool/bin/trace-scrub.js --help
```

Full documentation for the original tools and this collection: [trace-scrub](https://github.com/thinx-pro/trace-scrub), [egress-lock](https://github.com/thinx-pro/egress-lock), [ai-key-map](https://github.com/thinx-pro/ai-key-map), [blastmap](https://github.com/thinx-pro/blastmap), [mod-audit](https://github.com/thinx-pro/mod-audit), [cloak-diff](https://github.com/thinx-pro/cloak-diff), [agent-trail](https://github.com/thinx-pro/agent-trail), [cost-cliff](plugins/cost-cliff/skills/cost-cliff/tool), [token-blame](plugins/token-blame/skills/token-blame/tool), [nightcap](https://github.com/thinx-pro/nightcap), [agent-ps](https://github.com/thinx-pro/agent-ps), [fail-first](https://github.com/thinx-pro/fail-first), [cheat-drill](https://github.com/thinx-pro/cheat-drill), [port-diff](https://github.com/thinx-pro/port-diff), [readme-walk](https://github.com/thinx-pro/readme-walk), [toolcall-smoke](plugins/toolcall-smoke/skills/toolcall-smoke/tool), [model-census](https://github.com/thinx-pro/model-census).

Research and evaluation tools in this repository: [cite-cut](https://github.com/thinx-pro/agent-preflight/tree/main/plugins/cite-cut), [release-window](https://github.com/thinx-pro/agent-preflight/tree/main/plugins/release-window), [eval-pairs](https://github.com/thinx-pro/agent-preflight/tree/main/plugins/eval-pairs).

More from the same author: [pythonic-skills](https://github.com/thinx-pro/pythonic-skills) (skills that make agents write and review robust Python, measured with and without), [trust-threshold](https://thinx-pro.github.io/trust-threshold/) (confidence thresholds for model routing), [agent-search-costs](https://thinx-pro.github.io/agent-search-costs/) (search API price calculator).

## Testing

```bash
node test/smoke.mjs
```

Runs every bundled tool on a small fixture with a known answer (a planted fake token, a hidden instruction, a real regression test, …) plus negative controls that must *not* be flagged (59 checks in all). Pass a path to test an installed copy, e.g. the plugin cache folder.

## Limits

- These are young tools with no user base yet. Expect rough edges and please open an issue when one is wrong.
- Pattern-based scanners miss secrets in formats they don't know, and can flag look-alikes.
- Prices in `cost-cliff` / `token-blame` are list prices from a dated table in each tool; subscription plans bill differently.
- Not a security guarantee: `blast-check` and `mod-audit` show what *can* happen, not what will.

## License

MIT

## Repository organization

New daily tools live in this repository. Each tool includes its runtime, README, examples and tests under `plugins/<name>/skills/<name>/tool/`. No separate tool repository is required. Run a tool from that directory with Node 18+.
