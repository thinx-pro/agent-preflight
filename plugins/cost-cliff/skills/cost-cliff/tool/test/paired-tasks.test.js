import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { summarizePairs } from '../src/paired-tasks.js';
const fixture = () => JSON.parse(fs.readFileSync(new URL('../examples/paired-tasks.json', import.meta.url)));
test('matches routes by name and retains failed run spend and time', () => {
  const { routes, taskCount } = summarizePairs(fixture());
  assert.equal(taskCount, 2);
  assert.deepEqual(routes.map(r => [r.spendCents, r.reworkMinutes, r.accepted, r.centsPerAccepted]),
    [[240, 6, 2, 120], [150, 10, 1, 150]]);
});
test('zero accepted leaves the unit cost undefined', () => {
  const data = fixture();
  data.tasks[1].runs[0].accepted = false;
  assert.equal(summarizePairs(data).routes[1].centsPerAccepted, null);
});
for (const [name, mutate] of Object.entries({
  'duplicate ID': d => d.tasks.push(d.tasks[0]),
  'missing criterion': d => delete d.tasks[0].criterion,
  'duplicate route': d => d.routes.reverse().fill('auto'),
  'missing pair': d => d.tasks[0].runs.pop(),
  'mismatched route': d => d.tasks[0].runs[0].route = 'unknown',
  'string verdict': d => d.tasks[0].runs[0].accepted = 'false',
  'missing spend': d => delete d.tasks[0].runs[0].spendCents,
  'negative time': d => d.tasks[0].runs[0].reworkMinutes = -1,
  'sum overflow': d => d.tasks[0].runs[0].spendCents = Number.MAX_SAFE_INTEGER,
})) {
  test('rejects ' + name, () => {
    const data = fixture();
    mutate(data);
    assert.throws(() => summarizePairs(data));
  });
}
