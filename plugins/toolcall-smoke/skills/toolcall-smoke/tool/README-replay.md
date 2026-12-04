# toolcall-smoke · offline replay

Grade a saved Chat Completions response against a built-in tool-calling case, without starting a server.

![Node 18+](https://img.shields.io/badge/node-18%2B-green) ![License MIT](https://img.shields.io/badge/license-MIT-blue)

```json
{"case":"single","status":"NO_CALL","finish_reason":"stop","structured_calls":0,"reasoning_tagged_call":true}
```

## Why

A model can write a tagged call in its reasoning while a client receives zero structured calls. Replay preserves that distinction when investigating a saved incident. [Upstream report](https://github.com/ggml-org/llama.cpp/issues/31000)

## Quick start

From this tool directory, with Node 18 or newer:

```sh
node bin/toolcall-smoke.js replay single examples/reasoning.json
node bin/toolcall-smoke.js replay single examples/structured.json
```

Both examples are synthetic. The first exits 1 (missing call), the second exits 0 (Paris weather call). Use --list to see the available case IDs, and --help for live endpoint options.

## How it works

Choose the case whose request you sent. Replay applies the live grader to one finished, non-streaming assistant response. On NO_CALL it checks reasoning_content and reasoning for a closed tool_call tag containing JSON with an offered tool name and an arguments field. The indicator records matching syntax, including any quoted illustration. A match cannot establish intent or diagnose a parser. Replay omits reasoning and argument text. Exit 2 signals an invalid file or command.

## Scope and roadmap

The caller supplies the matching request context. Request identity, streaming captures, dispatch and downstream execution require separate evidence. Future support for other reasoning formats depends on reproducible captures.

MIT. See LICENSE.
