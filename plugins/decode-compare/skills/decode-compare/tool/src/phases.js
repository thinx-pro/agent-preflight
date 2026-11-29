function label(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw Error('Expected a nonempty ' + field);
  return value.trim();
}

export function comparePhases(table) {
  const setup = label(table?.setup, 'setup description');
  for (const field of ['promptTokens', 'generationTokens']) {
    if (!Number.isSafeInteger(table[field]) || table[field] <= 0) throw Error('Invalid ' + field);
  }
  if (!Array.isArray(table.rows) || table.rows.length < 2) throw Error('Supply at least two settings');
  const names = new Set();
  const rows = table.rows.map(row => {
    const setting = label(row?.setting, 'setting name');
    if (names.has(setting)) throw Error('Duplicate setting: ' + setting);
    names.add(setting);
    const { prefill, decode } = row;
    for (const rate of [prefill, decode]) {
      if (!Number.isFinite(rate) || rate <= 0) throw Error('Invalid tok/s for ' + setting);
    }
    return { setting, prefill, decode };
  });
  // Include a witness so users can check why a setting was dropped.
  const results = rows.map(row => {
    const witness = rows.find(other => other.prefill >= row.prefill && other.decode >= row.decode &&
      (other.prefill > row.prefill || other.decode > row.decode));
    return { ...row, dominatedBy: witness?.setting ?? null };
  });
  return { setup, promptTokens: table.promptTokens, generationTokens: table.generationTokens,
    shortlist: results.filter(row => row.dominatedBy === null).map(row => row.setting), results };
}
