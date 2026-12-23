#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const help = 'Usage: node bin/rank-review.js FILE.json\nReview the first k results per query. Prints JSON. Exit 0 for a report, 2 for invalid input.';

function array(value, field) {
  if (!Array.isArray(value)) throw Error(field + ' must be an array');
  return value;
}

function id(value, field) {
  if (typeof value !== 'string' || !value.trim() || value !== value.trim()) {
    throw Error(field + ' must be a nonempty string without surrounding whitespace');
  }
  return value;
}

function unique(values, field) {
  const seen = new Set();
  for (const value of array(values, field)) {
    if (seen.has(id(value, field))) throw Error(field + ' contains a duplicate: ' + value);
    seen.add(value);
  }
  return seen;
}

function reviewCase(row, k) {
  const original = unique(row.original, 'original');
  if (!original.size) throw Error('original needs at least one known relevant ID');
  unique(row.ranking, 'ranking');
  const decisions = new Map();
  for (const item of array(row.reviews, 'reviews')) {
    const doc = id(item?.doc, 'review doc');
    if (decisions.has(doc) || original.has(doc)) throw Error('Duplicate or already labeled review: ' + doc);
    if (!['relevant', 'irrelevant'].includes(item.verdict)) throw Error('Invalid review verdict');
    id(item.reason, 'review reason');
    decisions.set(doc, item.verdict);
  }
  let originalRank = null;
  let reviewedRank = null;
  const unjudged = [];
  for (const [index, doc] of row.ranking.slice(0, k).entries()) {
    const rank = index + 1;
    if (original.has(doc)) originalRank ??= rank;
    if (original.has(doc) || decisions.get(doc) === 'relevant') reviewedRank ??= rank;
    else if (!decisions.has(doc)) unjudged.push({ rank, doc });
  }
  const outcome = reviewedRank !== null ? 'hit' : unjudged.length ? 'unresolved' : 'miss';
  return { query: row.query, originalRank, reviewedRank, outcome, unjudged };
}

export function review(input) {
  if (!Number.isSafeInteger(input?.k) || input.k < 1) throw Error('k must be a positive safe integer');
  const rows = array(input.cases, 'cases');
  if (!rows.length) throw Error('cases must contain at least one query');
  unique(rows.map(row => row?.query), 'query');
  const cases = rows.map(row => reviewCase(row, input.k));
  const counts = { originalHits: 0, reviewedHits: 0, misses: 0, unresolved: 0 };
  for (const row of cases) {
    if (row.originalRank !== null) counts.originalHits++;
    if (row.outcome === 'hit') counts.reviewedHits++;
    else if (row.outcome === 'miss') counts.misses++;
    else counts.unresolved++;
  }
  return { k: input.k, queries: cases.length, ...counts, cases };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (args.length === 1 && args[0] === '--help') console.log(help);
    else {
      if (args.length !== 1 || args[0].startsWith('-')) throw Error(help);
      console.log(JSON.stringify(review(JSON.parse(readFileSync(args[0], 'utf8'))), null, 2));
    }
  } catch (error) {
    console.error('rank-review: ' + error.message);
    process.exitCode = 2;
  }
}
