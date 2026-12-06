# decode-compare

Check saved MTP draft counts across turns, find the longest tested prompt that met your first-token wait budget, or compare two saved generation summaries.

![Node 18+](https://img.shields.io/badge/node-18%2B-green) ![MIT](https://img.shields.io/badge/license-MIT-blue)

The example returns `"generationSecondsDelta": 24.8`, `"outputTokensDelta": 1133` and `"rateTimeReversal": true`.

## Why

One developer ran the same Python prompt on two local models. The runs generated 1,860 and 2,993 tokens at 22.3 and 27.6 tok/s respectively. The bundled example transcribes the three reported fields for each run. [Original observations](https://news.ycombinator.com/item?id=50635106)

## Quick start

```sh
git clone https://github.com/thinx-pro/agent-preflight.git
cd agent-preflight/plugins/decode-compare/skills/decode-compare/tool
node bin/decode-compare.js examples/baseline.txt examples/candidate.txt
```

## Check MTP draft counts before comparing speed

Run `node bin/decode-compare.js --draft-counts examples/draft-mixed.json`. The synthetic example reports `"long"` under `zero` and `"resume"` under `unknown` (exit 2). Run the same command with `examples/draft-positive.json` for a passing control.

List the turns where you expected MTP in `expectedTurns` before inspecting results. From the runtime evidence, transcribe one effective MTP-specific `draft_n` per turn. Use null when unavailable. Keep requested settings, suffix-draft counts, aggregate counters and accepted-token totals out of this field. A source with only startup-level evidence cannot supply per-turn counts.

The command joins by exact turn ID. It lists zero counts even if other turns are missing. Exit 0 means every expected count was positive, 1 means complete observations with at least one zero, and 2 means incomplete or invalid input. A positive count alone cannot establish acceptance, acceleration or output quality. A Basalt contributor observed zero at the expert-cache ceiling on a 16 GB card. [Community observation](https://github.com/jesdga95/basalt/issues/1256)

## Find a prompt length within your wait budget

From the tool directory run `node bin/decode-compare.js --wait-budget 5 examples/a6000-ttft.json`. The result has `"largestPassingTokens": 17000`. The 17K sample took 4.8 seconds and the 34K sample took 10.1 seconds.

The example transcribes eight rounded depth labels from one community run. It uses decimal K for the labels and converts about 9.8 minutes to about 588 seconds. The author used synthetic filler, prompt caching off, and one observation per depth. Treat results close to a rounded boundary accordingly. [Original timing table and setup](https://www.reddit.com/r/LocalLLaMA/comments/1ycneq5/qwen435ba3b_on_a_single_rtx_a6000_48_gb_full_1m/)

For your own table, fix the hardware, model, runtime, timing method, workload and cache state in `setup`. Use one row per measured prompt length in tokens. Record every repeat in `samples` as elapsed seconds to first token or as a failure, e.g. `[1.8, {"failed":"timeout"}]`. A depth qualifies when every attempt returned a first token within the inclusive budget. The report lists failed attempts and the slowest completed attempt at each depth. If none qualify, the largest passing depth is null. Exit 0 means the comparison completed. Invalid input exits 2.

Only tested depths are compared. Cache states need separate tables. Measure answer quality and full task latency separately.

## Shortlist configurations by phase

Run `node bin/decode-compare.js --phases examples/rx7800xt.json`. In the example, the shortlist is `["5", "6"]`. Five CPU MoE layers gave faster decoding. Six gave faster prompt processing and exceeded both rates for seven and eight layers. [Benchmark table](https://www.reddit.com/r/LocalLLM/comments/1y7kjwb/inkling_2_mini_udq4_k_xl_164_gib_on_rx_7800_xt_16/)

Copy the example JSON. Record a common setup, the tested prompt-processing and generation lengths, and one named row per setting. Enter positive rates in tokens/second for both phases. Keep the model, hardware, workload, initial context depth and other settings fixed. The tool trusts these labels.

Each excluded row names a setting at least as fast on both measures and strictly faster on one. Exact ties stay on the shortlist. Point estimates can fluctuate: repeat close results and check output quality, memory use and actual task latency separately.

## Compare your runs

Save one summary per UTF-8 file. Each summary needs one line each for Generation (positive seconds ending in s), Speed (positive tok/s), and Tokens (positive integer, optional thousands commas). See the example files for the exact labels. Other lines such as prompt speed are ignored. Repeated fields produce an error. Use the same task, prompt and settings for a meaningful comparison.

The command prints both observations and subtracts baseline from candidate. A positive time delta means the candidate spent longer generating. A reversal means the run with the higher reported token rate also had the longer reported generation time. A tie gives false. Exit 0 means a valid comparison, exit 2 signals a file or input error. Run tests with `node --test`.

## Limits and roadmap

Generation time excludes setup and prompt processing. Across tokenizers, token counts can differ even for identical text. Check output quality separately. The example is a third-party observation from one prompt. Additional runtime formats need recorded examples.

## License

MIT
