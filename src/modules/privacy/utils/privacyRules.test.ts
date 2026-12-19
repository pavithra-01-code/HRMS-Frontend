import { describe, expect, it } from 'vitest';

import type { DataRequest } from '../types/privacy.types';

import {
  allStepsDone,
  byDeadline,
  consentRate,
  dueDateFor,
  formatRetention,
  overallConsentRate,
  purgeDate,
  recordsDueForPurge,
  requestSla,
  slaCountdown,
} from './privacyRules';

const NOW = new Date('2026-10-08T10:00:00');

function request(overrides: Partial<DataRequest> = {}): DataRequest {
  return {
    id: 'r1',
    reference: 'DSR-2026-0001',
    requester: {
      id: 'p1',
      code: 'EMP-1001',
      fullName: 'Ananya Rao',
      email: 'ananya@mail.com',
      kind: 'EMPLOYEE',
    },
    type: 'ACCESS',
    status: 'NEW',
    channel: 'Self-service portal',
    details: '',
    receivedOn: '2026-09-20',
    dueOn: '2026-10-20',
    completedSteps: [],
    ...overrides,
  };
}

describe('request SLA', () => {
  it('gives every request the statutory 30 days', () => {
    expect(dueDateFor('2026-09-20')).toBe('2026-10-20');
    expect(dueDateFor('2026-02-10')).toBe('2026-03-12');
  });

  it('classifies open requests by days left', () => {
    expect(requestSla(request(), NOW)).toBe('ON_TRACK');
    expect(requestSla(request({ dueOn: '2026-10-15' }), NOW)).toBe('DUE_SOON');
    expect(requestSla(request({ dueOn: '2026-10-08' }), NOW)).toBe('DUE_SOON');
    expect(requestSla(request({ dueOn: '2026-10-07', status: 'IN_PROGRESS' }), NOW)).toBe(
      'OVERDUE',
    );
  });

  it('judges closed requests by when they were closed', () => {
    const closed = { status: 'COMPLETED' as const, dueOn: '2026-10-01' };
    expect(requestSla(request({ ...closed, closedOn: '2026-09-28' }), NOW)).toBe('CLOSED_ON_TIME');
    expect(requestSla(request({ ...closed, closedOn: '2026-10-03' }), NOW)).toBe('CLOSED_LATE');
  });

  it('counts down in days', () => {
    expect(slaCountdown(request(), NOW)).toBe('12 days left');
    expect(slaCountdown(request({ dueOn: '2026-10-08' }), NOW)).toBe('Due today');
    expect(slaCountdown(request({ dueOn: '2026-10-07' }), NOW)).toBe('1 day overdue');
    expect(slaCountdown(request({ status: 'REJECTED', closedOn: '2026-09-29' }), NOW)).toBe(
      'Closed in 9 days',
    );
  });

  it('needs every step before completion and sorts by deadline', () => {
    expect(allStepsDone(request({ completedSteps: ['VERIFY_IDENTITY'] }))).toBe(false);
    expect(
      allStepsDone(
        request({
          completedSteps: [
            'VERIFY_IDENTITY',
            'LOCATE_DATA',
            'REVIEW_LEGAL_HOLD',
            'FULFIL',
            'NOTIFY',
          ],
        }),
      ),
    ).toBe(true);
    const later = request({ id: 'later', dueOn: '2026-10-30' });
    const sooner = request({ id: 'sooner', dueOn: '2026-10-10' });
    const done = request({ id: 'done', status: 'COMPLETED', closedOn: '2026-10-01' });
    expect([done, later, sooner].sort(byDeadline).map((item) => item.id)).toEqual([
      'sooner',
      'later',
      'done',
    ]);
  });
});

describe('retention', () => {
  it('purges at the end of the start month plus the retention period', () => {
    expect(purgeDate('2026-04', 6)).toBe('2026-10-30');
    expect(purgeDate('2018-10', 96)).toBe('2026-10-31');
  });

  it('counts records due within the window, including overdue ones', () => {
    const buckets = [
      { month: '2026-03', count: 40 },
      { month: '2026-04', count: 55 },
      { month: '2026-05', count: 70 },
    ];
    expect(recordsDueForPurge(buckets, 6, NOW, 30)).toBe(95);
    expect(recordsDueForPurge(buckets, 12, NOW, 30)).toBe(0);
    expect(recordsDueForPurge(buckets, 3, NOW, 30)).toBe(165);
  });

  it('formats periods in years and months', () => {
    expect(formatRetention(6)).toBe('6 months');
    expect(formatRetention(96)).toBe('8 years');
    expect(formatRetention(30)).toBe('2 years 6 months');
    expect(formatRetention(13)).toBe('1 year 1 month');
  });
});

describe('consent', () => {
  it('computes per-purpose and overall rates', () => {
    expect(consentRate({ granted: 45, total: 60 })).toBe(75);
    expect(consentRate({ granted: 0, total: 0 })).toBe(0);
    expect(
      overallConsentRate([
        { id: 'a', purpose: 'A', description: '', granted: 50, total: 100, optional: true },
        { id: 'b', purpose: 'B', description: '', granted: 90, total: 100, optional: false },
      ]),
    ).toBe(70);
  });
});
