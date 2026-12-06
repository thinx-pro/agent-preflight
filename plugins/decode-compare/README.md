# decode-compare

Check per-turn MTP draft counts or compare output lengths, generation times and token rates for two runs of the same prompt. [Usage and examples](skills/decode-compare/tool/README.md).

Install the skill in Claude Code, then give it paths to the baseline and candidate text files. It reads the reported measurements offline using Node 18 or later. The result shows how many additional tokens were generated and how the generation times differed. The included pair reproduces observations from a public single-prompt comparison.

```text
/plugin install decode-compare --marketplace thinx-pro/agent-preflight
```

For a table of same-machine settings, use `--phases` to shortlist configurations by prompt processing and generation throughput. The bundled RX 7800 XT example retains two of four offload settings.

Use `--wait-budget 5 examples/a6000-ttft.json` from the tool directory to find the longest tested prompt that produced a first token within five seconds on every recorded attempt. The included community table returns 17K.
