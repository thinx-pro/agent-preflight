// Runs are independent chronological sequences. Never count a switch across runs.
export function addRequestCache(total, requests) {
  if (!Array.isArray(requests) || !requests.length) throw new Error('expected requests for every run');
  const cache = total.cache ??= { requests: 0, providerSwitches: 0, inputTokens: 0, cacheReadTokens: 0 };
  let previous;
  for (const row of requests) {
    if (typeof row?.provider !== 'string' || !row.provider || row.provider.trim() !== row.provider) {
      throw new Error('supply the observed provider for every request');
    }
    for (const key of ['inputTokens', 'cacheReadTokens']) {
      const value = row[key];
      if (!Number.isSafeInteger(value) || value < 0 || !Number.isSafeInteger(cache[key] + value)) {
        throw new Error('invalid request ' + key);
      }
      cache[key] += value;
    }
    if (row.cacheReadTokens > row.inputTokens) throw new Error('cache reads exceed total input');
    if (previous !== undefined && previous !== row.provider) cache.providerSwitches++;
    previous = row.provider;
    cache.requests++;
  }
  cache.readFraction = cache.inputTokens ? cache.cacheReadTokens / cache.inputTokens : null;
}
