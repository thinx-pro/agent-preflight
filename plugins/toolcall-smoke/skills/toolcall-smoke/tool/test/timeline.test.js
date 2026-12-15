import assert from 'node:assert/strict';
import test from 'node:test';
import { timeline } from '../src/timeline.js';

function measure(ranges) {
  return timeline({ calls: ranges.map(([startMs, endMs], i) => ({ id: String(i), startMs, endMs })) });
}
test('nested triple overlap counts each wall millisecond once, in any order', () => {
  assert.deepEqual(measure([[3,8],[2,9],[0,12],[14,15]]), {
    executions: 4, spanMs: 15, busyMs: 13, idleMs: 2, overlapMs: 7, peakConcurrent: 3
  });
});
test('touching and instantaneous calls add no overlap', () => {
  assert.equal(measure([[3,6],[0,3],[2,2]]).peakConcurrent, 1);
  assert.equal(measure([[3,3]]).peakConcurrent, 0);
  assert.equal(measure([[0,5],[5,10]]).overlapMs, 0);
});
test('incomplete or ambiguous captures fail', () => {
  for (const trace of [null, {}, { calls: [] }, { calls: [null] },
    { calls: Array(2).fill({id:'x', startMs:0, endMs:1}) }]) {
    assert.throws(() => timeline(trace));
  }
  for (const range of [[2,1],[-1,0],[1,1.5],[0,'2'],[0,2**53]]) {
    assert.throws(() => measure([range]));
  }
});

import { checkOrder } from '../src/timeline.js';
const trace = { calls: [
  { id: 'b', startMs: 5, endMs: 10 },
  { id: 'a', startMs: 0, endMs: 5 },
  { id: 'c', startMs: 4, endMs: 4 },
] };
const edge = (before, after) => ({ before, after });
const check = (...edges) => checkOrder(trace, { dependencies: edges });
test('allows a touching boundary and unconstrained calls', () => {
  assert.deepEqual(check(edge('a', 'b')), { checked: 1, violations: [] });
});
test('reports every unmet prerequisite, including an entirely reversed pair', () => {
  assert.deepEqual(check(edge('a', 'c'), edge('b', 'c')).violations, [
    { before: 'a', after: 'c', earlyMs: 1 }, { before: 'b', after: 'c', earlyMs: 6 },
  ]);
});
test('rejects incomplete, ambiguous and impossible plans', () => {
  for (const edges of [[], [null], [edge('a','unknown')], [edge('a','a')],
    [edge('a','b'),edge('a','b')], [edge('a','b'),edge('b','c'),edge('c','a')]]) {
    assert.throws(() => check(...edges));
  }
  assert.throws(() => checkOrder({ calls: [] }, {dependencies: [edge('a','b')]}));
});
