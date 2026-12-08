import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
function run(mode, row, ...files) {
  return spawnSync(process.execPath, ['bin/context-count.js', mode, '32', 'demo', row, ...files],
    { cwd, encoding: 'utf8' });
}

test('position changes only the instruction', () => {
  const expected = readFileSync(new URL('../examples/row16-prompt.txt', import.meta.url), 'utf8');
  for (const row of ['1', '16', '32']) {
    const result = run('row-prompt', row);
    assert.equal(result.status, 0);
    assert.equal(result.stdout.split('\n')[0], `Reply with the ref of record ${row} as exactly 12 lowercase hex characters.`);
    assert.equal(result.stdout.slice(result.stdout.indexOf('\n')), expected.slice(expected.indexOf('\n')));
  }
});
for (const [name, status] of [['row16-correct', 0], ['tail-correct', 1], ['missed', 1]]) {
  test('middle-row grade with ' + name, () => {
    const result = run('row-grade', '16', 'examples/row16-prompt.txt', 'examples/' + name + '.txt');
    assert.equal(result.status, status);
    const data = JSON.parse(result.stdout);
    assert.equal(data.expected, '6e6cb5ae8681');
    assert.equal(data.targetRow, 16);
    assert.equal(data.match, status === 0);
  });
}
test('rejects a prompt for a different row', () => {
  assert.equal(run('row-grade', '1', 'examples/row16-prompt.txt', 'examples/row16-correct.txt').status, 2);
});
test('rejects out of range and ambiguous indices', () => {
  for (const row of ['0', '01', '33', '1.5']) assert.equal(run('row-prompt', row).status, 2);
});
