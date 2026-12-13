import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { compareEffort } from '../src/paired-tasks.js';
const plan = () => JSON.parse(fs.readFileSync(new URL('../examples/effort-pairs.json', import.meta.url)));
test('opposing changes survive an aggregate tie and reordered runs', () => {
  const report = compareEffort(plan());
  assert.deepEqual(report.tasks.map(t => [t.outcome, t.spendDeltaCents, t.reworkDeltaMinutes]),
    [['gained', 50, -2], ['lost', 50, -2]]);
  assert.equal(report.acceptedDelta, 0);
  assert.equal(report.spendDeltaCents, 100);
  assert.equal(report.centsPerAdditionalAccepted, null);
});
test('incremental cost includes spend on unchanged outcomes', () => {
  const p = plan();
  p.tasks[1].runs[0].accepted = true;
  assert.equal(compareEffort(p).centsPerAdditionalAccepted, 100);
  assert.equal(compareEffort(p).tasks[1].outcome, 'both-passed');
});
test('negative net acceptance has no incremental unit cost', () => {
  const p = plan();
  p.tasks[0].runs[0].accepted = false;
  assert.equal(compareEffort(p).tasks[0].outcome, 'both-failed');
  assert.equal(compareEffort(p).acceptedDelta, -1);
  assert.equal(compareEffort(p).centsPerAdditionalAccepted, null);
});
test('missing candidate evidence fails validation', () => {
  const p = plan();
  p.tasks[0].runs.pop();
  assert.throws(() => compareEffort(p), /expected two runs/);
});
