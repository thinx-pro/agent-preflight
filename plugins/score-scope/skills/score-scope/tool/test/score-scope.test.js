import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { summarize } from '../bin/score-scope.js';

const fixture = name => JSON.parse(fs.readFileSync(new URL('../examples/' + name + '.json', import.meta.url)));
test('same denominator for both means, with all exclusion reasons retained', () => {
  const result = summarize(fixture('mixed'));
  assert.deepEqual(result, { submitted: 3, denominator: 1, means: { baseline: 0.5, candidate: 0.75 },
    included: ['format'], excluded: [
      { id: 'repair', reasons: ['candidate: reference seen', 'different network policies'] },
      { id: 'review', reasons: ['baseline: reference unknown', 'candidate: missing run'] }
    ] });
});
test('two included cases receive equal weights', () => {
  const [a] = fixture('clean');
  const b = structuredClone(a);
  b.id = 'second';
  b.baseline.score = 0;
  b.candidate.score = 1;
  assert.deepEqual(summarize([a,b]).means, {baseline: 0.25, candidate: 0.875});
});
test('unknown on both sides never establishes network parity', () => {
  const [a] = fixture('clean');
  delete a.candidate.network;
  a.baseline.network = 'unknown';
  assert.deepEqual(summarize([a]).means, {baseline: null, candidate: null});
  assert.equal(summarize([a]).excluded[0].reasons.length, 2);
});
test('bad or duplicate case IDs cannot change weights', () => {
  const [a] = fixture('clean');
  for (const cases of [[], {}, [a,a], [{id:' '}], [{id:' x'}]]) assert.throws(() => summarize(cases));
});
test('malformed evidence is an input error even in an excluded case', () => {
  for (const field of [{score:-1},{score:1.1},{score:'1'},{network:'other'},{reference:false}]) {
    const [a] = fixture('clean');
    Object.assign(a.baseline,field);
    a.candidate = null;
    assert.throws(() => summarize([a]));
  }
});
