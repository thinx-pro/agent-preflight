import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replay } from '../src/replay.js';

const fixture = name => JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)));
test('tagged reasoning remains a missing call without quoting private text', () => {
  const result = replay('single', fixture('reasoning'));
  assert.equal(result.status, 'NO_CALL');
  assert.equal(result.reasoning_tagged_call, true);
  assert.ok(!JSON.stringify(result).includes('Paris'));
});
test('delivered structured call passes', () => assert.equal(replay('single', fixture('structured')).status, 'PASS'));
test('prose and unknown tool do not count as a tagged call', () => {
  for (const reasoning of ['consider get_weather', '<tool_call>{"name":"unknown","arguments":{}}</tool_call>']) {
    const data = fixture('reasoning');
    data.choices[0].message.reasoning_content = reasoning;
    assert.equal(replay('single', data).reasoning_tagged_call, false);
  }
});
test('incomplete capture and unknown case rejected', () => {
  assert.throws(() => replay('single', { choices: [{ delta: {} }] }));
  assert.throws(() => replay('other', fixture('structured')));
});
