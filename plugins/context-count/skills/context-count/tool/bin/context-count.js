#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const usage = 'context-count prompt ROWS SEED | context-count grade ROWS SEED ANSWER.txt | context-count compare ROWS SEED PROMPT_A ANSWER_A PROMPT_B ANSWER_B';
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

function score(file, expected) {
  const answer = readFileSync(file, 'utf8').trim();
  const valid = /^(0|[1-9]\d*)$/.test(answer) && Number.isSafeInteger(Number(answer));
  const observed = valid ? Number(answer) : null;
  return { observed, match: observed === expected };
}

function compare(files, prompt, expected, rows, seed) {
  const bytes = Buffer.from(prompt);
  for (const index of [0, 2]) {
    if (!readFileSync(files[index]).equals(bytes)) {
      throw Error('Saved prompt ' + (index === 0 ? 'A' : 'B') + ' differs from the generated fixture');
    }
  }
  const a = score(files[1], expected);
  const b = score(files[3], expected);
  console.log(JSON.stringify({ rows, seed, promptSha256: createHash('sha256').update(bytes).digest('hex'),
    expected, a, b }));
  return a.match && b.match ? 0 : 1;
}

function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage);
    return 0;
  }
  const [mode, size, seed, file] = args;
  if (!((mode === 'compare' && args.length === 7) || (mode === 'grade' && args.length === 4) || (mode === 'prompt' && args.length === 3)) ||
      !/^[1-9]\d{0,5}$/.test(size) || Number(size) > 100000 ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(seed)) throw Error(usage);
  const { prompt, expected } = fixture(Number(size), seed);
  if (mode === 'compare') return compare(args.slice(3), prompt, expected, Number(size), seed);
  if (mode === 'prompt') {
    process.stdout.write(prompt);
    return 0;
  }
  const { observed, match } = score(file, expected);
  console.log(JSON.stringify({
    rows: Number(size), seed, promptSha256: createHash('sha256').update(prompt).digest('hex'),
    expected, observed, match
  }));
  return match ? 0 : 1;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
