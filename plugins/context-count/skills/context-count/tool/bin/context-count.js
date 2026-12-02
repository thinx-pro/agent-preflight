#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const usage = 'context-count prompt ROWS SEED | context-count grade ROWS SEED ANSWER.txt';
const labels = ['amber', 'birch', 'coral', 'dune', 'elm', 'flint', 'gold', 'hazel'];

function fixture(rows, seed) {
  const lines = ['Count every record whose label is amber. Reply with the count as one decimal integer.'];
  let expected = 0;
  for (let i = 1; i <= rows; i++) {
    const digest = createHash('sha256').update(seed + ':' + i).digest();
    const label = labels[digest[0] % labels.length];
    if (label === 'amber') expected++;
    lines.push('record ' + i + ' | label ' + label + ' | ref ' + digest.subarray(1, 7).toString('hex'));
  }
  lines.push('How many records have label amber?');
  return { prompt: lines.join('\n') + '\n', expected };
}

function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage);
    return 0;
  }
  const [mode, size, seed, file] = args;
  if (!((mode === 'grade' && args.length === 4) || (mode === 'prompt' && args.length === 3)) ||
      !/^[1-9]\d{0,5}$/.test(size) || Number(size) > 100000 ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(seed)) throw Error(usage);
  const { prompt, expected } = fixture(Number(size), seed);
  if (mode === 'prompt') {
    process.stdout.write(prompt);
    return 0;
  }
  const answer = readFileSync(file, 'utf8').trim();
  const valid = /^(0|[1-9]\d*)$/.test(answer) && Number.isSafeInteger(Number(answer));
  const match = valid && Number(answer) === expected;
  console.log(JSON.stringify({
    rows: Number(size), seed, promptSha256: createHash('sha256').update(prompt).digest('hex'),
    expected, observed: valid ? Number(answer) : null, match
  }));
  return match ? 0 : 1;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
