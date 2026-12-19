import {
  addHours,
  addMinutes,
  format,
  nextSunday,
  startOfDay,
  startOfHour,
  subDays,
  subHours,
  subMinutes,
} from 'date-fns';

import type {
  JobStatus,
  ServiceKey,
  ServiceStatus,
} from '@/modules/system/constants/system.constants';
import type {
  BackgroundJob,
  JobRun,
  QueueDepth,
  ResponseTimePoint,
  ServiceHealth,
  TimelineEvent,
} from '@/modules/system/types/system.types';
import { uptimeFromDowntime } from '@/modules/system/utils/systemHealth';

import { between, createRandom } from './random';

const SYSTEM_SEED = 7731;
const UPTIME_DAYS = 30;
const HISTORY_RUNS = 8;
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
/** A manual or retried run finishes this long after it starts. */
export const JOB_RUN_MS = 6000;
/** Office hours in IST, when traffic and latency peak. */
const BUSY_HOURS = { from: 9, to: 19 } as const;

interface ServiceSeed {
  key: ServiceKey;
  name: string;
  description: string;
  status: ServiceStatus;
  latencyP95Ms: number;
  /** Minutes down on specific days back, e.g. { 9: 38 }. */
  outages: Record<number, number>;
  note?: string;
}

const SERVICE_SEEDS: ServiceSeed[] = [
  {
    key: 'api',
    name: 'Core API',
    description: 'REST API behind the web and mobile apps',
    status: 'OPERATIONAL',
    latencyP95Ms: 240,
    outages: { 17: 6 },
  },
  {
    key: 'auth',
    name: 'Authentication',
    description: 'Sign-in, SSO and session tokens',
    status: 'OPERATIONAL',
    latencyP95Ms: 130,
    outages: {},
  },
  {
    key: 'database',
    name: 'Database',
    description: 'Primary PostgreSQL cluster with a read replica',
    status: 'OPERATIONAL',
    latencyP95Ms: 38,
    outages: { 14: 4 },
  },
  {
    key: 'storage',
    name: 'File storage',
    description: 'Documents, payslips and photos, Mumbai region',
    status: 'OPERATIONAL',
    latencyP95Ms: 190,
    outages: { 9: 38 },
  },
  {
    key: 'messaging',
    name: 'Email & SMS',
    description: 'Transactional email and OTP / alert SMS',
    status: 'OPERATIONAL',
    latencyP95Ms: 640,
    outages: { 21: 52 },
  },
  {
    key: 'payroll',
    name: 'Payroll engine',
    description: 'Gross-to-net, statutory and TDS calculations',
    status: 'OPERATIONAL',
    latencyP95Ms: 420,
    outages: {},
  },
  {
    key: 'ai',
    name: 'AI gateway',
    description: 'Server-side proxy to the AI provider; keys stay on the server',
    status: 'OPERATIONAL',
    latencyP95Ms: 760,
    outages: { 5: 11 },
  },
  {
    key: 'biometric',
    name: 'Biometric sync',
    description: 'Attendance devices across Bengaluru, Mumbai, Hyderabad and Pune',
    status: 'DEGRADED',
    latencyP95Ms: 2100,
    outages: { 0: 190, 12: 25 },
    note: '2 of 9 devices in Pune are not reporting',
  },
];

export function createServices(): ServiceHealth[] {
  return SERVICE_SEEDS.map(({ outages, ...seed }) => {
    const dailyDowntime = Array.from(
      { length: UPTIME_DAYS },
      (_, index) => outages[UPTIME_DAYS - 1 - index] ?? 0,
    );
    return { ...seed, dailyDowntime, uptime: uptimeFromDowntime(dailyDowntime) };
  });
}

export function createResponseTimes(now = new Date()): ResponseTimePoint[] {
  const random = createRandom(SYSTEM_SEED);
  const current = startOfHour(now);
  return Array.from({ length: 24 }, (_, index) => {
    const hour = subHours(current, 23 - index);
    const busy = hour.getHours() >= BUSY_HOURS.from && hour.getHours() < BUSY_HOURS.to;
    const p50 = between(random, 90, 120) + (busy ? between(random, 25, 45) : 0);
    // The Pune device timeouts this morning held API workers and pushed tail latency up.
    const spike = index === 20 ? 2.6 : 1;
    return {
      hour: hour.toISOString(),
      p50,
      p95: Math.round(p50 * (1.9 + random() * 0.4) * spike),
    };
  });
}

