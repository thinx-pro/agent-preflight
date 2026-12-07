import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const local = p => fileURLToPath(new URL(p, import.meta.url));
function run(mode, seed, ...files) {
  return spawnSync(process.execPath, [local('../bin/context-count.js'), mode, '32', seed,
    ...files.map(name => local('../examples/' + name))], {encoding: 'utf8'});
}
test('tail prompt ends with the independently pinned reference', () => {
  const result = run('tail-prompt', 'demo');
  assert.equal(result.status, 0);
  assert.equal(result.stdout, readFileSync(local('../examples/tail-prompt.txt'), 'utf8'));
  assert.match(result.stdout, /record 32 \| label dune \| ref 389c97b3a65e\n$/);
});
for (const [file, observed] of [['tail-correct.txt','389c97b3a65e'], ['tail-previous.txt','7a86d19b6c75'], ['correct.txt',null]]) {
  test('grades ' + file, () => {
    const result = run('tail-grade', 'demo', 'tail-prompt.txt', file);
    assert.equal(result.status, file === 'tail-correct.txt' ? 0 : 1);
    assert.equal(JSON.parse(result.stdout).observed, observed);
  });
}
test('rejects an archived prompt from another seed', () => {
  assert.equal(run('tail-grade', 'other', 'tail-prompt.txt', 'tail-correct.txt').status, 2);
});
