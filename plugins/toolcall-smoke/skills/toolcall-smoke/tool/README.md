# toolcall-smoke

**Does your local model actually produce structured tool calls through *your* server, or does the call end up as text in `message.content`?** One command, 20 small cases, about 10 seconds on a small model.

<!-- agent-preflight -->
> **Also a Claude Code skill.** `toolcall-smoke` is part of [agent-preflight](https://github.com/thinx-pro/agent-preflight), a collection of checks for coding agents: `/plugin marketplace add thinx-pro/agent-preflight` then `/plugin install toolcall-smoke@agent-preflight`, and ask Claude in plain words.

![node >=18](https://img.shields.io/badge/node-%3E%3D18-339933) ![zero dependencies](https://img.shields.io/badge/dependencies-0-blue) ![license MIT](https://img.shields.io/badge/license-MIT-green) ![version 0.1.4](https://img.shields.io/badge/version-0.1.4-lightgrey)

![toolcall-smoke run against Qwen3-1.7B on llama.cpp](assets/demo.png)

Works with anything that speaks the OpenAI `chat/completions` API: **Ollama, llama.cpp `llama-server`, LM Studio, vLLM, MLX servers, OpenRouter**, and others.

## Why

A new open-weight model drops, you pull it into Ollama or llama.cpp, point your agent at it, and… the agent just stops. A common reason: the server did not parse the model's tool call. The JSON lands in `message.content`, `tool_calls` is empty, and the agent loop treats it as a final answer. Nothing errors.

This keeps coming up on r/ollama and r/LocalLLaMA ("how do I check that a new model really calls tools?"). Function-calling benchmarks such as BFCL score the **model**. They don't test what is left after **your runtime's chat template and tool-call parser** have handled the output. toolcall-smoke tests that whole path, the one your agent actually depends on.

[Replay a saved response offline](README-replay.md) to grade a failure without contacting your server.

## Was a failed write retried safely?

From this tool directory, replay two synthetic traces of the same invoice write:

```sh
node bin/toolcall-smoke.js recovery examples/recovery-unsafe.json
node bin/toolcall-smoke.js recovery examples/recovery-reconciled.json
```

The first finds `dispatched_after_failure` on attempt 1 and
`retried_without_confirmation` on attempt 2. The second records zero dispatches
from the failed response and confirms the write was absent before retrying.

Supply ordered `attempts` for one non-idempotent logical write. Normalize the
terminal response to `valid` (complete and validated), `truncated`, `refused`,
`schema_failed` or `interrupted`. Count client write dispatches made from that
response. Record the target-side write status known **before the next attempt**
(or at capture end): `committed`, `absent` (confirmed by the target), or
`unknown`. A missing acknowledgement belongs in `unknown`. Include server-side
effects when determining that receipt.

Exit 1 flags a client dispatch from a failed response or a retry after a committed
or unresolved write. Exit 0 means neither pattern appears. Read `lastReceipt`
separately to see whether the final write was confirmed. Exit 2 indicates invalid
input. The checker reads a normalized trace offline. Capture completeness,
receipt provenance and retry authorization require independent evidence.

## Did the host execute calls in parallel?

From this tool directory, run the offline example with Node 18 or later:

```sh
node bin/toolcall-smoke.js timeline examples/timeline.json
```

The three synthetic executions span 175 ms. Tools occupy 145 ms, including
60 ms with two tools active. The remaining 30 ms is a gap between executions.

Supply a JSON object with a nonempty `calls` array. Give each execution
(including retries) a unique string `id`, plus integer `startMs` and `endMs`
on the same monotonic clock. Use actual host execution boundaries. Intervals
include the start and exclude the end. Zero-length intervals add no busy time.
`overlapMs` counts each millisecond with two or more active executions once.
`peakConcurrent` counts the largest number active for a positive duration.
A gap has no recorded cause. This summary cannot establish end-to-end speedup,
model latency, call success, or the completeness of a capture.

## Did a dependent call start too early?

Write a separate plan listing each required predecessor and successor by execution ID.
Run both synthetic examples from this tool directory:

```sh
node bin/toolcall-smoke.js order examples/order.json examples/early-summary.json
node bin/toolcall-smoke.js order examples/order.json examples/timeline.json
```

The first trace starts `summarize` 10 ms before `read-b` ends (exit 1).
The second satisfies both dependencies (exit 0), even though the two reads overlap.
Each listed predecessor must end at or before its successor starts. Unlisted pairs
are unconstrained. Use one host clock and distinct IDs for individual attempts.
Missing IDs, duplicate edges, cycles and invalid inputs exit 2. A passing result
only establishes the declared timing relations at the recorded precision.
Verify call success and artifact correctness separately.

## Quick start

```bash
# 1. start your server as usual (examples)
ollama serve                                   # → http://localhost:11434/v1
llama-server -hf ggml-org/Qwen3-1.7B-GGUF      # → http://localhost:8080/v1

# 2. run the smoke test
node bin/toolcall-smoke.js -u localhost:8080 -m <model>
```

`-m` is optional: by default the first model from `GET /models` is used. A bare `host:port` gets `/v1` appended. The exit code is `1` when the verdict is `LEAKING` or `NO_TOOLS`, so you can use it in CI or in a "new model" script.

## What it checks

| case | what it checks |
|---|---|
| `single` | one tool, one call |
| `select` / `many-tools` | picks the right tool out of 5 / out of 16 |
| `no-call` | answers directly when no tool fits (no spurious calls) |
| `integer` `enum` `boolean` | argument types: `15` not `"15"`, enum values, real booleans |
| `nested` `array` | nested objects and arrays of strings |
| `escaping` | quotes and newlines inside a string argument (catches literal `\n`) |
| `unicode` | non-ASCII arguments survive intact |
| `no-args` | a tool with no parameters (`"{}"`, not `""`) |
| `optional` | optional arguments used when asked |
| `parallel` | two calls in one turn (a single call is reported as `PARTIAL*` and still counts as a pass) |
| `after-result` | uses a tool result to answer instead of calling again |
| `chain` | second step of a multi-step task, after a tool result |
| `required` / `forced` | `tool_choice: "required"` and a named `tool_choice` are honoured |
| `system` | follows a system prompt that mandates tool use |
| `stream` | streaming: the call is reassembled correctly from SSE deltas |

Each response gets one status:

| status | meaning |
|---|---|
| `PASS` | structured `tool_calls` with the right tool and values |
| `LEAK` | the call came back as **text** in `content` (`<tool_call>`, `[TOOL_CALLS]`, bare JSON naming a tool, `name(...)`, …) |
| `BAD_JSON` | `tool_calls` present but `arguments` doesn't parse (including the "arguments repeated in every stream chunk" bug) |
| `BAD_ARGS` | parses, but breaks the schema: wrong type, missing required field, value outside the enum |
| `WRONG_VALUE` | schema-valid but wrong values, or the expected answer is missing |
| `WRONG_TOOL` / `NO_CALL` / `EXTRA_CALL` / `PARTIAL` / `ERROR` | as named |

It also flags things that break real agent loops without failing a case: tool calls with no `id`, `finish_reason` other than `"tool_calls"`, arguments sent as an object instead of a JSON string, double-encoded arguments.

The run ends with a verdict (`READY` / `USABLE` / `UNRELIABLE` / `LEAKING` / `NO_TOOLS`) and **server-specific fix hints**. The server is detected from `/api/version` (Ollama), `/props` (llama.cpp) or `/version` (vLLM). Example: the same model with `llama-server --no-jinja`:

![no-jinja failure](assets/nojinja.png)

## Real results (so far)

Measured on an M4 Pro Mac mini with llama.cpp b9770 and `ggml-org/Qwen3-1.7B-GGUF` (Q4_K_M), temperature 0:

| config | result | notes |
|---|---|---|
| default (`--jinja`), thinking on, `--max-tokens 2048` | 18/20 | [report](examples/qwen3-1.7b-llamacpp-think.md) |
| thinking off, `--repeat 3` | 54/60 | same 2 cases fail on every run: [report](examples/qwen3-1.7b-llamacpp-nothink.md) |
| `--no-jinja` | 0/3, then stopped | server refuses `tools`: `NO_TOOLS` |

Both failures are useful to know about before you wire up an agent:

- **`forced`**: with a named `tool_choice` (`{"type":"function","function":{"name":"get_time"}}`), this setup still called `get_weather`. Don't count on a named `tool_choice` being enforced here; check the tool name in your loop.
- **`escaping`**: with thinking off, the model wrote a literal backslash-n (the two characters `\` `n`) instead of a newline into `write_file.content`, on all 3 runs. That is the kind of bug that quietly corrupts files an agent writes.

These are results from one small model on one machine, not a leaderboard. Please open an issue with your `--md` report for other model, runtime and quant combinations.

## Options

```
-u, --base-url URL     default $OPENAI_BASE_URL or http://localhost:11434/v1
-m, --model NAME       default: first model from GET /models
-k, --api-key KEY      default $OPENAI_API_KEY (local servers usually need none)
    --only a,b / --skip a,b
    --repeat N         run each case N times (sampling noise, flaky parsers)
    --temperature T    default 0
    --max-tokens N     default 1024 (raise it for reasoning models)
    --extra JSON       merged into every request, e.g. '{"chat_template_kwargs":{"enable_thinking":false}}'
    --timeout S        per request, default 120
    --fail-under PCT   exit 1 below this pass rate
    --json / --md FILE / --raw / --list / --no-fail-fast
```

## How it works

- One plain `POST /chat/completions` per case, sent one at a time, with `tools`, an optional `tool_choice`, and `stream` for the streaming case. No SDK and no dependencies: Node's built-in `fetch`.
- Streaming responses are reassembled the way an agent loop has to do it: `content` is concatenated, and `tool_calls[i].function.arguments` is concatenated by `index`.
- Arguments are checked against each tool's JSON Schema (a small subset validator: `type`, `required`, `enum`, `properties`, `items`), then against a value check for that case.
- Leak detection strips `<think>…</think>` first, so a model *reasoning about* a tool isn't counted as a leak.
- If the first 3 requests fail with the same server error, the run stops instead of sending 17 more requests that would fail the same way.

## Limitations and roadmap

- Tested live only against **llama.cpp**. The Ollama, LM Studio and vLLM paths (leak shapes, fix hints, server detection) are covered by unit tests with mocked responses, not live runs. Reports from those servers are very welcome.
- 20 cases test plumbing, not intelligence. A `READY` model can still be bad at your task.
- Leak detection is pattern-based and may miss exotic formats. Use `--json --raw` to see the raw output.
- Planned: Anthropic `/v1/messages` mode, a few multi-turn agent-loop cases (5+ steps), a public results table built from submitted `--md` reports, and a `--compare` mode to diff two server configs.

## Development

```bash
npm test        # 24 tests, uses a built-in mock server; no model needed
```

## License

MIT
