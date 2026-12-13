# cost-cliff

Estimate how a rate change affects the same workload, or replay coding sessions across model prices.

![Node 18+](https://img.shields.io/badge/node-18%2B-green) ![MIT](https://img.shields.io/badge/license-MIT-blue)

In the bundled synthetic scenario, the same one million input tokens and 100,000 output tokens cost **$2.40 before and $3.10 after**. Cheaper cache reads save $0.10 while uncached input and output add $0.80.

## Does extra reasoning time pay off?

Run `node bin/cost-cliff.js --effort-pairs examples/effort-pairs.json` from this directory.
The synthetic example spends an extra $1.00 across two tasks: export starts passing and resume starts failing.
Supply the baseline first and the candidate second in `routes`. Use the same starting state, criterion and billing basis for each pair.
The report gives each task's acceptance change, signed spend in USD cents and rework difference in minutes.
Incremental cents per additional accepted task divides the total spend difference by the net gain in passes. A zero or negative gain yields null.
Each input is one observation per task and setting. Repeated trials are needed to estimate variability.

## Why

Claude Haiku 5.5 costs $0.10 / $0.50 per million tokens, but only for prompts up to 100,000 tokens. A longer prompt is billed **entirely** at $0.50 / $2.50, five times as much ([Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)). GPT-6 Luna and Sol do the same thing above 272K ([OpenAI pricing](https://developers.openai.com/api/docs/pricing)). Agent sessions resend their whole context every turn, so a long session spends most of its turns over 100K.

When Haiku 5.5 launched, a widely discussed r/ClaudeAI comparison found the same task cost 12.7× more on Haiku 5.5 than on GPT-6 Luna, The prompt wasn't published, but commenters agreed the 100K tier was the main reason. You can't tell from a price page which model is cheaper **for your work**. Your logs can tell you, because they record every request's prompt size and cache split.

## Quick start

From the bundled skill's `tool` directory, run:

```sh
node bin/cost-cliff.js --rate-change examples/repriced.json
node bin/cost-cliff.js test/fixtures --since all --json
npm test
```

## Check a billing fallback

Save the intended route before a quota or authorization failure. Compare it with a separate receipt for the same case and trigger. This catches a retry on a paid API key even when the provider and account alias stay the same.

```sh
node bin/cost-cliff.js --fallback examples/fallback-plan.json examples/fallback-switch.json
node bin/cost-cliff.js --fallback examples/fallback-plan.json examples/fallback-clean.json
```

The synthetic switch reports attempt 2, field `billing` (exit 1). The clean receipt exits 0. Invalid or incomplete input exits 2. Use `allowed: null` for a stop-only plan. Otherwise specify a provider alias, account alias and billing method (`subscription` or `api-key`). Either plan permits stopping without another request.

Use one receipt per event (`quota-exhausted` or `authorization-revoked`). Include every subsequent inference attempt, including failed retries, up to the terminal state (`completed`, `failed` or `stopped`). Supply non-secret aliases only. Set `complete` to true only after checking capture coverage. The result depends on those supplied records. It measures neither charges nor quota units and does not verify a client's credentials.

## Compare cache use alongside accepted-task cost

From this directory run `node bin/cost-cliff.js --paired-tasks examples/cache-pairs.json`.
The synthetic fixed route reads 1,600 of 2,000 input tokens from cache (80%) with zero provider switches. The auto route reads 200 of 2,000 (10%) with two switches. Their observed costs per accepted task are 120 and 150 cents respectively.

Add a chronological `requests` array to every run, including failed attempts. Use one model and session per run. Supply the observed provider, total input including cache reads, and the cached-read subset. Supply explicit zeros for measured zeros. The fraction divides summed cache reads by summed input and is null for zero input. Switch counts reset at each run. Omit the arrays everywhere for cost-only results. These normalized records require measured billing and cache data from the caller. Switches alone cannot establish why reads or charges changed.

## Cost per accepted task

Run `node bin/cost-cliff.js --paired-tasks examples/paired-tasks.json`. The synthetic auto route spends $1.50 for one accepted task and takes 10 human rework minutes. Fixed spends $2.40 for two accepted tasks ($1.20 each) and takes 6 minutes.

Copy the example. Pair the same starting snapshot and acceptance criterion under two named routes for every task. Enter total USD cents across attempts, whole human rework minutes and a boolean verdict for each route. Keep billing basis and observation window consistent. Each route's total spend includes failed tasks and retries. Divide by accepted tasks, returning null when none passed. Human time is reported separately. The tool trusts the supplied measurements and verdicts. Two synthetic tasks illustrate the arithmetic only.

## Comparing a rate change

Copy the example, name the model and billing tier in `scope`, and enter your own before/after USD prices per million tokens. Supply total input including cache reads, the cached subset, and total billable output including billable thinking once. The report charges each token once and gives the signed USD change per bucket. Keep a single model and flat tier per scenario. Storage, cache writes at a separate rate, subscriptions, discounts and long-context tiers require a different calculation. The synthetic prices are illustrative. This mode reads only the scenario file.

## What you get

```text
cost-cliff 0.1.0  470 requests · 3 sessions · 2026-10-01 → 2026-10-01
sources: Claude Code 470 · prices as of 2026-10-08

Prompt size per request   p50 108K · p90 175K · max 215K
  0–50K      █████                               44    9%
  50–100K    ████████████████████               167   36%
  100–200K   ██████████████████████████████     248   53%
  200–272K   █                                   11    2%
  272K–500K                                       0    0%
  500K+                                           0    0%

Same trajectory, replayed on
  model          est. cost   requests over cliff   cliff premium
  Opus 5.5          $35.95   no tier               —
  Sonnet 5.5        $17.97   no tier               —
  Haiku 5.5          $4.04   259 (55%) >100K       $2.89 (72% of bill)
  GPT-6 Sol         $19.87   0 >272K               —
  GPT-6 Luna        $0.993   0 >272K               —

Actual list-price cost of what ran: $17.97 over 470 requests
→ Haiku 5.5: 55% of your requests are over its 100K line, and that is 72% of its bill.
```

The text above illustrates a synthetic session replay.

- **Prompt-size histogram** of every request, colored by which tier lines it crosses.
- **Replay table**: the same requests priced on each model, how many cross that model's tier line, and the **cliff premium**, meaning the extra you'd pay because those requests went over the line.
- **Actual cost** of what ran, at list price for the model that actually served each request. This includes Opus fast mode and the 1.1× US-only inference multiplier when the log records them.
- `--json` for scripts and `--html` for a self-contained report you can share.

## Options

```text
--since <30d|12h|YYYY-MM-DD|all>  time window (default: 30d)
--source <claude|codex|all>       which default log dirs to read
--project <text>                  only sessions whose project name contains text
--models <id,id,...>              models to replay on (see --list-models)
--openai-ratio <n>                GPT tokens per Claude token (default: 1, an assumption)
--no-sidechain                    ignore subagent (sidechain) requests
--prices <file>                   your own price table (same shape as prices.json)
--json / --html <file>            machine-readable output / HTML report
```

You can also pass `.jsonl` files or directories as arguments, and cost-cliff detects the format of each file.

## How it works

1. **Parse.** For Claude Code, cost-cliff reads `assistant` lines and their `usage`. It dedupes on message id, because Claude Code writes one line per content block, and it treats each server-side `iteration` as its own model call. For Codex, it reads `token_count` events (`last_token_usage`), dedupes repeated snapshots, and takes the model from `turn_context`.
2. **Size each request.** Prompt size = uncached input + cache writes (5m and 1h) + cache reads. This is the number vendors use to pick a tier.
3. **Price it.** For each target model, cost-cliff picks the tier from the prompt size and bills the **whole** request at that tier. It keeps the original cache split and uses each model's own cache-hit multiplier (0.05× on Opus/Sonnet 5.5, 0.1× elsewhere).
4. **Convert tokenizers when needed.** Claude 4.7 and later produce about 30% more tokens than earlier Claude models (Anthropic's figure), and cost-cliff applies that. Vendors publish no Claude↔GPT ratio, so the default is 1.0 and you can override it with `--openai-ratio`.

All prices are in [`prices.json`](prices.json), with source links and a retrieval date. To use your own (for example, negotiated rates), pass `--prices my.json`.

## Limitations

- **Same trajectory.** A different model would write different output, take a different number of turns and compact at different times. The replay tells you what *these* requests would cost, not what a whole session on that model would cost.
- Context-window limits are not checked.
- Effort level isn't modeled separately. Thinking tokens are already counted in the logged output.
- List prices only: no batch, Flex, Priority, enterprise discounts or subscription plans. For subscription users, the "actual" number is what the same usage would cost on the API, not what you paid.
- OpenAI lists no cache-write price for `gpt-5.5`, so those writes are billed at the input rate. GPT-5.6 Sol pricing is promotional.
- The log formats are undocumented and could change. Please open an issue with a redacted line if parsing breaks.

## Roadmap

- `--what-if-compact <N>`: estimate savings from compacting before a tier line.
- Per-session and per-project breakdowns, plus "which sessions would suit Haiku" hints.
- A price-table update command and more vendors (Gemini, DeepSeek).
- Read AUDR records.

## License

MIT. Prices belong to their vendors and are reproduced for comparison. Check the linked pages before you make budget decisions.
