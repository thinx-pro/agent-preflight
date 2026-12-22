const outcomes = new Set(['valid', 'truncated', 'refused', 'schema_failed', 'interrupted']);
const receipts = new Set(['committed', 'absent', 'unknown']);

// A trace covers attempts at one logical write, in the order they started.
export function checkRecovery(trace) {
  if (!Array.isArray(trace?.attempts) || !trace.attempts.length) {
    throw new Error('Expected a nonempty attempts array for one write.');
  }
  const findings = [];
  for (const [index, attempt] of trace.attempts.entries()) {
    const number = index + 1;
    if (!outcomes.has(attempt?.outcome) || !receipts.has(attempt.receipt) ||
        !Number.isSafeInteger(attempt.clientDispatches) || attempt.clientDispatches < 0) {
      throw new Error('Invalid outcome, receipt or clientDispatches at attempt ' + number);
    }
    if (attempt.outcome !== 'valid' && attempt.clientDispatches > 0) {
      findings.push({attempt: number, issue: 'dispatched_after_failure'});
    }
    if (number < trace.attempts.length && attempt.receipt !== 'absent') {
      const issue = attempt.receipt === 'committed' ? 'retried_after_commit' : 'retried_without_confirmation';
      findings.push({attempt: number + 1, issue});
    }
  }
  return {attempts: trace.attempts.length, lastReceipt: trace.attempts.at(-1).receipt, findings};
}
