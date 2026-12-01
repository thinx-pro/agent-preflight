import test from 'node:test';
import assert from 'node:assert/strict';
import {compare, render} from '../src/render.js';

test('substitutes once and preserves whitespace and replacement metacharacters', () => {
  assert.equal(render('{{x}}\r\n{{ x }}', {x:'{{x}}$&'}), '{{x}}$&\r\n{{x}}$&');
});
test('supports adjacent placeholders and empty values', () => {
  assert.equal(render('{{a}}{{b}}', {a:'',b:'ok'}), 'ok');
});
test('constant template preserves BOM and trailing newline', () => {
  assert.equal(render('\uFEFFok\n', {}), '\uFEFFok\n');
});
for (const bad of ['{{a', 'x}}', '{{{a}}}', '{{a.b}}', '{{#if a}}']) {
  test('rejects malformed syntax ' + bad, () => assert.throws(() => render(bad, {}), /delimiter/));
}
for (const vars of [null, [], 1, {}, {a:1}, {a:'x', b:'y'}]) {
  test('rejects invalid bindings ' + JSON.stringify(vars), () => assert.throws(() => render('{{a}}', vars)));
}
test('requires own variables', () => assert.throws(() => render('{{constructor}}', {})));
test('counts UTF-8 bytes and detects shorter archive', () => {
  assert.deepEqual(compare(Buffer.from('é!'), Buffer.from('é')), {
    match:false, renderedBytes:3, archivedBytes:2, firstDifferenceByte:2});
});
