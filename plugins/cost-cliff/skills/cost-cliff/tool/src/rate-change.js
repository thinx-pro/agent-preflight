const buckets = ['uncachedInput', 'cachedInput', 'output'];

function exactKeys(object, keys, label) {
  if (!object || typeof object !== 'object' || Array.isArray(object) ||
      Object.keys(object).length !== keys.length || !keys.every(key => Object.hasOwn(object, key))) {
    throw new Error(label + ' requires exactly ' + keys.join(', '));
  }
}

export function compareRates(plan) {
  exactKeys(plan, ['scope', 'usage', 'before', 'after'], 'scenario');
  if (typeof plan.scope !== 'string' || !plan.scope.trim()) throw new Error('scope must name the model and service tier');
  const counts = plan.usage;
  exactKeys(counts, ['totalInput', 'cachedInput', 'output'], 'usage');
  if (!Object.values(counts).every(n => Number.isSafeInteger(n) && n >= 0) || counts.cachedInput > counts.totalInput) {
    throw new Error('usage requires nonnegative whole tokens, with cachedInput included in totalInput');
  }
  const tokens = { uncachedInput: counts.totalInput - counts.cachedInput, cachedInput: counts.cachedInput, output: counts.output };
  for (const rates of [plan.before, plan.after]) {
    exactKeys(rates, buckets, 'rate card');
    if (!Object.values(rates).every(n => Number.isFinite(n) && n >= 0)) throw new Error('rates must be finite nonnegative USD per million tokens');
  }
  let beforeUsd = 0;
  let afterUsd = 0;
  const breakdown = buckets.map(bucket => {
    const before = tokens[bucket] / 1e6 * plan.before[bucket];
    const after = tokens[bucket] / 1e6 * plan.after[bucket];
    beforeUsd += before;
    afterUsd += after;
    return { bucket, tokens: tokens[bucket], beforeUsd: before, afterUsd: after, deltaUsd: after - before };
  });
  if (!Number.isFinite(beforeUsd) || !Number.isFinite(afterUsd)) throw new Error('cost exceeds numeric range');
  return { scope: plan.scope, beforeUsd, afterUsd, deltaUsd: afterUsd - beforeUsd, breakdown };
}
