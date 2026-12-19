import { describe, expect, it } from 'vitest';

import { AUDIT_SEVERITIES, MASKED_VALUE } from '../constants/audit.constants';
import type { AuditEvent } from '../types/audit.types';

import {
  activityBuckets,
  buildDiff,
  matchesAuditFilters,
  needsReview,
  oneOf,
  rangeForPreset,
  summarizeAudit,
} from './auditTrail';

const NOW = new Date('2026-10-08T15:00:00');

function event(overrides: Partial<AuditEvent> = {}): AuditEvent {
  return {
    id: 'e1',
    timestamp: '2026-10-08T09:15:00',
    module: 'EMPLOYEE',
    action: 'UPDATE',
    severity: 'INFO',
    actor: { id: 'a1', name: 'Meera Nair', role: 'HR admin' },
    summary: 'Updated employee profile',
    entityType: 'Employee',
    entityId: 'emp-1',
    entityLabel: 'Arjun Patel (EMP-1001)',
    ipAddress: '103.21.58.14',
    location: 'Bengaluru, IN',
    device: 'Chrome 129 · Windows 11',
    requestId: 'req-1',
    changes: [],
    ...overrides,
  };
}

describe('date presets', () => {
  it('builds inclusive ranges that end today', () => {
    expect(rangeForPreset('TODAY', NOW)).toEqual({ from: '2026-10-08', to: '2026-10-08' });
    expect(rangeForPreset('LAST_7_DAYS', NOW)).toEqual({ from: '2026-10-02', to: '2026-10-08' });
    expect(rangeForPreset('LAST_30_DAYS', NOW)).toEqual({ from: '2026-09-09', to: '2026-10-08' });
  });

  it('narrows URL values to the allowed ones', () => {
    expect(oneOf(AUDIT_SEVERITIES, 'CRITICAL')).toBe('CRITICAL');
    expect(oneOf(AUDIT_SEVERITIES, 'FATAL')).toBeUndefined();
    expect(oneOf(AUDIT_SEVERITIES, undefined)).toBeUndefined();
  });
});

describe('buildDiff', () => {
  it('lists only changed fields, including added and removed ones', () => {
    expect(
      buildDiff(
        { Designation: 'Engineer', Location: 'Pune', Manager: 'Rahul Rao' },
        { Designation: 'Senior Engineer', Location: 'Pune', Phone: '+91 98450 12345' },
      ),
    ).toEqual([
      { field: 'Designation', before: 'Engineer', after: 'Senior Engineer', sensitive: false },
      { field: 'Phone', before: null, after: '+91 98450 12345', sensitive: false },
      { field: 'Manager', before: 'Rahul Rao', after: null, sensitive: false },
    ]);
  });

  it('masks sensitive values but keeps empty ones visible', () => {
    expect(
      buildDiff({ 'Bank account': null }, { 'Bank account': '50100234567812' }, ['Bank account']),
    ).toEqual([{ field: 'Bank account', before: null, after: MASKED_VALUE, sensitive: true }]);
  });
});

describe('filtering and summaries', () => {
  const range = { from: '2026-10-02', to: '2026-10-08' };

  it('applies every filter and searches across the visible columns', () => {
    expect(matchesAuditFilters(event(), range)).toBe(true);
    expect(matchesAuditFilters(event({ timestamp: '2026-09-30T10:00:00' }), range)).toBe(false);
    expect(matchesAuditFilters(event(), { ...range, module: 'PAYROLL' })).toBe(false);
    expect(matchesAuditFilters(event(), { ...range, actorId: 'a1', search: 'arjun' })).toBe(true);
    expect(matchesAuditFilters(event(), { ...range, search: '103.21' })).toBe(true);
    expect(matchesAuditFilters(event(), { ...range, search: 'payslip' })).toBe(false);
  });

  it('buckets by hour for one day and by day otherwise', () => {
    const events = [
      event(),
      event({ id: 'e2', timestamp: '2026-10-08T09:45:00', severity: 'CRITICAL' }),
      event({ id: 'e3', timestamp: '2026-10-07T18:00:00', severity: 'NOTICE' }),
    ];
    const hourly = activityBuckets(events, '2026-10-08', '2026-10-08');
    expect(hourly.granularity).toBe('HOUR');
    expect(hourly.activity).toHaveLength(24);
    expect(hourly.activity[9]).toEqual({ label: '09:00', info: 1, notice: 0, critical: 1 });

    const daily = activityBuckets(events, '2026-10-07', '2026-10-08');
    expect(daily.activity).toEqual([
      { label: '2026-10-07', info: 0, notice: 1, critical: 0 },
      { label: '2026-10-08', info: 1, notice: 0, critical: 1 },
    ]);
  });

  it('counts critical events awaiting review, actors and data egress', () => {
    const summary = summarizeAudit(
      [
        event({ severity: 'CRITICAL' }),
        event({
          id: 'e2',
          severity: 'CRITICAL',
          review: { by: 'Admin', at: '2026-10-08T10:00:00', note: 'Expected' },
        }),
        event({
          id: 'e3',
          action: 'EXPORT',
          module: 'PAYROLL',
          actor: { id: 'a2', name: 'B', role: 'x' },
        }),
      ],
      range.from,
      range.to,
    );
    expect(summary).toMatchObject({
      total: 3,
      critical: 2,
      criticalOpen: 1,
      uniqueActors: 2,
      egress: 1,
    });
    expect(summary.byModule).toEqual([
      { module: 'EMPLOYEE', count: 2 },
      { module: 'PAYROLL', count: 1 },
    ]);
    expect(needsReview(event({ severity: 'CRITICAL' }))).toBe(true);
    expect(needsReview(event())).toBe(false);
  });
});
