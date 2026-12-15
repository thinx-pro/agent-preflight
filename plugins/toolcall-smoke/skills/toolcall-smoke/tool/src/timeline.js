/** Measure occupied wall time on one host clock across recorded tool intervals. */
export function timeline(trace) {
  if (!Array.isArray(trace?.calls) || !trace.calls.length) {
    throw new Error('Expected a nonempty calls array');
  }
  const ids = new Set();
  const events = new Map();
  for (const call of trace.calls) {
    const { id, startMs, endMs } = call ?? {};
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) {
      throw new Error('Each execution needs a unique nonempty id');
    }
    ids.add(id);
    if (!Number.isSafeInteger(startMs) || !Number.isSafeInteger(endMs) ||
        startMs < 0 || endMs < startMs) {
      throw new Error('Expected ordered nonnegative integer millisecond timestamps');
    }
    events.set(startMs, (events.get(startMs) ?? 0) + 1);
    events.set(endMs, (events.get(endMs) ?? 0) - 1);
  }

  const times = [...events.keys()].sort((a, b) => a - b);
  let previous = times[0];
  let active = 0;
  let busyMs = 0;
  let overlapMs = 0;
  let peakConcurrent = 0;
  for (const time of times) {
    const duration = time - previous;
    if (active > 0) busyMs += duration;
    if (active > 1) overlapMs += duration;
    if (duration > 0) peakConcurrent = Math.max(peakConcurrent, active);
    active += events.get(time);
    previous = time;
  }
  const spanMs = previous - times[0];
  return { executions: ids.size, spanMs, busyMs, idleMs: spanMs - busyMs, overlapMs, peakConcurrent };
}

// The plan is authored independently of the host trace.
export function checkOrder(trace, plan) {
  timeline(trace);
  if (!Array.isArray(plan?.dependencies) || !plan.dependencies.length) {
    throw new Error('Expected a nonempty dependencies array');
  }
  const calls = new Map(trace.calls.map(call => [call.id, call]));
  const successors = new Map(trace.calls.map(call => [call.id, new Set()]));
  const indegree = new Map(trace.calls.map(call => [call.id, 0]));
  const violations = [];
  for (const edge of plan.dependencies) {
    const { before, after } = edge ?? {};
    if (!calls.has(before) || !calls.has(after)) throw new Error('Dependency references a missing execution');
    if (successors.get(before).has(after)) throw new Error('Duplicate dependency');
    successors.get(before).add(after);
    indegree.set(after, indegree.get(after) + 1);
    const earlyMs = calls.get(before).endMs - calls.get(after).startMs;
    if (earlyMs > 0) violations.push({ before, after, earlyMs });
  }

  // Even equal timestamps cannot satisfy a circular prerequisite.
  const ready = [...calls.keys()].filter(id => indegree.get(id) === 0);
  let visited = 0;
  while (ready.length) {
    const id = ready.pop();
    visited++;
    for (const next of successors.get(id)) {
      const remaining = indegree.get(next) - 1;
      indegree.set(next, remaining);
      if (!remaining) ready.push(next);
    }
  }
  if (visited !== calls.size) throw new Error('Dependency plan contains a cycle');
  return { checked: plan.dependencies.length, violations };
}
