---
name: context-count
description: Test whether a local model can read the final record or count matching records across a long prompt after a context window or KV cache change.
---

Choose a row count and seed. Run `node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" prompt 32 demo` to generate the complete synthetic prompt. Keep the expected answer out of the model conversation. Ask before sending the prompt to a provider or starting a model run.

Save the raw reply and run `node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" grade 32 demo ANSWER.txt` with the same parameters. Report the prompt digest, row count, seed, expected and observed counts for each configuration. Exit 1 means an incorrect count or malformed reply. Exit 2 means a usage or input error. Distinguish supplied example replies from measured model output. Check for runtime truncation before attributing a difference to caching.

When comparing two runs, ask for the saved input and raw reply from each. Run
`node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" compare ROWS SEED PROMPT_A ANSWER_A PROMPT_B ANSWER_B`.
Report both observed counts and the expected count. Exit 2 means the inputs could not be compared. Matching prompt files verify the archived text only. Ask before writing files or starting either model.

For a suspected missing prompt tail, generate the separate retrieval fixture with
`node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" tail-prompt ROWS SEED`.
Archive the exact input. Grade each raw reply using
`node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" tail-grade ROWS SEED PROMPT.txt ANSWER.txt`.
Report expected and observed references, digest and model package. A mismatch establishes a failed recall trial only.

For position-specific recall, use `node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" row-prompt ROWS SEED ROW`.
Keep the seed and row count fixed. Start a fresh trial for each requested position.
Grade its own archived prompt with `node "${CLAUDE_SKILL_DIR}/tool/bin/context-count.js" row-grade ROWS SEED ROW PROMPT.txt ANSWER.txt`.
Report the one-based row, prompt digest and outcome per trial.
