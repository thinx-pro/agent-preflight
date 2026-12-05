import test from 'node:test';
import assert from 'node:assert/strict';
import { compareWait } from '../src/wait-budget.js';

const row = (tokens, samples) => ({tokens, samples});
const compare = (rows, budget = 5) => compareWait({setup: 'fixed', rows}, budget);

test('preserves gaps, sorts observations and includes exact boundary', () => {
  const result = compare([row(300, [5]), row(100, [0, 2]), row(200, [2, 6])]);
  assert.deepEqual(result.results.map(r => r.withinBudget), [true, false, true]);
  assert.equal(result.largestPassingTokens, 300);
});
test('one failed repeat disqualifies a depth and keeps its reason', () => {
  const result = compare([row(100, [2, {failed: 'oom'}]), row(200, [{failed:'timeout'}])]);
  assert.equal(result.largestPassingTokens, null);
  assert.deepEqual(result.results[0], {tokens:100, attempts:2, slowestSeconds:2, failures:['oom'], withinBudget:false});
  assert.equal(result.results[1].slowestSeconds, null);
});
for (const [name, rows] of Object.entries({
  empty: [], duplicate: [row(1,[1]), row(1,[2])], fractional: [row(1.5,[1])],
  absent: [row(1,[])], negative: [row(1,[-1])], numericString: [row(1,['2'])],
  missing: [row(1,[null])], ambiguous: [row(1,[{failed:'timeout', seconds:1}])]
})) test('rejects ' + name, () => assert.throws(() => compare(rows)));
test('validates budget and setup', () => {
  for (const b of [0,-1,Infinity,NaN]) assert.throws(() => compare([row(1,[2])], b));
  assert.throws(() => compareWait({setup:' ', rows:[row(1,[2])]}, 5));
});
