#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const sides = ['baseline', 'candidate'];

function inspect(run, side) {
  if (run == null) return [side + ': missing run'];
  if (typeof run !== 'object' || Array.isArray(run)) throw Error(side + ': expected a run object');
  const { score, network = 'unknown', reference = 'unknown' } = run;
  if (!Number.isFinite(score) || score < 0 || score > 1) throw Error(side + ': expected score in [0,1]');
  if (!['offline', 'unrestricted', 'unknown'].includes(network)) throw Error(side + ': invalid network');
  if (!['clear', 'seen', 'unknown'].includes(reference)) throw Error(side + ': invalid reference');
  const reasons = [];
  if (network === 'unknown') reasons.push(side + ': unknown network');
  if (reference !== 'clear') reasons.push(side + ': reference ' + reference);
  return reasons;
}

export function summarize(cases) {
  if (!Array.isArray(cases) || !cases.length) throw Error('Expected a nonempty case array');
  const ids = new Set();
  const included = [], excluded = [];
  const totals = { baseline: 0, candidate: 0 };
  for (const item of cases) {
    const id = item?.id;
    if (typeof id !== 'string' || !id.trim() || id !== id.trim() || ids.has(id)) {
      throw Error('Expected unique, trimmed case IDs');
    }
    ids.add(id);
    const reasons = sides.flatMap(side => inspect(item[side], side));
    const networks = sides.map(side => item[side]?.network);
    if (networks.every(n => n === 'offline' || n === 'unrestricted') && networks[0] !== networks[1]) {
      reasons.push('different network policies');
    }
    if (reasons.length) {
      excluded.push({ id, reasons });
      continue;
    }
    included.push(id);
    for (const side of sides) totals[side] += item[side].score;
  }
  const means = Object.fromEntries(sides.map(side => [side, included.length ? totals[side] / included.length : null]));
  return { submitted: cases.length, denominator: included.length, means, included, excluded };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log('score-scope CASES.json — compare normalized scores under matching recorded network and reference conditions.');
  } else {
    try {
      if (args.length !== 1) throw Error('Usage: score-scope CASES.json');
      const result = summarize(JSON.parse(fs.readFileSync(args[0], 'utf8')));
      console.log(JSON.stringify(result, null, 2));
      process.exitCode = result.excluded.length ? 1 : 0;
    } catch (err) {
      console.error(err.message);
      process.exitCode = 2;
    }
  }
}
