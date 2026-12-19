import { describe, expect, it } from 'vitest';

import { toCsv } from '../export/exportCsv';
import { parseCsv } from './parseCsv';

describe('parseCsv', () => {
  it('splits rows and cells, dropping blank lines', () => {
    expect(parseCsv('a,b\r\n1,2\n\n3,4\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
      ['3', '4'],
    ]);
  });

  it('handles quoted commas, quotes and line breaks', () => {
    expect(parseCsv('name,note\n"Rao, Meera","said ""hi""\nthen left"')).toEqual([
      ['name', 'note'],
      ['Rao, Meera', 'said "hi"\nthen left'],
    ]);
  });

  it('round-trips what toCsv writes, including formula-escaped cells', () => {
    const rows = [{ name: 'Das, Riya', phone: '+91 9876543210' }];
    const csv = toCsv(rows, [
      { header: 'Name', value: (row) => row.name },
      { header: 'Phone', value: (row) => row.phone },
    ]);
    expect(parseCsv(`\uFEFF${csv}`)).toEqual([
      ['Name', 'Phone'],
      ['Das, Riya', '+91 9876543210'],
    ]);
  });
});
