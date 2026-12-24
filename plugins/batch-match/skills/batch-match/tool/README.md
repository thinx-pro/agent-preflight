# batch-match

Find the request behind each batch result, even when the output arrives in a different order.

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

## Read the report

Pass the original request file followed by one or more result files for the same batch. Each nonblank JSONL line needs a string `custom_id`. Request IDs must be unique. In a result, supply either `response.status_code` or an `error` object. Other fields can be present. The example model and receipts are invented.

Requests retain their input order. Each receipt gives the one-based result-file argument number and physical line. One HTTP 2xx receipt is matched. A single error or other HTTP status is failed. Two or more receipts require review even if their contents agree. Unexpected rows have a separate list. Empty output files are valid. An unreadable file, malformed record or ambiguous request manifest exits 2 and produces no report.

## Scope and roadmap

The tool reads local files line by line and retains IDs and receipt locations in memory. Output includes identifiers. Request and response bodies stay out of the report. A match describes the transport result. Application acceptance, batch identity, and whether a retry is safe need separate evidence. Supply files from one batch, especially when IDs are reused. A future adapter would need an example export with a documented ID and outcome mapping.

Run the tests with `node --test`. MIT licensed.
