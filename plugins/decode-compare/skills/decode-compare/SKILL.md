---
name: decode-compare
description: Compare two saved local model generation summaries when a model with higher tokens per second seems to finish later, or shortlist configurations by prefill and decode throughput.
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
