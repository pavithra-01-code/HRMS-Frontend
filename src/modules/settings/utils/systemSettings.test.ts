import { describe, expect, it } from 'vitest';

import { isValidIpOrCidr, mfaCoverage, nextBackupAt, weekStartFromIndex } from './systemSettings';

describe('isValidIpOrCidr', () => {
  it('accepts IPv4 addresses and CIDR ranges', () => {
    expect(isValidIpOrCidr('203.0.113.10')).toBe(true);
    expect(isValidIpOrCidr('10.20.0.0/16')).toBe(true);
    expect(isValidIpOrCidr(' 0.0.0.0/0 ')).toBe(true);
  });

  it('rejects malformed values', () => {
    expect(isValidIpOrCidr('256.1.1.1')).toBe(false);
    expect(isValidIpOrCidr('10.0.0')).toBe(false);
    expect(isValidIpOrCidr('10.0.0.1/33')).toBe(false);
    expect(isValidIpOrCidr('10.0.0.01')).toBe(false);
    expect(isValidIpOrCidr('10.0.0.1/8/2')).toBe(false);
    expect(isValidIpOrCidr('office')).toBe(false);
  });
});

describe('mfaCoverage', () => {
  it('weighs roles by their users', () => {
    expect(
      mfaCoverage([
        { role: 'SUPER_ADMIN', mode: 'REQUIRED', users: 2 },
        { role: 'HR_ADMIN', mode: 'REQUIRED', users: 3 },
        { role: 'MEMBER', mode: 'OPTIONAL', users: 15 },
      ]),
    ).toBe(25);
    expect(mfaCoverage([])).toBe(0);
  });
});

describe('weekStartFromIndex', () => {
  it('maps the locale index to a day', () => {
    expect(weekStartFromIndex(1)).toBe('MONDAY');
    expect(weekStartFromIndex(0)).toBe('SUNDAY');
    expect(weekStartFromIndex(3)).toBe('MONDAY');
  });
});

describe('nextBackupAt', () => {
  // Thursday 8 October 2026, 20:14.
  const now = new Date(2026, 9, 8, 20, 14);

  it('schedules hourly and six-hourly backups', () => {
    expect(nextBackupAt('HOURLY', '02:00', now)).toEqual(new Date(2026, 9, 8, 21, 0));
    expect(nextBackupAt('EVERY_6_HOURS', '02:00', now)).toEqual(new Date(2026, 9, 9, 0, 0));
  });

  it('schedules daily backups today or tomorrow', () => {
    expect(nextBackupAt('DAILY', '02:00', now)).toEqual(new Date(2026, 9, 9, 2, 0));
    expect(nextBackupAt('DAILY', '22:30', now)).toEqual(new Date(2026, 9, 8, 22, 30));
  });

  it('schedules weekly backups on Sunday', () => {
    expect(nextBackupAt('WEEKLY', '02:00', now)).toEqual(new Date(2026, 9, 11, 2, 0));
    const sundayLate = new Date(2026, 9, 11, 3, 0);
    expect(nextBackupAt('WEEKLY', '02:00', sundayLate)).toEqual(new Date(2026, 9, 18, 2, 0));
  });
});
