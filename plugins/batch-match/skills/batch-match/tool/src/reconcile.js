import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';

function requestId(row, location) {
  if (typeof row?.custom_id !== 'string' || !row.custom_id.trim()) {
    throw new Error(`${location}: expected a nonempty string custom_id`);
  }
  return row.custom_id;
}

async function* records(path) {
  const stream = createReadStream(path, { encoding: 'utf8' });
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  let line = 0;
  try {
    for await (const text of lines) {
      line++;
      if (!text.trim()) continue;
      let row;
      try {
        row = JSON.parse(text);
      } catch {
        throw new Error(`${path}:${line}: invalid JSON`);
      }
      yield { row, line, id: requestId(row, `${path}:${line}`) };
    }
  } finally {
    lines.close();
    stream.destroy();
  }
}

function outcome(row, location) {
  if (row.error != null) {
    if (typeof row.error !== 'object' || Array.isArray(row.error) || row.response != null) {
      throw new Error(`${location}: expected an error object with no response`);
    }
    return { ok: false };
  }
  const code = row.response?.status_code;
  if (!Number.isInteger(code) || code < 100 || code > 599) {
    throw new Error(`${location}: expected an HTTP status_code or an error object`);
  }
  return { ok: code >= 200 && code < 300, statusCode: code };
}

async function* requestEntries(path, anthropic) {
  if (!anthropic) {
    for await (const { id, line } of records(path)) {
      yield { id, requestLine: line };
    }
    return;
  }
  const text = await readFile(path, 'utf8');
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`${path}: invalid request JSON`);
  }
  if (!Array.isArray(body?.requests)) throw new Error(`${path}: expected a requests array`);
  for (const [index, row] of body.requests.entries()) {
    yield { id: requestId(row, `${path}:/requests/${index}`), requestIndex: index };
  }
}

function anthropicOutcome(row, location) {
  const result = row.result;
  const type = result?.type;
  if (!['succeeded', 'errored', 'expired', 'canceled'].includes(type)) {
    throw new Error(`${location}: expected a known result.type`);
  }
  const succeeded = type === 'succeeded';
  const errored = type === 'errored';
  if (succeeded !== (result.message != null) || errored !== (result.error != null) ||
      (succeeded && result.message.type !== 'message') ||
      (errored && (result.error.type !== 'error' || typeof result.error.error?.type !== 'string'))) {
    throw new Error(`${location}: inconsistent result payload for ${type}`);
  }
  return { ok: succeeded, resultType: type };
}

export async function reconcile(requests, files, { anthropic = false } = {}) {
  const items = new Map();
  for await (const entry of requestEntries(requests, anthropic)) {
    const position = anthropic ? `/requests/${entry.requestIndex}` : entry.requestLine;
    if (items.has(entry.id)) throw new Error(`${requests}:${position}: repeated request custom_id`);
    items.set(entry.id, { ...entry, receipts: [] });
  }
  if (!items.size) throw new Error('The request file is empty');
  const unexpected = [];
  const readOutcome = anthropic ? anthropicOutcome : outcome;
  for (const [index, file] of files.entries()) {
    for await (const { row, line, id } of records(file)) {
      const receipt = { file: index + 1, line, ...readOutcome(row, `${file}:${line}`) };
      const item = items.get(id);
      if (item) item.receipts.push(receipt);
      else unexpected.push({ id, ...receipt });
    }
  }
  const counts = { matched: 0, failed: 0, missing: 0, duplicate: 0, unexpectedRows: unexpected.length };
  for (const item of items.values()) {
    const rows = item.receipts;
    if (rows.length === 0) item.status = 'missing';
    else if (rows.length > 1) item.status = 'duplicate';
    else item.status = rows[0].ok ? 'matched' : 'failed';
    counts[item.status]++;
  }
  return { complete: counts.matched === items.size && !unexpected.length, counts, items: [...items.values()], unexpected };
}
