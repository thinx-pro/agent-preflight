#!/usr/bin/env node
import { reconcile } from '../src/reconcile.js';

const usage = `Usage: node bin/batch-match.js REQUESTS.jsonl RESULTS.jsonl [MORE_RESULTS.jsonl ...]
       node bin/batch-match.js --anthropic REQUEST_BODY.json RESULTS.jsonl [MORE_RESULTS.jsonl ...]`;
const args = process.argv.slice(2);
const anthropic = args[0] === '--anthropic';
if (anthropic) args.shift();
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else if (args.length < 2) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    const report = await reconcile(args[0], args.slice(1), { anthropic });
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.complete ? 0 : 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
