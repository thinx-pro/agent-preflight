import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const path = name => fileURLToPath(new URL('../examples/' + name, import.meta.url));
const cli = fileURLToPath(new URL('../bin/context-count.js', import.meta.url));
const prompt = 'demo-prompt.txt';
const good = 'correct.txt';
const missed = 'missed.txt';
function compare(...files) {
  return spawnSync(process.execPath, [cli, 'compare', '32', 'demo', ...files.map(path)], {encoding:'utf8'});
}
for (const [first, second, code] of [[good, good, 0], [good, missed, 1], [missed, good, 1], [missed, missed, 1]]) {
  test('compare ' + first + ' and ' + second, () => {
    const result = compare(prompt, first, prompt, second);
    assert.equal(result.status, code);
    const { a, b, expected } = JSON.parse(result.stdout);
    assert.equal(expected, 6);
    assert.deepEqual(a, {observed: first === good ? 6 : 5, match: first === good});
    assert.deepEqual(b, {observed: second === good ? 6 : 5, match: second === good});
  });
}
for (const files of [[good,good,prompt,good], [prompt,good,good,good], [good,good,good,good], [prompt,good,prompt,'missing']]) {
  test('refuse invalid trial ' + files.join(' '), () => {
    const result = compare(...files);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  });
}
