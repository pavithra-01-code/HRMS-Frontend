type PlainObject = Record<string, unknown>;

export function isPlainObject(value: unknown): value is PlainObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Deep-merges plain objects left to right. Arrays and primitives from later sources replace
 * earlier values; `undefined` never overwrites. Inputs are not mutated.
 */
export function deepMerge<T extends PlainObject>(base: T, ...sources: unknown[]): T {
  const result: PlainObject = { ...base };

  for (const source of sources) {
    if (!isPlainObject(source)) continue;
    for (const [key, value] of Object.entries(source)) {
      if (value === undefined) continue;
      const current = result[key];
      result[key] =
        isPlainObject(current) && isPlainObject(value) ? deepMerge(current, value) : value;
    }
  }

  return result as T;
}
