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
