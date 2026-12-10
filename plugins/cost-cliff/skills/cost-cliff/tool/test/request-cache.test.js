import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { summarizePairs } from '../src/paired-tasks.js';

const fixture = () => JSON.parse(fs.readFileSync(new URL('../examples/cache-pairs.json', import.meta.url)));
test('weights by tokens and resets provider at each task boundary, including failed runs', () => {
  const [fixed, auto] = summarizePairs(fixture()).routes;
  assert.deepEqual(auto.cache, { requests: 4, providerSwitches: 2, inputTokens: 2000, cacheReadTokens: 200, readFraction: 0.1 });
  assert.equal(fixed.cache.readFraction, 0.8);
  assert.equal(fixed.cache.providerSwitches, 0);
  assert.equal(auto.centsPerAccepted, 150);
});
test('empty denominator is unknown', () => {
  const plan = fixture();
  for (const task of plan.tasks) for (const run of task.runs) run.requests = [{provider:'alpha',inputTokens:0,cacheReadTokens:0}];
  assert.equal(summarizePairs(plan).routes[0].cache.readFraction, null);
});
for (const [name, change] of [
  ['missing run coverage', run => delete run.requests],
  ['empty coverage', run => { run.requests = []; }],
  ['missing provider', run => delete run.requests[0].provider],
  ['unreported cache count', run => delete run.requests[0].cacheReadTokens],
  ['reads exceed input', run => { run.requests[0].cacheReadTokens = 101; }],
  ['negative count', run => { run.requests[0].cacheReadTokens = -1; }],
  ['fractional count', run => { run.requests[0].inputTokens = 10.5; }],
  ['overflow', run => { run.requests[0].inputTokens = Number.MAX_SAFE_INTEGER; }],
]) test('rejects ' + name, () => {
  const plan = fixture();
  change(plan.tasks[0].runs[0]);
  assert.throws(() => summarizePairs(plan));
});
