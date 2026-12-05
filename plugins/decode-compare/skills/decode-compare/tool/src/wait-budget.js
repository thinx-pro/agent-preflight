export function compareWait(table, budgetSeconds) {
  if (!Number.isFinite(budgetSeconds) || budgetSeconds <= 0) {
    throw Error('Budget must be a positive number of seconds');
  }
  if (typeof table?.setup !== 'string' || !table.setup.trim() ||
      !Array.isArray(table.rows) || !table.rows.length) {
    throw Error('Supply one setup and at least one measured row');
  }

  const seen = new Set();
  const results = table.rows.map(row => {
    const { tokens, samples } = row ?? {};
    if (!Number.isSafeInteger(tokens) || tokens <= 0 || seen.has(tokens)) {
      throw Error('Each depth needs a unique positive integer token count');
    }
    seen.add(tokens);
    if (!Array.isArray(samples) || !samples.length) {
      throw Error('Missing samples at depth ' + tokens);
    }

    let slowestSeconds = null;
    const failures = [];
    for (const sample of samples) {
      if (Number.isFinite(sample) && sample >= 0) {
        slowestSeconds = Math.max(slowestSeconds ?? 0, sample);
      } else if (typeof sample?.failed === 'string' && sample.failed.trim() &&
                 Object.keys(sample).length === 1) {
        failures.push(sample.failed);
      } else {
        throw Error('Expected seconds or {"failed":"reason"} at depth ' + tokens);
      }
    }
    const withinBudget = failures.length === 0 && slowestSeconds <= budgetSeconds;
    return { tokens, attempts: samples.length, slowestSeconds, failures, withinBudget };
  }).sort((a, b) => a.tokens - b.tokens);
  const passing = results.filter(row => row.withinBudget);
  return { setup: table.setup, budgetSeconds, largestPassingTokens: passing.at(-1)?.tokens ?? null, results };
}
