import { describe, expect, it } from 'vitest';

import { deepMerge } from './deepMerge';

describe('deepMerge', () => {
  it('merges nested objects left to right without mutating inputs', () => {
    const base = { a: { b: 1, c: 2 }, list: [1, 2] };
    const result = deepMerge(base, { a: { c: 3 } }, { a: { d: 4 } });
    expect(result).toEqual({ a: { b: 1, c: 3, d: 4 }, list: [1, 2] });
    expect(base).toEqual({ a: { b: 1, c: 2 }, list: [1, 2] });
  });

  it('replaces arrays and skips undefined', () => {
    expect(deepMerge({ list: [1, 2], x: 1 }, { list: [3], x: undefined })).toEqual({
      list: [3],
      x: 1,
    });
  });

  it('ignores non-object sources', () => {
    expect(deepMerge({ x: 1 }, null, 'nope', undefined)).toEqual({ x: 1 });
  });
});
