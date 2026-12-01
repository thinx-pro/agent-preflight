export function render(template, variables) {
  if (!variables || typeof variables !== 'object' || Array.isArray(variables)) {
    throw new Error('Expected a JSON object of string values.');
  }
  const used = new Set();
  const tokens = template.split(/({{[ \t]*[A-Za-z_][A-Za-z0-9_]*[ \t]*}})/);
  const parts = tokens.map((token, index) => {
    if (index % 2 === 0) {
      if (token.includes('{{') || token.includes('}}') ||
          (index > 0 && token.startsWith('}')) ||
          (index < tokens.length - 1 && token.endsWith('{'))) {
        throw new Error('Unsupported template delimiter.');
      }
      return token;
    }
    const key = token.slice(2, -2).trim();
    if (!Object.hasOwn(variables, key) || typeof variables[key] !== 'string') {
      throw new Error('A required string variable is missing or invalid.');
    }
    used.add(key);
    return variables[key];
  });
  if (used.size !== Object.keys(variables).length) throw new Error('Unused variable supplied.');
  return parts.join('');
}

export function compare(actual, archived) {
  let offset = 0;
  const shared = Math.min(actual.length, archived.length);
  while (offset < shared && actual[offset] === archived[offset]) offset++;
  const match = offset === shared && actual.length === archived.length;
  return {match, renderedBytes: actual.length, archivedBytes: archived.length,
    firstDifferenceByte: match ? null : offset};
}
