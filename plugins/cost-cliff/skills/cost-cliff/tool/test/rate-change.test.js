import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compareRates } from '../src/rate-change.js';

const example = () => JSON.parse(fs.readFileSync(new URL('../examples/repriced.json', import.meta.url)));
test('reprices disjoint buckets and preserves a cheaper cache rate', () => {
  const r = compareRates(example());
  assert.equal(r.beforeUsd, 2.4);
  assert.ok(Math.abs(r.afterUsd - 3.1) < 1e-12);
  assert.equal(r.breakdown[0].tokens, 600000);
  assert.equal(r.breakdown[1].deltaUsd, -0.1);
});
test('zero rates, free workloads and fully cached input', () => {
  const p = example();
  p.usage.cachedInput = p.usage.totalInput;
  p.after = { uncachedInput: 0, cachedInput: 0, output: 0 };
  assert.equal(compareRates(p).deltaUsd, -1.5);
  p.usage = { totalInput: 0, cachedInput: 0, output: 0 };
  assert.equal(compareRates(p).deltaUsd, 0);
});
for (const [name, edit] of [
  ['cache exceeds input', p => { p.usage.totalInput = 0; }],
  ['fractional tokens', p => { p.usage.output = 0.1; }],
  ['unsafe integer', p => { p.usage.output = 2 ** 53; }],
  ['missing rate', p => { delete p.before.output; }],
  ['extra unpriced class', p => { p.usage.storage = 3; }],
  ['negative rate', p => { p.before.output = -1; }],
  ['overflow', p => { p.usage.output = 2e6; p.after.output = Number.MAX_VALUE; }],
  ['missing scope', p => { p.scope = ' '; }],
]) {
  test('rejects ' + name, () => { const p = example(); edit(p); assert.throws(() => compareRates(p)); });
}
