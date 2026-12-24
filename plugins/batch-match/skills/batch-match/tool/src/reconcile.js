import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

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
      if (typeof row?.custom_id !== 'string' || !row.custom_id.trim()) {
        throw new Error(`${path}:${line}: expected a nonempty string custom_id`);
      }
      yield { row, line };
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

export async function reconcile(requests, files) {
  const items = new Map();
  for await (const { row, line } of records(requests)) {
    if (items.has(row.custom_id)) throw new Error(`${requests}:${line}: repeated request custom_id`);
    items.set(row.custom_id, { id: row.custom_id, requestLine: line, receipts: [] });
  }
  if (!items.size) throw new Error('The request file is empty');
  const unexpected = [];
  for (const [index, file] of files.entries()) {
    for await (const { row, line } of records(file)) {
      const receipt = { file: index + 1, line, ...outcome(row, `${file}:${line}`) };
      const item = items.get(row.custom_id);
      if (item) item.receipts.push(receipt);
      else unexpected.push({ id: row.custom_id, ...receipt });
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
