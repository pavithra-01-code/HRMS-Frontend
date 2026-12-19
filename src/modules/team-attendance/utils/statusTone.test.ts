import { describe, expect, it } from 'vitest';

import { isClockedInRow, teamAttendanceStatusLabel, teamAttendanceTone } from './statusTone';

describe('teamAttendanceTone', () => {
  it('maps known statuses', () => {
    expect(teamAttendanceTone('Present')).toBe('success');
    expect(teamAttendanceTone('Late')).toBe('warning');
    expect(teamAttendanceTone('Absent')).toBe('danger');
    expect(teamAttendanceTone('OnLeave')).toBe('neutral');
    expect(teamAttendanceTone('Not Marked')).toBe('warning');
  });

  it('falls back for unknown statuses', () => {
    expect(teamAttendanceTone('SomethingElse')).toBe('neutral');
    expect(teamAttendanceTone(null)).toBe('neutral');
  });
});

describe('teamAttendanceStatusLabel', () => {
  it('humanises OnLeave', () => {
    expect(teamAttendanceStatusLabel('OnLeave')).toBe('On Leave');
  });
});

describe('isClockedInRow', () => {
  it('requires Present/Late with a clock-in', () => {
    expect(isClockedInRow('Present', '09:15')).toBe(true);
    expect(isClockedInRow('Late', '09:40')).toBe(true);
    expect(isClockedInRow('Present', null)).toBe(false);
    expect(isClockedInRow('Absent', '09:15')).toBe(false);
  });
});
