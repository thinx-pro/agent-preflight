#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { compare } from '../src/compare.js';

const usage = 'Usage: node bin/market-compare.js BASELINE.json TARGET.json [REQUIRED_NAME ...]';
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else {
  try {
    if (args.length < 2) throw new Error(usage);
    const [baseline, target, ...required] = args;
    if (required.some(name => !name || name !== name.trim())) throw new Error('Invalid required name');
    const read = file => JSON.parse(readFileSync(file, 'utf8'));
    const report = compare(read(baseline), read(target), required);
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.missingRequired.length ? 1 : 0;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
