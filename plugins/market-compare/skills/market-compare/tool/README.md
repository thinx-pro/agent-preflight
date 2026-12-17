# Market Compare

Find the plugins your workflow would lose when switching marketplace catalogs.

![Node 18+](https://img.shields.io/badge/node-18%2B-green) ![MIT](https://img.shields.io/badge/license-MIT-blue)

```json
{"baselineCount":2,"targetCount":2,"shared":["notes"],"baselineOnly":["calendar"],"targetOnly":["build"],"missingRequired":["calendar"]}
```

## Why

The OpenAI plugin collection publishes a default catalog and a separate API-key catalog. Check the names your workflow needs before switching. [Upstream marketplace documentation](https://github.com/openai/plugins#plugins)

## Quick start

From this tool directory with Node 18 or later, run the synthetic two-catalog example.

```sh
node bin/market-compare.js examples/default.json examples/api.json notes calendar
```

The output above shows that the target still lists notes. The missing calendar requirement sets exit code 1. Run the same command with only notes for a passing check.

## Using a local checkout

From this tool directory, point both arguments at files from the same checkout.

```sh
node bin/market-compare.js "$PLUGINS_CHECKOUT/.agents/plugins/marketplace.json" "$PLUGINS_CHECKOUT/.agents/plugins/api_marketplace.json" superpowers
```

## How it works

Each manifest supplies a plugins array with a unique name per entry. Names match exactly, including case. Output lists shared names and names specific to each side in sorted order. Optional trailing names are requirements for the second manifest. With no requirements, any valid comparison exits 0. Malformed inputs exit 2.

## Limits and roadmap

A listing establishes catalog membership only. Product policies, authentication, installed versions and runtime access require separate checks. A future extension could compare per-entry product policies. Run the tests with `npm test`.

## License

MIT.
