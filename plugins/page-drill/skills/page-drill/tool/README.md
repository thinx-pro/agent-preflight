# page-drill

Find out whether your pagination client silently drops the last page after a temporary HTTP error.

![Node 18+](https://img.shields.io/badge/node-18%2B-green) ![MIT](https://img.shields.io/badge/license-MIT-blue)

```console
$ node bin/page-drill.js grade examples/partial.json
{"pass":false,"rows":6,"missing":["G"],"unexpected":[],"duplicates":[]}
```

## Why

A client can pass on sample data and truncate a production export. TwinEnv-Bench describes a transient pagination failure. This small synthetic fixture lets you exercise your own retry loop locally. [TwinEnv-Bench](https://github.com/TraceLite-AI/TwinEnv-Bench)

## Quick start

From this tool directory with Node 18 or later:

1. Run `node bin/page-drill.js serve clean`. Point your client at the printed loopback URL. Follow each relative `next` link until null. Save the collected `items` as one JSON array and stop the server with Ctrl-C.
2. Run `node bin/page-drill.js grade export.json` against that file. The baseline should report seven rows and pass.
3. Restart with `node bin/page-drill.js serve retry`, repeat with the new URL and a fresh output file, then grade that file. The first GET of page 3 returns HTTP 503 with Retry-After 0. A retry gets the final row. Stop the server after each client run.

For a saved passing example use `node bin/page-drill.js grade examples/complete.json`. Run `node --test` for the paired HTTP demonstration.

## How it works

The endpoint serves three pages of synthetic records with IDs A through G. Each server process has its own one-shot fault. Start a fresh process per client. The grader independently checks the export for missing, unexpected and duplicate IDs, regardless of order. Exit codes are 0 for a matching export, 1 for a mismatch and 2 for an input error.

## Limits and roadmap

This checks final ID membership. It cannot establish how the client obtained the rows or validate other fields. The fixture exercises one transient failure. Cursor expiration and persistent outages would require separate scenarios.

## License

MIT
