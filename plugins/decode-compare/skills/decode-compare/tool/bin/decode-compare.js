#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { compare, parseSummary } from '../src/compare.js';

import { comparePhases } from '../src/phases.js';

const paths = process.argv.slice(2);
const usage = 'Usage: node bin/decode-compare.js BASELINE.txt CANDIDATE.txt\n       node bin/decode-compare.js --phases TABLE.json';
if (paths.length === 1 && paths[0] === '--help') {
  console.log(usage);
} else if (paths[0] === '--phases') {
  try {
    if (paths.length !== 2) throw Error(usage);
    const table = JSON.parse(readFileSync(paths[1], 'utf8'));
    console.log(JSON.stringify(comparePhases(table), null, 2));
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
