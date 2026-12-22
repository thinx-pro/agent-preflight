import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRecovery } from '../src/recovery.js';

const valid = {outcome: 'valid', clientDispatches: 1, receipt: 'committed'};
const failed = {outcome: 'schema_failed', clientDispatches: 0, receipt: 'absent'};
const check = (...attempts) => checkRecovery({attempts});
for (const outcome of ['schema_failed', 'truncated', 'interrupted', 'refused']) {
  test(outcome + ' followed by a dispatch', () => {
    assert.deepEqual(check({...failed, outcome, clientDispatches: 1}).findings,
      [{attempt: 1, issue: 'dispatched_after_failure'}]);
  });
}
test('confirmed absent before retry', () => assert.deepEqual(check(failed, valid),
  {attempts: 2, lastReceipt: 'committed', findings: []}));
test('retry while unresolved and retry after commit', () => {
  assert.deepEqual(check({...failed, receipt: 'unknown'}, valid, valid).findings,
    [{attempt: 2, issue: 'retried_without_confirmation'}, {attempt: 3, issue: 'retried_after_commit'}]);
});
test('stopped with unknown receipt', () => assert.deepEqual(check({...failed, receipt: 'unknown'}),
  {attempts: 1, lastReceipt: 'unknown', findings: []}));
test('malformed evidence', () => {
  for (const bad of [null, {}, {...valid, outcome: 'typo'}, {...valid, receipt: null},
    {...valid, clientDispatches: -1}, {...valid, clientDispatches: 0.1}]) {
    assert.throws(() => check(bad), /Invalid/);
  }
  assert.throws(() => check(), /nonempty/);
});
