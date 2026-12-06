import assert from 'node:assert/strict';
import test from 'node:test';
import { checkDraft } from '../src/draft.js';

const table = observations => ({ expectedTurns: ['a', 'b', 'c'], observations });
test('preserves zero and missing evidence together in plan order', () => {
  assert.deepEqual(checkDraft(table([{turn: 'b', draft_n: 0}, {turn: 'a', draft_n: 2}])),
    { zero: ['b'], unknown: ['c'], positive: [{turn: 'a', draft_n: 2}] });
});
test('explicit null and absent observations stay unknown', () => {
  assert.deepEqual(checkDraft(table([{turn: 'c', draft_n: null}])).unknown, ['a', 'b', 'c']);
});
for (const bad of [null, {}, table([{}]), table([{turn:'x', draft_n:2}]),
  table([{turn:'a', draft_n:0},{turn:'a', draft_n:1}]),
  {expectedTurns:['a','a'], observations:[]}, {expectedTurns:[], observations:[]}]) {
  test('rejects invalid table ' + JSON.stringify(bad), () => assert.throws(() => checkDraft(bad)));
}
for (const value of [-1, 1.5, '0', undefined, Number.MAX_SAFE_INTEGER + 1]) {
  test('rejects invalid counter ' + value, () =>
    assert.throws(() => checkDraft(table([{turn:'a', draft_n:value}]))));
}
