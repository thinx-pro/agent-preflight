#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {render, compare} from '../src/render.js';

const usage = 'Usage: node bin/prompt-fill.js TEMPLATE.txt VARIABLES.json [--check ARCHIVED.txt]';
const args = process.argv.slice(2);

function readText(path) {
  const bytes = readFileSync(path);
  return new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes);
}

try {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage);
  } else {
    if (!(args.length === 2 || (args.length === 4 && args[2] === '--check'))) throw new Error(usage);
    const json = readText(args[1]);
    let variables;
    try { variables = JSON.parse(json); }
    catch { throw new Error('Invalid variables JSON.'); }
    const output = render(readText(args[0]), variables);
    if (args.length === 2) {
      process.stdout.write(output);
    } else {
      const report = compare(Buffer.from(output), readFileSync(args[3]));
      console.log(JSON.stringify(report));
      process.exitCode = report.match ? 0 : 1;
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
