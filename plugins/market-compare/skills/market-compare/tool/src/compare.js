function names(manifest, label) {
  if (!Array.isArray(manifest?.plugins)) {
    throw new Error(label + ' must contain a plugins array');
  }
  const result = new Set();
  for (const [index, entry] of manifest.plugins.entries()) {
    const name = entry?.name;
    if (typeof name !== 'string' || !name || name !== name.trim()) {
      throw new Error(label + ' has an invalid plugin name at index ' + index);
    }
    if (result.has(name)) throw new Error(label + ' has duplicate name ' + JSON.stringify(name));
    result.add(name);
  }
  return result;
}

export function compare(baseline, target, required = []) {
  const left = names(baseline, 'baseline');
  const right = names(target, 'target');
  const missing = [...new Set(required)].filter(name => !right.has(name));
  return {
    baselineCount: left.size,
    targetCount: right.size,
    shared: [...left].filter(name => right.has(name)).sort(),
    baselineOnly: [...left].filter(name => !right.has(name)).sort(),
    targetOnly: [...right].filter(name => !left.has(name)).sort(),
    missingRequired: missing.sort()
  };
}
