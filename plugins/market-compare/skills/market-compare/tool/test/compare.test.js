import test from 'node:test';
import assert from 'node:assert/strict';
import { compare } from '../src/compare.js';

const catalog = (...names) => ({plugins: names.map(name => ({name}))});
test('reports directional membership and independent requirements', () => {
  const result = compare(catalog('z','b','a'), catalog('b','c'), ['b','unknown','z','unknown']);
  assert.deepEqual(result, { baselineCount: 3, targetCount: 2, shared: ['b'],
    baselineOnly: ['a','z'], targetOnly: ['c'], missingRequired: ['unknown','z'] });
});
test('accepts empty manifests and exact case-sensitive names', () => {
  assert.deepEqual(compare(catalog(), catalog('Calendar'), ['calendar']).missingRequired, ['calendar']);
});
test('accepts arbitrary names without prototype collisions', () => {
  assert.deepEqual(compare(catalog('__proto__'), catalog('__proto__')).shared, ['__proto__']);
});
for (const bad of [null, {}, {plugins: {}}, catalog(''), catalog(' a'), catalog('a','a'), catalog(7), {plugins:[null]}]) {
  test('rejects invalid manifest ' + JSON.stringify(bad), () => {
    assert.throws(() => compare(bad, catalog()), /baseline/);
    assert.throws(() => compare(catalog(), bad), /target/);
  });
}
