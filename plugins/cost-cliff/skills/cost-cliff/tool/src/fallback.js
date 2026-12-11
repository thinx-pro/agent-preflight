const triggers = ['quota-exhausted', 'authorization-revoked'];

function object(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(field + ' must be an object');
  }
}

function label(value, field) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_.-]{1,64}$/.test(value)) {
    throw new Error(field + ' requires a short non-secret alias');
  }
}

function route(value) {
  object(value, 'route');
  if (!['api-key', 'subscription'].includes(value.billing)) throw new Error('unknown billing method');
  label(value.account, 'account');
  label(value.provider, 'provider');
}

export function checkFallback(plan, receipt) {
  object(plan, 'plan');
  object(receipt, 'receipt');
  label(plan.caseId, 'caseId');
  if (receipt.caseId !== plan.caseId || !triggers.includes(plan.trigger) || receipt.trigger !== plan.trigger) {
    throw new Error('case or trigger mismatch');
  }
  if (plan.allowed !== null) route(plan.allowed);
  if (receipt.complete !== true || !Array.isArray(receipt.attempts)) {
    throw new Error('complete chronological post-trigger attempts required');
  }
  if (!['stopped', 'completed', 'failed'].includes(receipt.terminal) ||
      (!receipt.attempts.length && receipt.terminal !== 'stopped')) {
    throw new Error('inconsistent terminal state');
  }
  const violations = [];
  receipt.attempts.forEach((attempt, index) => {
    route(attempt);
    const fields = plan.allowed === null ? ['stop-required'] :
      ['provider', 'account', 'billing'].filter(key => attempt[key] !== plan.allowed[key]);
    if (fields.length) violations.push({ attempt: index + 1, fields });
  });
  return { status: violations.length ? 'mismatch' : 'within-plan', attempts: receipt.attempts.length,
    terminal: receipt.terminal, violations };
}
