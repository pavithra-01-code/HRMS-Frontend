import { describe, expect, it } from 'vitest';

import {
  crossesMidnight,
  formatDuration,
  fromMinutes,
  isValidTime,
  isWeeklyOff,
  leaveQuotaLabel,
  netShiftMinutes,
  shiftSpanMinutes,
  toMinutes,
  workingDaysInMonth,
} from './timeMasters';

describe('shift duration', () => {
  it('parses HH:mm', () => {
    expect(toMinutes('09:30')).toBe(570);
    expect(Number.isNaN(toMinutes('24:00'))).toBe(true);
    expect(isValidTime('7:00')).toBe(false);
  });

  it('formats minutes back to HH:mm, wrapping past midnight', () => {
    expect(fromMinutes(585)).toBe('09:45');
    expect(fromMinutes(24 * 60 + 30)).toBe('00:30');
    expect(fromMinutes(-30)).toBe('23:30');
  });

  it('measures day shifts', () => {
    expect(shiftSpanMinutes('09:30', '18:30')).toBe(540);
    expect(netShiftMinutes('09:30', '18:30', 60)).toBe(480);
    expect(crossesMidnight('09:30', '18:30')).toBe(false);
  });

  it('wraps overnight shifts past midnight', () => {
    expect(crossesMidnight('22:00', '07:00')).toBe(true);
    expect(shiftSpanMinutes('22:00', '07:00')).toBe(540);
    expect(netShiftMinutes('22:00', '07:00', 60)).toBe(480);
    expect(shiftSpanMinutes('14:00', '00:00')).toBe(600);
  });

  it('treats equal start and end as a 24-hour shift and guards bad input', () => {
    expect(shiftSpanMinutes('08:00', '08:00')).toBe(1440);
    expect(shiftSpanMinutes('bad', '08:00')).toBe(0);
    expect(netShiftMinutes('09:00', '10:00', 90)).toBe(0);
  });

  it('formats durations', () => {
    expect(formatDuration(480)).toBe('8h');
    expect(formatDuration(510)).toBe('8h 30m');
    expect(formatDuration(45)).toBe('45m');
  });
});

describe('leaveQuotaLabel', () => {
  it('shows weeks for long statutory leave and days otherwise', () => {
    expect(leaveQuotaLabel({ annualQuota: 182, paid: true, accrual: 'NONE' })).toBe('26 weeks');
    expect(leaveQuotaLabel({ annualQuota: 18, paid: true, accrual: 'MONTHLY' })).toBe('18 days');
    expect(leaveQuotaLabel({ annualQuota: 1, paid: true, accrual: 'NONE' })).toBe('1 day');
    expect(leaveQuotaLabel({ annualQuota: 14, paid: true, accrual: 'NONE' })).toBe('14 days');
  });

  it('labels event-based and unlimited leave', () => {
    expect(leaveQuotaLabel({ annualQuota: 0, paid: true, accrual: 'NONE' })).toBe(
      'Earned per event',
    );
    expect(leaveQuotaLabel({ annualQuota: 0, paid: false, accrual: 'NONE' })).toBe('Unlimited');
  });
});

describe('weekly offs', () => {
  // October 2026: starts on a Thursday; Saturdays 3, 10, 17, 24, 31; Sundays 4, 11, 18, 25.
  const OCTOBER = 9;

  it('identifies 2nd and 4th Saturdays', () => {
    expect(isWeeklyOff('SECOND_FOURTH_SAT', 2026, OCTOBER, 10)).toBe(true);
    expect(isWeeklyOff('SECOND_FOURTH_SAT', 2026, OCTOBER, 24)).toBe(true);
    expect(isWeeklyOff('SECOND_FOURTH_SAT', 2026, OCTOBER, 3)).toBe(false);
    expect(isWeeklyOff('SUNDAY', 2026, OCTOBER, 10)).toBe(false);
    expect(isWeeklyOff('SUNDAY', 2026, OCTOBER, 11)).toBe(true);
  });

  it('counts working days per pattern', () => {
    expect(workingDaysInMonth('SAT_SUN', 2026, OCTOBER)).toBe(22);
    expect(workingDaysInMonth('SECOND_FOURTH_SAT', 2026, OCTOBER)).toBe(25);
    expect(workingDaysInMonth('SUNDAY', 2026, OCTOBER)).toBe(27);
    expect(workingDaysInMonth('ROTATIONAL', 2026, OCTOBER)).toBe(22);
  });
});
