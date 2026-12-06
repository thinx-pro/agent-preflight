#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { compare, parseSummary } from '../src/compare.js';

import { comparePhases } from '../src/phases.js';

import { compareWait } from '../src/wait-budget.js';

import { checkDraft } from '../src/draft.js';

const paths = process.argv.slice(2);
const usage = 'Usage: node bin/decode-compare.js BASELINE.txt CANDIDATE.txt\n       node bin/decode-compare.js --phases TABLE.json\n       node bin/decode-compare.js --wait-budget SECONDS TABLE.json\n       node bin/decode-compare.js --draft-counts TABLE.json';
if (paths.length === 1 && paths[0] === '--help') {
  console.log(usage);
} else if (paths[0] === '--draft-counts') {
  try {
    if (paths.length !== 2) throw Error(usage);
    const report = checkDraft(JSON.parse(readFileSync(paths[1], 'utf8')));
    console.log(JSON.stringify(report, null, 2));
    if (report.unknown.length) process.exitCode = 2;
    else if (report.zero.length) process.exitCode = 1;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
} else if (paths[0] === '--phases' || paths[0] === '--wait-budget') {
  try {
    const waitMode = paths[0] === '--wait-budget';
    if (paths.length !== (waitMode ? 3 : 2)) throw Error(usage);
    const table = JSON.parse(readFileSync(paths.at(-1), 'utf8'));
    const report = waitMode ? compareWait(table, Number(paths[1])) : comparePhases(table);
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
} else {
  try {
    if (paths.length !== 2) throw Error(usage);
    const runs = paths.map(path => {
      try { return parseSummary(readFileSync(path, 'utf8')); }
      catch (error) { throw Error(path + ': ' + error.message); }
    });
    console.log(JSON.stringify(compare(...runs), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