interface JobSeed {
  id: string;
  name: string;
  description: string;
  cron: string;
  everyMs: number;
  /** How long ago the latest run started. */
  lastRunAgoMs: number;
  durationSec: [number, number];
  status: JobStatus;
  /** Indexes of earlier runs (0 = latest) that failed. */
  failedRuns: readonly number[];
  successLog: (startedAt: Date) => string[];
  failureLog?: (startedAt: Date) => string[];
}

const at = (startedAt: Date, seconds: number) =>
  format(new Date(startedAt.getTime() + seconds * 1000), 'HH:mm:ss');

const PUNE_FAILURE = (startedAt: Date) => [
  `${at(startedAt, 0)} INFO  Starting attendance sync: 9 devices across 4 offices`,
  `${at(startedAt, 2)} INFO  Bengaluru HQ: 3/3 devices synced, 412 punches`,
  `${at(startedAt, 3)} INFO  Mumbai: 2/2 devices synced, 188 punches`,
  `${at(startedAt, 5)} INFO  Hyderabad: 2/2 devices synced, 141 punches`,
  `${at(startedAt, 35)} WARN  Pune: device ZK-PUN-01 (10.20.4.11) did not answer within 30s`,
  `${at(startedAt, 65)} WARN  Pune: device ZK-PUN-02 (10.20.4.12) did not answer within 30s`,
  `${at(startedAt, 65)} ERROR connect ETIMEDOUT 10.20.4.11:4370`,
  `${at(startedAt, 66)} ERROR Sync aborted: 2 devices unreachable, Pune batch rolled back`,
];

const JOB_SEEDS: JobSeed[] = [
  {
    id: 'payroll-calculation',
    name: 'Payroll calculation',
    description: 'Recomputes gross-to-net for the open payroll run',
    cron: '0 2 * * *',
    everyMs: DAY_MS,
    lastRunAgoMs: 9 * HOUR_MS,
    durationSec: [780, 900],
    status: 'SUCCESS',
    failedRuns: [],
    successLog: (startedAt) => [
      `${at(startedAt, 0)} INFO  Loading open run inputs: attendance, LOP and arrears`,
      `${at(startedAt, 420)} INFO  Calculated 61 payslips, 0 exceptions`,
      `${at(startedAt, 840)} INFO  PF, ESI, PT and TDS totals refreshed`,
    ],
  },
  {
    id: 'attendance-sync',
    name: 'Attendance sync',
    description: 'Pulls punches from biometric devices and mobile check-ins',
    cron: '*/15 * * * *',
    everyMs: 15 * MINUTE_MS,
    lastRunAgoMs: 7 * MINUTE_MS,
    durationSec: [40, 70],
    status: 'FAILED',
    failedRuns: [0, 1, 2],
    successLog: (startedAt) => [
      `${at(startedAt, 0)} INFO  Starting attendance sync: 9 devices across 4 offices`,
      `${at(startedAt, 41)} INFO  9/9 devices synced, 803 punches, 12 mobile check-ins`,
    ],
    failureLog: PUNE_FAILURE,
  },
  {
    id: 'leave-accrual',
    name: 'Leave accrual',
    description: 'Credits monthly earned and casual leave to every eligible employee',
    cron: '0 1 1 * *',
    everyMs: 30 * DAY_MS,
    lastRunAgoMs: 7 * DAY_MS,
    durationSec: [95, 140],
    status: 'SUCCESS',
    failedRuns: [],
    successLog: (startedAt) => [
      `${at(startedAt, 0)} INFO  Accruing EL and CL for 61 employees`,
      `${at(startedAt, 98)} INFO  Credited 152.5 days; 3 employees skipped (on probation)`,
    ],
  },
  {
    id: 'email-digest',
    name: 'Email digest',
    description: 'Morning summary of pending approvals and announcements',
    cron: '0 8 * * 1-5',
    everyMs: DAY_MS,
    lastRunAgoMs: 4 * HOUR_MS,
    durationSec: [30, 55],
    status: 'QUEUED',
    failedRuns: [],
    successLog: (startedAt) => [
      `${at(startedAt, 0)} INFO  Building digests for 64 recipients`,
      `${at(startedAt, 38)} INFO  Queued 64 emails for delivery`,
    ],
  },
  {
    id: 'report-scheduler',
    name: 'Report scheduler',
    description: 'Generates scheduled custom reports and emails them as CSV',
    cron: '0 * * * *',
    everyMs: HOUR_MS,
    lastRunAgoMs: 2 * MINUTE_MS,
    durationSec: [20, 45],
    status: 'RUNNING',
    failedRuns: [],
    successLog: (startedAt) => [
      `${at(startedAt, 0)} INFO  2 reports due this hour`,
      `${at(startedAt, 24)} INFO  Emailed 2 reports to 3 recipients`,
    ],
  },
  {
    id: 'data-purge',
    name: 'Data purge',
    description: 'Deletes records past their retention period under the DPDP Act policy',
    cron: '30 3 * * 0',
    everyMs: 7 * DAY_MS,
    lastRunAgoMs: 4 * DAY_MS,
    durationSec: [300, 420],
    status: 'SUCCESS',
    failedRuns: [],
    successLog: (startedAt) => [
      `${at(startedAt, 0)} INFO  Applying retention rules to 9 data categories`,
      `${at(startedAt, 310)} INFO  Purged 1,284 rejected-candidate records older than 180 days`,
    ],
  },
  {
    id: 'backup',
    name: 'Backup',
    description: 'Encrypted database snapshot copied to a second region',
    cron: '0 */6 * * *',
    everyMs: 6 * HOUR_MS,
    lastRunAgoMs: 3 * HOUR_MS,
    durationSec: [480, 600],
    status: 'SUCCESS',
    failedRuns: [],
    successLog: (startedAt) => [
      `${at(startedAt, 0)} INFO  Snapshot started (42.8 GB)`,
      `${at(startedAt, 520)} INFO  Snapshot verified and copied to the Hyderabad region`,
    ],
  },
];

