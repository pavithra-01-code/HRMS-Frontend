import { describe, expect, it } from 'vitest';

import type { BackgroundJob, JobRun } from '../types/system.types';

import {
  averageUptime,
  cronToWords,
  formatDuration,
  logLevelOf,
  overallStatus,
  recentFailures,
  uptimeFromDowntime,
  uptimeTone,
} from './systemHealth';

describe('uptime', () => {
  it('turns daily downtime into an uptime percentage, never rounding up to 100', () => {
    expect(uptimeFromDowntime(Array.from({ length: 30 }, () => 0))).toBe(100);
    // 43.2 minutes over 30 days is 0.1% downtime.
    expect(uptimeFromDowntime([43.2, ...Array.from({ length: 29 }, () => 0)])).toBe(99.9);
    expect(uptimeFromDowntime([1, ...Array.from({ length: 29 }, () => 0)])).toBe(99.99);
    expect(uptimeFromDowntime([])).toBe(100);
  });

  it('averages across services and grades against the SLA', () => {
    expect(averageUptime([{ uptime: 100 }, { uptime: 99.5 }])).toBe(99.75);
    expect(uptimeTone(99.95)).toBe('success');
    expect(uptimeTone(99.7)).toBe('warning');
    expect(uptimeTone(98.2)).toBe('danger');
  });
});

describe('overallStatus', () => {
  it('rolls up to the worst service status', () => {
    expect(overallStatus([])).toBe('OPERATIONAL');
    expect(overallStatus([{ status: 'OPERATIONAL' }, { status: 'DEGRADED' }])).toBe('DEGRADED');
    expect(
      overallStatus([{ status: 'OUTAGE' }, { status: 'DEGRADED' }, { status: 'OPERATIONAL' }]),
    ).toBe('OUTAGE');
  });
});

describe('cronToWords', () => {
  it('describes interval schedules', () => {
    expect(cronToWords('*/15 * * * *')).toBe('Every 15 minutes');
    expect(cronToWords('*/1 * * * *')).toBe('Every minute');
    expect(cronToWords('0 * * * *')).toBe('Every hour');
    expect(cronToWords('30 * * * *')).toBe('Every hour at :30');
    expect(cronToWords('0 */6 * * *')).toBe('Every 6 hours');
  });

  it('describes daily, weekly and monthly schedules', () => {
    expect(cronToWords('30 2 * * *')).toBe('Daily at 02:30');
    expect(cronToWords('0 9 * * 1-5')).toBe('Weekdays at 09:00');
    expect(cronToWords('0 6 * * 1')).toBe('Every Monday at 06:00');
    expect(cronToWords('0 6 * * 0')).toBe('Every Sunday at 06:00');
    expect(cronToWords('0 1 1 * *')).toBe('Monthly on the 1st at 01:00');
    expect(cronToWords('15 23 22 * *')).toBe('Monthly on the 22nd at 23:15');
    expect(cronToWords('0 0 11 * *')).toBe('Monthly on the 11th at 00:00');
  });

  it('returns anything it does not recognise unchanged', () => {
    expect(cronToWords('0 0 1 1 *')).toBe('0 0 1 1 *');
    expect(cronToWords('0 9 * * 1,3')).toBe('0 9 * * 1,3');
    expect(cronToWords('not a cron')).toBe('not a cron');
  });
});

const run = (startedAt: string, status: JobRun['status']): JobRun => ({
  id: startedAt,
  startedAt,
  durationSec: 30,
  status,
  log: [],
});

const job = (id: string, runs: JobRun[]): BackgroundJob => ({
  id,
  name: id,
  description: '',
  cron: '0 * * * *',
  status: runs[0]?.status ?? 'SUCCESS',
  paused: false,
  runs,
});

describe('recentFailures', () => {
  it('counts failed runs inside the window and the jobs they belong to', () => {
    const now = new Date('2026-10-08T12:00:00.000Z');
    const jobs = [
      job('sync', [
        run('2026-10-08T11:00:00.000Z', 'FAILED'),
        run('2026-10-08T05:00:00.000Z', 'FAILED'),
        run('2026-10-06T05:00:00.000Z', 'FAILED'),
      ]),
      job('backup', [run('2026-10-08T02:00:00.000Z', 'SUCCESS')]),
      job('digest', [run('2026-10-07T13:00:00.000Z', 'FAILED')]),
    ];
    expect(recentFailures(jobs, 24, now)).toEqual({ failures: 3, affected: 2 });
  });
});

describe('logLevelOf', () => {
  it('reads the level after the timestamp and defaults to INFO', () => {
    expect(logLevelOf('06:15:37 WARN  Pune: device did not answer')).toBe('WARN');
    expect(logLevelOf('06:16:07 ERROR connect ETIMEDOUT')).toBe('ERROR');
    expect(logLevelOf('06:15:02 INFO  Starting sync')).toBe('INFO');
    expect(logLevelOf('Sync finished without an ERROR')).toBe('INFO');
  });
});

describe('formatDuration', () => {
  it('uses the largest sensible units', () => {
    expect(formatDuration(42)).toBe('42s');
    expect(formatDuration(120)).toBe('2m');
    expect(formatDuration(135)).toBe('2m 15s');
    expect(formatDuration(3725)).toBe('1h 2m');
  });
});
