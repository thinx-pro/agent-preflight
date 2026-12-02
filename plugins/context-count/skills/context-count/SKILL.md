---
name: context-count
description: Test whether a local model can still count matching records across a long prompt after a context window or KV cache change.
---

Choose a row count and seed. Run `node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" prompt 32 demo` to generate the complete synthetic prompt. Keep the expected answer out of the model conversation. Ask before sending the prompt to a provider or starting a model run.

Save the raw reply and run `node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" grade 32 demo ANSWER.txt` with the same parameters. Report the prompt digest, row count, seed, expected and observed counts for each configuration. Exit 1 means an incorrect count or malformed reply. Exit 2 means a usage or input error. Distinguish supplied example replies from measured model output. Check for runtime truncation before attributing a difference to caching.