function runOf(seed: JobSeed, startedAt: Date, status: JobStatus, durationSec: number): JobRun {
  return {
    id: `${seed.id}-${startedAt.getTime()}`,
    startedAt: startedAt.toISOString(),
    durationSec,
    status,
    log:
      status === 'FAILED' && seed.failureLog
        ? seed.failureLog(startedAt)
        : seed.successLog(startedAt),
  };
}

const seedById = new Map(JOB_SEEDS.map((seed) => [seed.id, seed]));

export function createJobs(now = new Date()): BackgroundJob[] {
  const random = createRandom(SYSTEM_SEED + 1);
  return JOB_SEEDS.map((seed) => {
    const latest = new Date(now.getTime() - seed.lastRunAgoMs);
    const pastRuns = Array.from({ length: HISTORY_RUNS }, (_, index) => {
      const startedAt = new Date(latest.getTime() - index * seed.everyMs);
      const status = seed.failedRuns.includes(index) ? 'FAILED' : 'SUCCESS';
      return runOf(seed, startedAt, status, between(random, ...seed.durationSec));
    });
    const running = seed.status === 'RUNNING';
    const queued = seed.status === 'QUEUED';
    const runs = running || queued ? pastRuns.slice(1) : pastRuns;
    const last = runs[0];
    return {
      id: seed.id,
      name: seed.name,
      description: seed.description,
      cron: seed.cron,
      status: seed.status,
      paused: false,
      lastRunAt: last?.startedAt,
      lastDurationSec: last?.durationSec,
      nextRunAt: new Date(latest.getTime() + seed.everyMs).toISOString(),
      startedAt: running ? new Date(now.getTime() - 1000).toISOString() : undefined,
      runs,
    };
  });
}

