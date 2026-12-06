---
name: decode-compare
description: Compare two saved local model generation summaries when a model with higher tokens per second seems to finish later, or shortlist configurations by prefill and decode throughput, or find the largest measured prompt length within a first-token wait budget, or check for zero or missing MTP draft counts across expected turns.
---

Ask for baseline and candidate summary file paths in that order. Run the read-only command with Node 18+.

```sh
node "${CLAUDE_SKILL_DIR}/tool/bin/decode-compare.js" "BASELINE.txt" "CANDIDATE.txt"
```

Report each observed generation time, rate and output token count, then explain the signed differences in that order. For errors, identify the missing or duplicate field and request one summary per file. Mention hardware or prompt differences when known. Only claim quality or elapsed task time with separate evidence. Ask before launching inference or writing any files.

For a saved table of same-setup phase benchmarks, run:

```sh
node "${CLAUDE_SKILL_DIR}/tool/bin/decode-compare.js" --phases "TABLE.json"
```

Report the tested lengths, shortlist and the two rates behind each trade-off. Name a dominating setting for each excluded row. Ask for separate tables when workloads or machines differ. Check close results across repeated runs.

For measured first-token latency, ask for a table from one setup and a budget in seconds. Run:

```sh
node "${CLAUDE_SKILL_DIR}/tool/bin/decode-compare.js" --wait-budget SECONDS TABLE.json
```

Report the largest qualifying tested depth (or none), attempt counts, failures and slowest completed time. Every repeat must meet the inclusive budget. Identify the cache state and approximate measurements. Keep untested lengths and quality outside the conclusion.

For expected MTP turns, use the planned IDs and observed per-turn counts in the table described in tool/README.md. Run `node "${CLAUDE_SKILL_DIR}/tool/bin/decode-compare.js" --draft-counts TABLE.json`. Report zero and missing turns separately, including both on exit 2. Use only effective MTP-specific counters. Request per-turn evidence if the capture has only startup settings.
