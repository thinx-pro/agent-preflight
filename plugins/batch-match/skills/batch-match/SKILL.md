---
name: batch-match
description: Which OpenAI or Claude batch requests failed, expired, or went missing? Match saved results to request IDs and locate duplicate receipts.
---

Use the original request JSONL and every result or error file the user identifies for the same batch. Run the following command with their file paths.

```sh
node "${CLAUDE_SKILL_DIR}/tool/bin/batch-match.js" REQUESTS.jsonl OUTPUT.jsonl ERRORS.jsonl
```

Omit the last argument when there is no separate error file. Report the matched, failed, missing and duplicate request counts, and the unexpected result row count. For exceptions, give the ID and the file and line using the caller's result-file order. Exit 1 carries a valid report with discrepancies. Exit 2 means the files could not be reconciled. Keep prompt and response bodies private. A successful HTTP receipt still needs application-level acceptance. Ask before resubmitting requests or writing results to another system.

For Claude Message Batches use the original create-request JSON body with its `requests` array and the result JSONL from that batch. Use this invocation:

```sh
node "${CLAUDE_SKILL_DIR}/tool/bin/batch-match.js" --anthropic REQUEST_BODY.json RESULTS.jsonl
```

Give the native result type for each discrepancy (errored, canceled, or expired) when present. Request indices in this mode start at zero. Duplicate receipts retain every reported type and location.
