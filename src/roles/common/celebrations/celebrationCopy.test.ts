import { describe, expect, it } from 'vitest';

import {
  celebrationLabel,
  celebrationYearsLabel,
  dayHeading,
  groupCelebrations,
  previewCelebrations,
} from './celebrationCopy';
import type { CelebrationItem } from './celebrationTypes';

function item(overrides: Partial<CelebrationItem> = {}): CelebrationItem {
  return {
    eventId: 'Birthday:1:2026-10-22',
    employeeId: '1',
    employeeName: 'Priya Shah',
    firstName: 'Priya',
    employeeCode: 'ABS-014',
    kind: 'Birthday',
    eventDate: '2026-10-22',
    years: 32,
    isToday: true,
    wished: false,
    isSelf: false,
    defaultGreeting: 'Happy Birthday, Priya!',
    ...overrides,
  };
}

describe('celebrationCopy', () => {
  it('labels birthday and anniversary events', () => {
    expect(celebrationLabel('Birthday')).toBe('Birthday');
    expect(celebrationLabel('WorkAnniversary')).toBe('Work anniversary');
    expect(celebrationYearsLabel(item())).toBe('Turns 32');
    expect(celebrationYearsLabel(item({ kind: 'WorkAnniversary', years: 4 }))).toBe('4 years with us');
    expect(celebrationYearsLabel(item({ kind: 'WorkAnniversary', years: 0 }))).toBe('Joining day');
  });

  it('groups upcoming dates and names today', () => {
    const grouped = groupCelebrations([
      item(),
      item({ eventId: 'b2', eventDate: '2026-10-23', employeeName: 'Rahul' }),
      item({ eventId: 'b3', eventDate: '2026-10-23', employeeName: 'Meera' }),
    ]);
    expect(grouped).toHaveLength(2);
    expect(grouped[1]?.[1]).toHaveLength(2);
    expect(dayHeading('2026-10-22', new Date(2026, 9, 22))).toBe('Today');
    expect(dayHeading('2026-10-23', new Date(2026, 9, 22))).toBe('Tomorrow');
  });

  it('keeps today first in a compact preview', () => {
    const preview = previewCelebrations(
      [
        item({ eventId: 'u1', eventDate: '2026-10-24', isToday: false, employeeName: 'Later' }),
        item({ eventId: 't1', isToday: true, employeeName: 'Today' }),
        item({ eventId: 'u2', eventDate: '2026-10-23', isToday: false, employeeName: 'Soon' }),
      ],
      2,
    );
    expect(preview.map((row) => row.employeeName)).toEqual(['Today', 'Later']);
  });
});
