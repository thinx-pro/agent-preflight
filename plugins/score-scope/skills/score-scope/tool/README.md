# score-scope

Compare two benchmark runs on the cases that share recorded network conditions and passed a reference-answer review.

![Node 18+](https://img.shields.io/badge/node-18%2B-green) ![MIT](https://img.shields.io/badge/license-MIT-blue)

```json
"submitted": 3,
"denominator": 1,
"means": {
  "baseline": 0.5,
  "candidate": 0.75
}
```

## Why

The Sakana Code report discusses how access to reference fixes and differing network conditions affected benchmark inclusion. This CLI makes the denominator and every exclusion visible in a local paired comparison. [Release report](https://sakana.ai/sakana-code-release/)

## Quick start

```sh
git clone https://github.com/thinx-pro/agent-preflight.git
cd agent-preflight/plugins/score-scope/skills/score-scope/tool
node bin/score-scope.js examples/mixed.json
```

The synthetic example exits 1. Only `format` contributes to the means. The candidate saw a reference fix in `repair` and used a different network policy. The baseline review for `review` is unknown and its candidate run is missing. Run with `examples/clean.json` for an exit-0 control. Run `npm test` for the test suite.

## Input and scoring

Supply a nonempty JSON array with one row per planned case and a unique trimmed string `id`. Use the same task, grader and score scale for both runs. Keep rows for cases missing from either run. Each `baseline` and `candidate` object contains:

- `score` — normalized numeric score from 0 to 1.
- `network` — recorded policy, either `offline`, `unrestricted` or `unknown`. Use unknown for partial access or unverified settings.
- `reference` — `seen` if review found reference-answer access, `clear` if the review cleared it, or `unknown` if evidence is insufficient.

An omitted run or null run is missing. An omitted evidence field is unknown. Both reviews must be clear and network policies known and equal. Each admitted case has equal weight in both means. With no admitted cases, both means are null. Exit 0 includes all submitted cases, 1 reports exclusions and 2 signals malformed input.

## Limits and roadmap

Scores and review labels come from the caller. The tool cannot establish how an answer was obtained, check grader independence, or detect an omitted case that has no row. Its summary describes the submitted cases. An adapter for recorded host evidence needs paired, shareable traces.

## License

MIT.
