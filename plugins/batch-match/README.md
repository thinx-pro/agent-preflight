# batch-match

Match each saved batch response to its original request using its exact ID. Give the skill a request manifest and the output and error files from the same batch. It reports missing requests, failures, duplicate receipts and unexpected results with their source line numbers. It runs locally with Node.js 18 or newer.

```text
/plugin install batch-match --marketplace thinx-pro/agent-preflight
```

Try the four-request examples for OpenAI Batch or Claude Message Batches. For Claude, the skill accepts the original request body and links each successful, errored, canceled, or expired result to its input. [Examples and usage](skills/batch-match/tool/README.md)
