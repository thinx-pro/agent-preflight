---
name: toolcall-smoke
description: Run a 20-case smoke test of structured tool calling against a local model behind any OpenAI-compatible server (Ollama, llama.cpp, LM Studio, vLLM, MLX), and diagnose failures such as tool calls leaking into the text, bad JSON arguments or ignored tool_choice. Use to check failed write dispatches and unconfirmed retries in a saved host trace. Use before wiring a local model into an agent, after changing a model, chat template or server version, or when an agent on a local model "doesn't call tools".
---

# toolcall-smoke

`${CLAUDE_SKILL_DIR}` below is the folder that contains this SKILL.md; if it was not substituted, use that path. Needs Node 18+. It only talks to the endpoint you point it at.

## Replay a saved response

When the user has a completed Chat Completions response for a built-in case, run
`node "${CLAUDE_SKILL_DIR}/tool/bin/toolcall-smoke.js" replay CASE FILE`.
Use the case matching the submitted request. Report status, structured call count and finish reason. A reasoning tag can explain a NO_CALL observation but cannot establish parser failure. Keep the response text private. Ask before contacting a server.

## Run

```bash
node "${CLAUDE_SKILL_DIR}/tool/bin/toolcall-smoke.js" --base-url http://localhost:11434/v1 --model <model-id>
```

- Without `--base-url` it uses `$OPENAI_BASE_URL`, else Ollama's default `http://localhost:11434/v1`. A bare `host:port` gets `/v1` appended.
- Without `--model` it uses the first model the server lists.
- `--repeat 3` for flaky models, `--extra '{"chat_template_kwargs":{"enable_thinking":false}}'` to pass server-specific fields, `--md report.md`, `--json`, `--list` (cases).

Point it only at a local server or one the user names. Don't send it to a paid hosted API unless the user asks; it makes 20+ requests.

## Report

1. Pass rate and the status counts.
2. Failures grouped by status. The important ones:
   - `LEAK`: the call came back as text in `message.content` — usually a chat template or server tool-parser problem, not the model.
   - `NO_TOOLS`: the server ignored `tools` entirely (for llama.cpp, often a missing `--jinja`).
   - `BAD_JSON` / `BAD_ARGS`: the model's arguments don't parse or break the schema.
3. The server-specific fix hints the tool prints, quoted as given.

## Measure host concurrency offline

When asked whether calls actually ran in parallel, use a saved host timeline:
`node "${CLAUDE_SKILL_DIR}/tool/bin/toolcall-smoke.js" timeline <file>`.
Report the span, busy time, overlap and peak concurrency. Ask for start and end
timestamps from one host clock if the user only has model response messages.

When checking prerequisite order, ask for an independently specified dependency
plan and a saved trace on one host clock. Run
`node "${CLAUDE_SKILL_DIR}/tool/bin/toolcall-smoke.js" order PLAN TRACE`.
Report the predecessor, successor and milliseconds early for each violation.
Exit 2 means the inputs could not be evaluated. Timing alone cannot verify success.

## Check a failed write and its retries

For a normalized trace of one logical write, run
`node "${CLAUDE_SKILL_DIR}/tool/bin/toolcall-smoke.js" recovery FILE`.
Use the receipt known before each retry. Report findings by attempt and the final
receipt separately. Ask for target-side evidence if the receipt is unknown.
This command only reads the supplied file. A replay result does not authorize
reissuing a write.
