import { describe, expect, it } from 'vitest';

import { formatDate } from './date/formatDate';
import { getFiscalYearRange } from './date/dateHelpers';
import { toCsv } from './export/exportCsv';
import { fitTextWidth } from './format/fitTextWidth';
import { formatDuration } from './format/formatDuration';
import { getSafeReturnPath, isSafeUrl } from './security/safeUrl';

describe('formatDate', () => {
  it('formats with the given pattern and timezone', () => {
    expect(formatDate('2026-04-01T20:00:00Z', 'dd/MM/yyyy', { timeZone: 'Asia/Kolkata' })).toBe(
      '02/04/2026',
    );
  });

  it('returns an empty string for empty or invalid input', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate('not a date')).toBe('');
  });
});

describe('fitTextWidth', () => {
  it('sizes for the longest text and never exceeds the screen', () => {
    expect(fitTextWidth(['All statuses', 'Active'], '3rem')).toBe(
      'min(calc(100vw - 6rem), calc(12ch + 3rem))',
    );
  });
});

describe('getFiscalYearRange', () => {
  it('uses the configured start month', () => {
    const { start, end } = getFiscalYearRange(new Date(2026, 1, 10), 4);
    expect(start).toEqual(new Date(2025, 3, 1));
    expect(end.getFullYear()).toBe(2026);
    expect(end.getMonth()).toBe(2);
    expect(end.getDate()).toBe(31);
  });
});

describe('formatDuration', () => {
  it('writes minutes as hours and zero-padded minutes', () => {
    expect(formatDuration(2300)).toBe('38h 20m');
    expect(formatDuration(45)).toBe('0h 45m');
    expect(formatDuration(-135)).toBe('-2h 15m');
  });
});

describe('toCsv', () => {
  it('escapes quotes, separators and spreadsheet formulas', () => {
    const csv = toCsv(
      [{ name: 'Doe, "Jo"', note: '=HYPERLINK("x")' }],
      [
        { header: 'Name', value: (row) => row.name },
        { header: 'Note', value: (row) => row.note },
      ],
    );
    expect(csv).toBe('Name,Note\r\n"Doe, ""Jo""","\'=HYPERLINK(""x"")"');
  });
});

describe('safe URLs', () => {
  it('blocks script URLs', () => {
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('/employees')).toBe(true);
    expect(isSafeUrl('https://example.com')).toBe(true);
  });

  it('only returns in-app paths after sign-in', () => {
    expect(getSafeReturnPath('/employees?q=a', '/')).toBe('/employees?q=a');
    expect(getSafeReturnPath('//evil.com', '/')).toBe('/');
    expect(getSafeReturnPath('https://evil.com', '/')).toBe('/');
    expect(getSafeReturnPath('/\\evil.com', '/')).toBe('/');
    expect(getSafeReturnPath(null, '/home')).toBe('/home');
  });
});
