import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { comparePhases } from '../src/phases.js';

const table = JSON.parse(readFileSync(new URL('../examples/rx7800xt.json', import.meta.url)));
test('public trade-off and verifiable dominance witnesses', () => {
  assert.deepEqual(comparePhases(table).shortlist, ['5', '6']);
  assert.deepEqual(comparePhases(table).results.map(row => row.dominatedBy), [null, null, '6', '6']);
});
test('identical pairs survive while one strict improvement suffices', () => {
  for (const improved of ['prefill', 'decode']) {
    const row = table.rows[0];
    const rows = [row, {...row, setting:'tie'}, {...row, setting:'lower', [improved]:1}];
    assert.deepEqual(comparePhases({...table, rows}).shortlist, ['5', 'tie']);
  }
});
for (const [key, value] of Object.entries({setup:' ', promptTokens:0, generationTokens:1.5, rows:[table.rows[0]]})) {
  test('rejects invalid ' + key, () => assert.throws(() => comparePhases({...table, [key]:value})));
}
for (const [key, value] of Object.entries({setting:' 5 ', prefill:null, decode:'38'})) {
  test('rejects malformed row ' + key, () => assert.throws(() => comparePhases({...table,
    rows:[table.rows[0], {...table.rows[1], [key]:value}]})));
}
