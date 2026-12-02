# context-count

Generate a reproducible long prompt and score a model's ability to count matching records across it.

![Offline](https://img.shields.io/badge/runs-offline-green)

```text
32 records, seed demo
Expected 6 amber records. A saved answer of 5 fails.
```

## Why

A cache can fit a longer conversation while losing information needed for an aggregate query. Replay the same prompt across configurations and compare their answers. [BasinKV research](https://zellige.ai/research/basinkv-launch)

## Quick start

From this directory with Node 18 or newer, try the supplied synthetic answers.

```sh
node bin/context-count.js prompt 32 demo
node bin/context-count.js grade 32 demo examples/correct.txt
node bin/context-count.js grade 32 demo examples/missed.txt
```

The last command exits 1. To run your own trial, redirect the first command into a new prompt file. Send its complete text to your model and save the reply alone. Grade with the same row count and seed. Repeat with a second configuration. Record the model, tokenizer, runtime settings and any truncation alongside each result.

## How it works

Each numbered record takes its label and reference from SHA-256 of the seed, a colon and the row number. Set 1–100000 rows and a 1–64 character ASCII seed using letters, digits, underscores or hyphens. The grader regenerates the fixture and returns its SHA-256, expected count, observed integer and match flag. Compare the digest with the saved prompt file to detect copy or newline changes. A reply must contain a single unsigned integer with no leading zeros except zero itself. Outer whitespace is ignored.

## Limits and next steps

Row counts measure records. Measure tokens with the model's own tokenizer. Synthetic counting covers one task. Model errors, truncation and cache effects require separate controls. The tool calls no model and measures no latency. Use multiple seeds and sizes for a broader comparison.

## License

MIT.