/** Finishes a running job: scheduled jobs succeed, and a retried attendance sync recovers. */
export function completeJob(job: BackgroundJob, now: Date, triggeredBy?: string): BackgroundJob {
  const seed = seedById.get(job.id);
  const random = createRandom(now.getTime() % 100_000);
  const startedAt = job.startedAt ? new Date(job.startedAt) : now;
  const durationSec = seed ? between(random, ...seed.durationSec) : 30;
  const run: JobRun = {
    id: `${job.id}-${startedAt.getTime()}`,
    startedAt: startedAt.toISOString(),
    durationSec,
    status: 'SUCCESS',
    triggeredBy,
    log: seed?.successLog(startedAt) ?? [],
  };
  return {
    ...job,
    status: 'SUCCESS',
    startedAt: undefined,
    lastRunAt: run.startedAt,
    lastDurationSec: durationSec,
    nextRunAt: seed ? new Date(now.getTime() + seed.everyMs).toISOString() : job.nextRunAt,
    runs: [run, ...job.runs].slice(0, HISTORY_RUNS),
  };
}

export function createQueues(): QueueDepth[] {
  return [
    { name: 'Email', depth: 37 },
    { name: 'SMS', depth: 4 },
    { name: 'Report exports', depth: 2 },
    { name: 'Webhooks', depth: 0 },
  ];
}

export function createTimeline(now = new Date()): TimelineEvent[] {
  const maintenance = addHours(startOfDay(nextSunday(now)), 1);
  const events: TimelineEvent[] = [
    {
      id: 'mnt-db-upgrade',
      kind: 'MAINTENANCE',
      state: 'SCHEDULED',
      title: 'Database minor version upgrade',
      service: 'Database',
      summary: 'PostgreSQL patch upgrade. The app is read-only for up to 10 minutes.',
      startsAt: maintenance.toISOString(),
      endsAt: addMinutes(maintenance, 45).toISOString(),
    },
    {
      id: 'inc-pune-devices',
      kind: 'INCIDENT',
      state: 'MONITORING',
      title: 'Biometric devices in Pune not reporting',
      service: 'Biometric sync',
      summary:
        'Two devices at the Pune office stopped answering after an ISP change. Punches are buffered on the devices and will sync once the link is restored.',
      startsAt: subMinutes(now, 190).toISOString(),
    },
    {
      id: 'inc-payslip-downloads',
      kind: 'INCIDENT',
      state: 'RESOLVED',
      title: 'Slow payslip downloads',
      service: 'File storage',
      summary:
        'A CDN cache rule sent payslip PDFs to origin. The rule was fixed and the cache warmed.',
      startsAt: subDays(now, 9).toISOString(),
      endsAt: addMinutes(subDays(now, 9), 38).toISOString(),
    },
    {
      id: 'mnt-tax-slabs',
      kind: 'MAINTENANCE',
      state: 'RESOLVED',
      title: 'Payroll engine tax table update',
      service: 'Payroll engine',
      summary: 'Updated surcharge and cess tables for the new tax regime.',
      startsAt: subDays(now, 14).toISOString(),
      endsAt: addMinutes(subDays(now, 14), 20).toISOString(),
    },
    {
      id: 'inc-sms-otp',
      kind: 'INCIDENT',
      state: 'RESOLVED',
      title: 'SMS OTP delays on one carrier',
      service: 'Email & SMS',
      summary: 'OTPs to one mobile carrier were delayed by up to 4 minutes; traffic was rerouted.',
      startsAt: subDays(now, 21).toISOString(),
      endsAt: addMinutes(subDays(now, 21), 52).toISOString(),
    },
  ];
  return events.sort((a, b) => b.startsAt.localeCompare(a.startsAt));
}

export const recoveredBiometric = (services: ServiceHealth[]): ServiceHealth[] =>
  services.map((service): ServiceHealth =>
    service.key === 'biometric' ? { ...service, status: 'OPERATIONAL', note: undefined } : service,
  );

export const isDue = (job: BackgroundJob, now: Date) =>
  job.status === 'RUNNING' &&
  job.startedAt !== undefined &&
  now.getTime() - new Date(job.startedAt).getTime() >= JOB_RUN_MS;

export const nextScheduledRun = (job: BackgroundJob, now: Date) => {
  const seed = seedById.get(job.id);
  return seed ? new Date(now.getTime() + seed.everyMs).toISOString() : job.nextRunAt;
};
