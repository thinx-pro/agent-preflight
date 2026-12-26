# batch-match

Match OpenAI or Claude batch results to the original requests and find the exact line behind each failure.

![offline](https://img.shields.io/badge/runs-offline-3f8f5a) ![license](https://img.shields.io/badge/license-MIT-blue)

The partial example produces this counts object. The full report includes each request ID and the line numbers of its receipts.

```json
{"matched":1,"failed":1,"missing":1,"duplicate":1,"unexpectedRows":1}
```

## Why

Joining two batch files by line number can attach a response to the wrong prompt. The Batch API uses a unique `custom_id` and can put failures in a separate file. [Batch API guide](https://developers.openai.com/api/docs/guides/batch)

## Quick start

From this tool directory, with Node.js 18 or newer, run the synthetic examples.

1. Reconcile a reversed output file. The four requests match and the command exits 0.
   ```sh
   node bin/batch-match.js examples/requests.jsonl examples/complete.jsonl
   ```
2. Include a separate error file. The command exits 1. Gold has two receipts, blue failed, green is missing, and violet belongs to no request.
   ```sh
   node bin/batch-match.js examples/requests.jsonl examples/partial.jsonl examples/errors.jsonl
   ```
3. For Claude Message Batches, pass the saved request **body** and the downloaded result JSONL. This example exits 1. Red succeeded, blue errored, green was canceled, and gold expired. Substitute `examples/claude-complete.jsonl` for the all-success control (exit 0).
   ```sh
   node bin/batch-match.js --anthropic examples/claude-requests.json examples/claude-mixed.jsonl
   ```

## Read the report

Pass the original request file followed by one or more result files for the same batch. Each nonblank JSONL line needs a string `custom_id`. Request IDs must be unique. In a result, supply either `response.status_code` or an `error` object. Other fields can be present. The example model and receipts are invented.

Requests retain their input order. Each receipt gives the one-based result-file argument number and physical line. One HTTP 2xx receipt is matched. A single error or other HTTP status is failed. Two or more receipts require review even if their contents agree. Unexpected rows have a separate list. Empty output files are valid. An unreadable file, malformed record or ambiguous request manifest exits 2 and produces no report.

## Scope and roadmap

In Claude mode the manifest is one JSON object containing the original `requests` array. The tool reads that body into memory, joins by `custom_id`, and reports the zero-based `requestIndex` plus the one-based receipt file and line. Each receipt retains its native `resultType`. Only one `succeeded` receipt counts as matched. Unknown tags and inconsistent payloads exit 2. The parser checks the outcome envelope. It does not validate every Messages API field. [Claude Message Batches guide](https://platform.claude.com/docs/en/build-with-claude/batch-processing)

JSONL files are streamed and the tool retains IDs and receipt locations in memory. Output includes identifiers. Request and response bodies stay out of the report. A match describes the provider outcome. Application acceptance, batch identity, and whether a retry is safe need separate evidence. Supply files from one batch, especially when IDs are reused. Business write-back verification would require independent application records.

Run the tests with `node --test`. MIT licensed.
