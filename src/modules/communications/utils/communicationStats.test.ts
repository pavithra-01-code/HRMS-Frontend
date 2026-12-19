import { describe, expect, it } from 'vitest';

import type { Announcement, Policy } from '../types/communications.types';

import {
  ackRate,
  ackState,
  byPinnedThenNewest,
  nextVersion,
  overallAckRate,
  pendingAcks,
  readRate,
} from './communicationStats';

const policy = (overrides: Partial<Policy>): Policy => ({
  id: 'p',
  title: 'Code of conduct',
  category: 'CONDUCT',
  owner: 'HR',
  summary: '',
  version: '2.3',
  effectiveFrom: '2026-01-01',
  requiresAck: true,
  assigned: 200,
  acknowledged: 150,
  history: [],
  ...overrides,
});

const announcement = (overrides: Partial<Announcement>): Announcement => ({
  id: 'a',
  title: 'News',
  body: '',
  category: 'COMPANY',
  status: 'PUBLISHED',
  audience: 'Everyone',
  audienceSize: 80,
  readCount: 60,
  author: 'HR',
  publishAt: '2026-10-01T09:00:00.000Z',
  pinned: false,
  ...overrides,
});

describe('policy acknowledgement', () => {
  it('measures acknowledgement against the people assigned', () => {
    expect(ackRate(policy({}))).toBe(75);
    expect(pendingAcks(policy({}))).toBe(50);
    expect(pendingAcks(policy({ requiresAck: false }))).toBe(0);
  });

  it('classifies progress against the compliance target', () => {
    expect(ackState(policy({}))).toBe('BEHIND');
    expect(ackState(policy({ acknowledged: 192 }))).toBe('ON_TRACK');
    expect(ackState(policy({ acknowledged: 200 }))).toBe('COMPLETE');
    expect(ackState(policy({ requiresAck: false }))).toBe('INFO_ONLY');
  });

  it('ignores read-only policies in the overall rate', () => {
    expect(
      overallAckRate([
        policy({ assigned: 100, acknowledged: 90 }),
        policy({ assigned: 100, acknowledged: 70 }),
        policy({ requiresAck: false, assigned: 100, acknowledged: 0 }),
      ]),
    ).toBe(80);
  });
});

describe('nextVersion', () => {
  it('bumps the minor or major number', () => {
    expect(nextVersion('2.3', false)).toBe('2.4');
    expect(nextVersion('2.3', true)).toBe('3.0');
  });
});

describe('announcements', () => {
  it('computes the read rate', () => {
    expect(readRate(announcement({}))).toBe(75);
    expect(readRate(announcement({ audienceSize: 0, readCount: 0 }))).toBe(0);
  });

  it('puts pinned announcements first, then the newest', () => {
    const older = announcement({ id: 'older', publishAt: '2026-09-01T09:00:00.000Z' });
    const newer = announcement({ id: 'newer' });
    const pinned = announcement({
      id: 'pinned',
      pinned: true,
      publishAt: '2026-08-01T09:00:00.000Z',
    });
    expect([older, newer, pinned].sort(byPinnedThenNewest).map((item) => item.id)).toEqual([
      'pinned',
      'newer',
      'older',
    ]);
  });
});
