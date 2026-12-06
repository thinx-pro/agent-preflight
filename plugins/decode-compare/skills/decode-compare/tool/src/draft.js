// Compare a predeclared turn list with normalized MTP counter observations.
export function checkDraft(table) {
  if (!Array.isArray(table?.expectedTurns) || !table.expectedTurns.length ||
      !Array.isArray(table.observations)) {
    throw Error('Provide a nonempty expectedTurns list and an observations array.');
  }
  const expected = new Set();
  for (const id of table.expectedTurns) {
    if (typeof id !== 'string' || !id.trim() || expected.has(id)) {
      throw Error('Expected turn IDs must be unique nonempty strings.');
    }
    expected.add(id);
  }
  const observed = new Map();
  for (const row of table.observations) {
    if (!expected.has(row?.turn) || observed.has(row.turn)) {
      throw Error('Unexpected or duplicate observed turn.');
    }
    if (row.draft_n !== null && (!Number.isSafeInteger(row.draft_n) || row.draft_n < 0)) {
      throw Error('draft_n must be a nonnegative safe integer or null.');
    }
    observed.set(row.turn, row.draft_n);
  }
  const zero = [], unknown = [], positive = [];
  for (const turn of expected) {
    const count = observed.get(turn);
    if (count == null) unknown.push(turn);
    else if (count === 0) zero.push(turn);
    else positive.push({ turn, draft_n: count });
  }
  return { zero, unknown, positive };
}
