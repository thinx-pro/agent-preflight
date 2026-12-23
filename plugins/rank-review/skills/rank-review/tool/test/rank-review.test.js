import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { review } from '../bin/rank-review.js';

const base = { query: 'q', original: ['doc'], ranking: ['x', 'doc'], reviews: [] };
const verdict = (doc, value) => ({ doc, verdict: value, reason: 'Checked against the query.' });
const score = (delta = {}, k = 1) => review({ k, cases: [{ ...base, ...delta }] });
const load = name => JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)));
const bin = fileURLToPath(new URL('../bin/rank-review.js', import.meta.url));

test('the same ranking changes from unresolved to a reviewed hit', () => {
  const pending = load('pending');
  const reviewed = load('reviewed');
  assert.deepEqual(pending.cases[0].ranking, reviewed.cases[0].ranking);
  assert.deepEqual(pending.cases[0].original, reviewed.cases[0].original);
  assert.equal(review(pending).unresolved, 1);
  const result = review(reviewed);
  assert.equal(result.originalHits, 0);
  assert.equal(result.reviewedHits, 1);
  assert.equal(result.cases[0].reviewedRank, 1);
});

test('unknown higher ranks stay visible in a confirmed hit', () => {
  const result = score({}, 2).cases[0];
  assert.deepEqual(result, { query: 'q', originalRank: 2, reviewedRank: 2, outcome: 'hit', unjudged: [{ rank: 1, doc: 'x' }] });
});

test('an alternative can improve a known rank', () => {
  const row = score({ reviews: [verdict('x', 'relevant')] }, 3).cases[0];
  assert.equal(row.originalRank, 2);
  assert.equal(row.reviewedRank, 1);
});

test('an irrelevant review inside and a relevant review outside the cutoff still miss', () => {
  const result = score({ ranking: ['x', 'y'], reviews: [verdict('x', 'irrelevant'), verdict('y', 'relevant')] });
  assert.equal(result.misses, 1);
  assert.equal(result.cases[0].reviewedRank, null);
});

test('count hits, misses and unresolved queries once each', () => {
  const rows = [base, { ...base, query: 'empty', ranking: [] }, { ...base, query: 'match', ranking: ['doc'] }];
  const { cases, ...totals } = review({ k: 1, cases: rows });
  assert.deepEqual(totals, { k: 1, queries: 3, originalHits: 1, reviewedHits: 1, misses: 1, unresolved: 1 });
  assert.equal(cases[1].outcome, 'miss');
});

for (const [name, delta] of Object.entries({
  missingLabels: { original: [] },
  duplicateRank: { ranking: ['x', 'x'] },
  duplicateLabel: { original: ['a', 'a'] },
  paddedId: { ranking: [' x'] },
  repeatedReview: { reviews: [verdict('x', 'relevant'), verdict('x', 'irrelevant')] },
  originalConflict: { reviews: [verdict('doc', 'irrelevant')] },
  unsupportedVerdict: { reviews: [verdict('x', 'maybe')] },
  missingReason: { reviews: [{ doc: 'x', verdict: 'relevant' }] },
  missingRanking: { ranking: null },
})) test('reject ' + name, () => assert.throws(() => score(delta)));

test('reject invalid cutoffs and query sets', () => {
  for (const k of [0, -1, 1.5, '1']) assert.throws(() => score({}, k));
  for (const cases of [[], [base, base], [null]]) assert.throws(() => review({ k: 1, cases }));
});

test('CLI prints parseable results and reports argument errors', () => {
  const file = fileURLToPath(new URL('../examples/pending.json', import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' });
  assert.equal(JSON.parse(run(file).stdout).unresolved, 1);
  assert.equal(run('--help').status, 0);
  assert.equal(run().status, 2);
  assert.equal(run(file, file).status, 2);
  assert.equal(run(bin).status, 2);
});
