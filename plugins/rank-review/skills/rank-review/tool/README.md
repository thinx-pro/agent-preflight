# rank-review

See which code searches found an alternative answer and which results still need a reviewer.

![Node 18+](https://img.shields.io/badge/node-18%2B-green) ![MIT](https://img.shields.io/badge/license-MIT-blue)

```console
$ node bin/rank-review.js examples/reviewed.json
{
  "k": 1,
  "queries": 1,
  "originalHits": 0,
  "reviewedHits": 1,
  "misses": 0,
  "unresolved": 0,
  ...
```

## Why

A search can return a useful implementation or guide that the original answer key omitted. Review the same ranked list twice to see how much the judgment changes the result. The Hidden Positives paper examines this problem in code retrieval. [Paper](https://arxiv.org/abs/2612.33656)

## Quick start

From this tool directory with Node 18 or later:

1. Run `node bin/rank-review.js examples/pending.json`. The top result is unjudged.
2. Run `node bin/rank-review.js examples/reviewed.json`. The ranking is identical. One documented judgment confirms a hit at rank 1.
3. Copy either example, set the cutoff and supply your own frozen rankings and judgments. Run the same command on your file.

The example asks how to grade a pagination export. Both the [tool README](https://github.com/thinx-pro/agent-preflight/blob/dcfd9f39ac09f094bf0fb9ef92a2361c1b711dd1/plugins/page-drill/skills/page-drill/tool/README.md) and [skill instructions](https://github.com/thinx-pro/agent-preflight/blob/dcfd9f39ac09f094bf0fb9ef92a2361c1b711dd1/plugins/page-drill/skills/page-drill/SKILL.md) contain the grading command. The documents are real. The query, ranking and original single-label answer key were constructed for the example.

## Input and results

- `k` is a positive integer shared by all cases. Each case has a unique `query` ID, a nonempty `original` array of relevant document IDs, a `ranking` array in retrieval order and a `reviews` array. IDs are exact, case-sensitive strings. Duplicate IDs within either document list are invalid.
- Each additional review names a `doc`, a `verdict` of `relevant` or `irrelevant`, and a nonempty `reason`. Reviews may include documents outside the cutoff. Original labels are retained.
- `originalRank` and `reviewedRank` are the first confirmed hit positions within the cutoff, starting at one. A null rank means no confirmed hit. Every unjudged result within the cutoff is listed with its rank, including those ahead of a known hit.
- A reviewed hit requires one confirmed relevant result. An unresolved query has unjudged results and no confirmed hit. A miss means every returned result in scope was judged irrelevant, or the ranking was empty. Supply an empty ranking only for a completed search with zero results.
- Exit 0 means a valid report, including unresolved queries or misses. Exit 2 means invalid input. Run `node --test` for the local suite.

## Limits and roadmap

This offline tool trusts the supplied judgments and assumes rankings are complete through the requested cutoff. It measures hit counts on those queries. A change between counts reflects labeling coverage. Collect reviewed queries from your own project before drawing conclusions about retrieval quality.

## License

MIT
