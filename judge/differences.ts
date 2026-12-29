const shown = (value: unknown) => (value === undefined ? "nada" : JSON.stringify(value).slice(0, 300));

export function firstDifference(expected: unknown, received: unknown, where = "respuesta"): string | null {
  if (Object.is(expected, received)) return null;
  const bothAreObjects = typeof expected === "object" && typeof received === "object" && expected !== null && received !== null;
  if (!bothAreObjects || Array.isArray(expected) !== Array.isArray(received))
    return `${where}: se esperaba ${shown(expected)} y llegó ${shown(received)}`;
  const [left, right] = [expected as Record<string, unknown>, received as Record<string, unknown>];
  for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
    const difference = firstDifference(left[key], right[key], Array.isArray(expected) ? `${where}[${key}]` : `${where}.${key}`);
    if (difference) return difference;
  }
  return null;
}
