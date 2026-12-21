import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {grade, serve} from '../src/drill.js';

for (const [mode, retry, statuses, missing] of [
  ['clean', false, [200, 200, 200], []],
  ['retry', false, [200, 200, 503], ['G']],
  ['retry', true, [200, 200, 503, 200], []],
]) {
  test(mode + ' with retry=' + retry, async t => {
    const server = serve(mode);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
    const base = 'http://127.0.0.1:' + server.address().port;
    const rows = [], seen = [];
    let path = '/items?page=1';
    while (path && seen.length < 5) {
      const response = await fetch(base + path);
      seen.push(response.status);
      if (response.status === 503 && retry) continue;
      if (!response.ok) break;
      const body = await response.json();
      rows.push(...body.items);
      path = body.next;
    }
    assert.deepEqual(seen, statuses);
    assert.deepEqual(grade(rows).missing, missing);
    assert.equal(grade(rows).pass, missing.length === 0);
  });
}

test('same count can conceal a missing ID and duplicate', () => {
  assert.deepEqual(grade('ABCDDEF'.split('').map(id => ({id}))),
    {pass:false, rows:7, missing:['G'], unexpected:[], duplicates:['D']});
});
test('unordered result with all IDs passes', () => assert.equal(grade('GFEDCBA'.split('').map(id => ({id}))).pass, true));
test('unexpected ID is reported', () => assert.deepEqual(grade([{id:'X'}]).unexpected, ['X']));
test('reject malformed records and invalid mode', () => {
  for (const rows of [{}, [null], [{id:1}], [{id:''}]]) assert.throws(() => grade(rows));
  assert.throws(() => serve('other'));
});
