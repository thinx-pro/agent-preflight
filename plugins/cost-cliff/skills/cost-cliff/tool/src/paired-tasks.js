import { addRequestCache } from './request-cache.js';

// Each task has one observation per route, including spend on unsuccessful work.
export function summarizePairs(plan) {
  const label = value => typeof value === 'string' && value.trim() === value && value.length > 0;
  const routes = plan?.routes;
  if (!Array.isArray(routes) || routes.length !== 2 || !routes.every(label) || routes[0] === routes[1]) {
    throw new Error('supply two distinct route names');
  }
  if (!Array.isArray(plan.tasks) || !plan.tasks.length) throw new Error('supply at least one paired task');
  const totals = routes.map(route => ({ route, spendCents: 0, reworkMinutes: 0, accepted: 0 }));
  // Once any run supplies cache evidence, require comparable coverage for both routes.
  const includeCache = plan.tasks.some(task => Array.isArray(task?.runs) &&
    task.runs.some(run => run && Object.hasOwn(run, 'requests')));
  const seen = new Set();
  for (const task of plan.tasks) {
    if (!label(task?.id) || seen.has(task.id)) throw new Error('task IDs must be distinct and nonempty');
    seen.add(task.id);
    if (!label(task.criterion)) throw new Error(task.id + ': supply the shared acceptance criterion');
    if (!Array.isArray(task.runs) || task.runs.length !== 2) throw new Error(task.id + ': expected two runs');
    for (const total of totals) {
      const run = task.runs.find(item => item?.route === total.route);
      if (typeof run?.accepted !== 'boolean') throw new Error(task.id + ': missing route or acceptance verdict');
      for (const key of ['spendCents', 'reworkMinutes']) {
        if (!Number.isSafeInteger(run[key]) || run[key] < 0 || !Number.isSafeInteger(total[key] + run[key])) {
          throw new Error(task.id + ': invalid ' + key);
        }
        total[key] += run[key];
      }
      if (includeCache) addRequestCache(total, run.requests);
      if (run.accepted) total.accepted++;
    }
  }
  for (const total of totals) {
    total.centsPerAccepted = total.accepted ? total.spendCents / total.accepted : null;
  }
  return { taskCount: seen.size, routes: totals };
}

// In an effort comparison the caller orders routes as baseline, then candidate.
export function compareEffort(plan) {
  const { routes: [baseline, candidate] } = summarizePairs(plan);
  const tasks = plan.tasks.map(({ id, criterion, runs }) => {
    const before = runs.find(run => run.route === baseline.route);
    const after = runs.find(run => run.route === candidate.route);
    const outcome = before.accepted === after.accepted
      ? (after.accepted ? 'both-passed' : 'both-failed')
      : (after.accepted ? 'gained' : 'lost');
    return { id, criterion, outcome, spendDeltaCents: after.spendCents - before.spendCents,
      reworkDeltaMinutes: after.reworkMinutes - before.reworkMinutes };
  });
  const acceptedDelta = candidate.accepted - baseline.accepted;
  const spendDeltaCents = candidate.spendCents - baseline.spendCents;
  return { baseline: baseline.route, candidate: candidate.route, tasks, acceptedDelta, spendDeltaCents,
    centsPerAdditionalAccepted: acceptedDelta > 0 ? spendDeltaCents / acceptedDelta : null };
}
