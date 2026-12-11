import test from 'node:test';
import assert from 'node:assert/strict';
import { checkFallback } from '../src/fallback.js';
const allowed = { provider: 'demo', account: 'work', billing: 'subscription' };
const plan = { caseId: 'demo', trigger: 'quota-exhausted', allowed };
const clean = { caseId: 'demo', trigger: plan.trigger, complete: true, terminal: 'completed', attempts: [allowed] };
test('matching route and separate revoked case', () => {
  for (const trigger of ['quota-exhausted', 'authorization-revoked']) {
    assert.equal(checkFallback({ ...plan, trigger }, { ...clean, trigger }).status, 'within-plan');
  }
});
test('checks all three dimensions on every retry including a failed run', () => {
  const changed = { provider: 'other', account: 'personal', billing: 'api-key' };
  assert.deepEqual(checkFallback(plan, { ...clean, terminal: 'failed', attempts: [allowed, changed, allowed] }).violations,
    [{ attempt: 2, fields: ['provider', 'account', 'billing'] }]);
});
test('stop-only blocks attempts including those followed by a stop', () => {
  const stopped = { ...clean, terminal: 'stopped' };
  assert.equal(checkFallback({ ...plan, allowed: null }, stopped).status, 'mismatch');
  assert.equal(checkFallback({ ...plan, allowed: null }, { ...stopped, attempts: [] }).status, 'within-plan');
});
for (const bad of [{ complete: false }, { caseId: 'other' }, { trigger: 'other' }, { attempts: [] },
  { attempts: [{}] }, { attempts: null }, { terminal: null }]) {
  test('reject inconsistent receipt ' + JSON.stringify(bad), () => assert.throws(() => checkFallback(plan, { ...clean, ...bad })));
}
test('requires an explicit plan', () => assert.throws(() => checkFallback({ ...plan, allowed: undefined }, clean)));
