import { describe, expect, it } from 'vitest';

import type { Ticket } from '../types/helpdesk.types';

import { byUrgency, inView, slaCountdown, slaState } from './ticketSla';

const NOW = new Date('2026-10-08T10:00:00');

function ticket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: 't1',
    number: 'HR-1',
    subject: 'Payslip query',
    category: 'PAYROLL',
    priority: 'MEDIUM',
    status: 'OPEN',
    requester: { id: 'e1', code: 'EMP-1', fullName: 'Test' },
    requesterDetail: 'Engineer · Engineering',
    createdAt: '2026-10-08T08:00:00',
    updatedAt: '2026-10-08T08:00:00',
    slaDueAt: '2026-10-08T15:00:00',
    messages: [],
    ...overrides,
  };
}

describe('ticket SLA', () => {
  it('classifies open tickets by time left', () => {
    expect(slaState(ticket(), NOW)).toBe('ON_TRACK');
    expect(slaState(ticket({ slaDueAt: '2026-10-08T11:30:00' }), NOW)).toBe('DUE_SOON');
    expect(slaState(ticket({ slaDueAt: '2026-10-08T09:00:00' }), NOW)).toBe('BREACHED');
  });

  it('judges resolved tickets by when they were resolved', () => {
    const resolved = { status: 'RESOLVED' as const, slaDueAt: '2026-10-08T09:00:00' };
    expect(slaState(ticket({ ...resolved, resolvedAt: '2026-10-08T08:30:00' }), NOW)).toBe('MET');
    expect(slaState(ticket({ ...resolved, resolvedAt: '2026-10-08T09:30:00' }), NOW)).toBe(
      'MISSED',
    );
  });

  it('counts down and sorts by urgency', () => {
    expect(slaCountdown(ticket(), NOW)).toBe('5h left');
    expect(slaCountdown(ticket({ slaDueAt: '2026-10-08T09:15:00' }), NOW)).toBe('45m overdue');
    const later = ticket({ id: 'a', slaDueAt: '2026-10-09T10:00:00' });
    const sooner = ticket({ id: 'b', slaDueAt: '2026-10-08T11:00:00' });
    const done = ticket({ id: 'c', status: 'RESOLVED' });
    expect([later, done, sooner].sort(byUrgency).map((item) => item.id)).toEqual(['b', 'a', 'c']);
  });

  it('filters queue views', () => {
    expect(inView('MINE', ticket({ assignee: 'Priya' }), 'Priya')).toBe(true);
    expect(inView('UNASSIGNED', ticket({ assignee: 'Priya' }), 'Priya')).toBe(false);
    expect(inView('RESOLVED', ticket({ status: 'RESOLVED' }), 'Priya')).toBe(true);
  });
});
