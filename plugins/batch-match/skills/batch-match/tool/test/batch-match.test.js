import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reconcile } from '../src/reconcile.js';

const path = name => fileURLToPath(new URL('../' + name, import.meta.url));
const example = name => path('examples/' + name + '.jsonl');
const run = (...args) => spawnSync(process.execPath, [path('bin/batch-match.js'), ...args], { encoding: 'utf8' });

test('reverse order uses IDs and original request order', () => {
  const r = run(example('requests'), example('complete'));
  assert.equal(r.status, 0);
  const report = JSON.parse(r.stdout);
  assert.equal(report.complete, true);
  assert.deepEqual(report.items.map(i => [i.id, i.receipts[0].line]), [['red',4],['blue',3],['green',2],['gold',1]]);
});

test('partial and error files report distinct outcomes and source locations', () => {
  const r = run(example('requests'), example('partial'), example('errors'));
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.equal(report.complete, false);
  assert.deepEqual(report.counts, { matched: 1, failed: 1, missing: 1, duplicate: 1, unexpectedRows: 1 });
  assert.deepEqual(report.items.map(i => i.status), ['matched','failed','missing','duplicate']);
  assert.equal(report.items[1].receipts[0].file, 2);
  assert.deepEqual(report.items[3].receipts.map(r => r.line), [1,3]);
  assert.equal(report.unexpected[0].id, 'violet');
  assert.doesNotMatch(r.stdout, /expiration|example-model/);
});

async function fixtures(t, requests, results) {
  const dir = await mkdtemp(join(tmpdir(), 'batch-match-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const files = [join(dir, 'requests'), join(dir, 'results')];
  await Promise.all([writeFile(files[0], requests), writeFile(files[1], results)]);
  return files;
}
const request = '{"custom_id":"__proto__"}';
const receipt = status => JSON.stringify({ custom_id: '__proto__', response: { status_code: status } });
test('non-2xx status, blank lines, CRLF and exact ID keys', async t => {
  const [input, results] = await fixtures(t, request, '\r\n' + receipt(429));
  const r = await reconcile(input, [results]);
  assert.equal(r.items[0].status, 'failed');
  assert.deepEqual(r.items[0].receipts, [{ file: 1, line: 2, ok: false, statusCode: 429 }]);
});
test('empty results list every request as missing', async t => {
  const files = await fixtures(t, request, '');
  assert.equal(JSON.parse(run(...files).stdout).counts.missing, 1);
});
test('success and failure across files stay ambiguous', async t => {
  const [input, first] = await fixtures(t, request, receipt(201));
  const second = first + '-error';
  await writeFile(second, receipt(503));
  const r = await reconcile(input, [first, second]);
  assert.equal(r.items[0].status, 'duplicate');
  assert.equal(r.counts.matched, 0);
});
for (const [title, input, output, match] of [
  ['duplicate request', request + '\n' + request, '', /repeated request/],
  ['empty request', '', '', /empty/],
  ['invalid request ID', '{"custom_id":1}', '', /custom_id/],
  ['invalid result JSON', request, '\n{private text', /:2: invalid JSON/],
  ['invalid result ID', request, 'null', /custom_id/],
  ['absent outcome', request, request, /status_code/],
  ['invalid status', request, receipt('200'), /status_code/],
  ['mixed outcome', request, '{"custom_id":"x","error":{},"response":{"status_code":200}}', /error object/],
  ['malformed error', request, '{"custom_id":"x","error":false}', /error object/],
]) {
  test(title, async t => {
    const files = await fixtures(t, input, output);
    const r = run(...files);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, match);
    assert.doesNotMatch(r.stderr, /private text/);
  });
}
test('missing files and usage', () => {
  assert.equal(run('--help').status, 0);
  assert.equal(run().status, 2);
  assert.equal(run(example('requests'), example('absent')).status, 2);
});

const claudeRequests = path('examples/claude-requests.json');
test('native request indices and reversed terminal results', () => {
  const r = run('--anthropic', claudeRequests, example('claude-mixed'));
  assert.equal(r.status, 1);
  assert.doesNotMatch(r.stdout, /example-model|Synthetic error detail|Name a color/);
  const report = JSON.parse(r.stdout);
  assert.deepEqual(report.counts, { matched: 1, failed: 3, missing: 0, duplicate: 0, unexpectedRows: 0 });
  assert.deepEqual(report.items.map(i => [i.requestIndex, i.id, i.receipts[0].line, i.receipts[0].resultType]), [
    [0, 'red', 4, 'succeeded'], [1, 'blue', 3, 'errored'],
    [2, 'green', 2, 'canceled'], [3, 'gold', 1, 'expired'],
  ]);
});
test('native successes all match', () => {
  const r = run('--anthropic', claudeRequests, example('claude-complete'));
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).counts.matched, 4);
});
test('conflicting native receipts remain duplicates across result files', () => {
  const r = run('--anthropic', claudeRequests, example('claude-complete'), example('claude-mixed'));
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.equal(report.counts.duplicate, 4);
  assert.deepEqual(report.items[2].receipts.map(r => [r.file, r.resultType]), [[1,'succeeded'], [2,'canceled']]);
});
const body = JSON.stringify({ requests: [{ custom_id: 'x' }] });
for (const [name, input, result, match] of [
  ['invalid native body', '{hidden', '', /invalid request JSON/],
  ['batch summary as manifest', '{"request_counts":{}}', '', /requests array/],
  ['empty native manifest', '{"requests":[]}', '', /empty/],
  ['duplicate native ID', '{"requests":[{"custom_id":"x"},{"custom_id":"x"}]}', '', /requests\/1: repeated/],
  ['bad native ID', '{"requests":[{}]}', '', /requests\/0.*custom_id/],
  ['unknown variant', body, '{"type":"processing"}', /known result.type/],
  ['bare success tag', body, '{"type":"succeeded"}', /inconsistent/],
  ['malformed message', body, '{"type":"succeeded","message":[]}', /inconsistent/],
  ['missing error detail', body, '{"type":"errored","error":{}}', /inconsistent/],
  ['conflicting terminal payload', body, '{"type":"expired","message":{"type":"message"}}', /inconsistent/],
]) {
  test(name, async t => {
    const files = await fixtures(t, input, result && JSON.stringify({ custom_id: 'x', result: JSON.parse(result) }));
    const r = run('--anthropic', ...files);
    assert.equal(r.status, 2);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, match);
    assert.doesNotMatch(r.stderr, /hidden/);
  });
}
test('native result row for an unknown ID preserves missing and unexpected', async t => {
  const files = await fixtures(t, body, '{"custom_id":"other","result":{"type":"expired"}}');
  const r = run('--anthropic', ...files);
  assert.equal(r.status, 1);
  const report = JSON.parse(r.stdout);
  assert.equal(report.counts.missing, 1);
  assert.deepEqual(report.unexpected, [{ id: 'other', file: 1, line: 1, ok: false, resultType: 'expired' }]);
});
