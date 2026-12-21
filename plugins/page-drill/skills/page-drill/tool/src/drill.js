import http from 'node:http';

const pages = [['A', 'B', 'C'], ['D', 'E', 'F'], ['G']];

export function serve(mode) {
  if (!['clean', 'retry'].includes(mode)) throw new Error('Choose clean or retry.');
  let faultPending = mode === 'retry';
  return http.createServer((request, response) => {
    const match = /^\/items\?page=([1-3])$/.exec(request.url);
    const page = match && Number(match[1]);
    const reply = (status, body, headers = {}) => {
      response.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers});
      response.end(JSON.stringify(body));
    };
    if (request.method !== 'GET' || !page) return reply(404, {error: 'Use GET /items?page=1, 2 or 3.'});
    if (page === 3 && faultPending) {
      faultPending = false;
      return reply(503, {error: 'Retry this page.'}, {'Retry-After': '0'});
    }
    reply(200, {items: pages[page - 1].map(id => ({id})), next: page === pages.length ? null : '/items?page=' + (page + 1)});
  });
}

export function grade(rows) {
  if (!Array.isArray(rows) || rows.some(row => typeof row?.id !== 'string' || !row.id)) {
    throw new Error('Expected a JSON array of objects with nonempty string IDs.');
  }
  const expected = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const counts = new Map();
  for (const {id} of rows) counts.set(id, (counts.get(id) ?? 0) + 1);
  const missing = expected.filter(id => !counts.has(id));
  const unexpected = [...counts.keys()].filter(id => !expected.includes(id));
  const duplicates = [...counts.keys()].filter(id => counts.get(id) > 1);
  return {pass: !missing.length && !unexpected.length && !duplicates.length, rows: rows.length, missing, unexpected, duplicates};
}
