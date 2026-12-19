import type { AccentTone } from '@/components/common/tones';

import {
  LOG_LEVELS,
  SERVICE_STATUSES,
  UPTIME_SLA,
  UPTIME_WARN,
  type LogLevel,
  type ServiceStatus,
} from '../constants/system.constants';
import type { BackgroundJob, ServiceHealth } from '../types/system.types';

const MINUTES_PER_DAY = 24 * 60;
const MS_PER_HOUR = 60 * 60 * 1000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Floors to two decimals so any downtime keeps the figure below 100%. */
const floor2 = (value: number) => Math.floor(Math.round(value * 1e6) / 1e4) / 100;

export function uptimeFromDowntime(dailyDowntimeMinutes: readonly number[]): number {
  if (!dailyDowntimeMinutes.length) return 100;
  const down = dailyDowntimeMinutes.reduce((total, minutes) => total + minutes, 0);
  return floor2((1 - down / (dailyDowntimeMinutes.length * MINUTES_PER_DAY)) * 100);
}

/** The worst status across services; no services means nothing is wrong. */
export function overallStatus(services: readonly Pick<ServiceHealth, 'status'>[]): ServiceStatus {
  return services.reduce<ServiceStatus>(
    (worst, service) =>
      SERVICE_STATUSES.indexOf(service.status) > SERVICE_STATUSES.indexOf(worst)
        ? service.status
        : worst,
    'OPERATIONAL',
  );
}

export function averageUptime(services: readonly Pick<ServiceHealth, 'uptime'>[]): number {
  if (!services.length) return 100;
  return floor2(services.reduce((total, service) => total + service.uptime, 0) / services.length);
}

export function uptimeTone(uptime: number): Extract<AccentTone, 'success' | 'warning' | 'danger'> {
  if (uptime >= UPTIME_SLA) return 'success';
  return uptime >= UPTIME_WARN ? 'warning' : 'danger';
}

/** Failed runs that started within the last `hours`, and how many jobs they belong to. */
export function recentFailures(jobs: readonly BackgroundJob[], hours: number, now: Date) {
  const since = now.getTime() - hours * MS_PER_HOUR;
  let failures = 0;
  let affected = 0;
  for (const job of jobs) {
    const failed = job.runs.filter(
      (run) => run.status === 'FAILED' && new Date(run.startedAt).getTime() >= since,
    ).length;
    failures += failed;
    if (failed) affected += 1;
  }
  return { failures, affected };
}

const pad = (value: number) => String(value).padStart(2, '0');
const isNumber = (field: string) => /^\d+$/.test(field);

const ORDINAL_SUFFIXES: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' };

function ordinal(day: number): string {
  const lastTwo = day % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${day}th`;
  return `${day}${ORDINAL_SUFFIXES[day % 10] ?? 'th'}`;
}

/** Plain-English schedule for common five-field cron patterns; anything else is returned as is. */
export function cronToWords(expression: string): string {
  const parts = expression.trim().split(/\s+/);
  if (parts.length !== 5) return expression;
  const [minute = '', hour = '', dayOfMonth = '', month = '', dayOfWeek = ''] = parts;
  if (month !== '*') return expression;

  const everyMinutes = /^\*\/(\d+)$/.exec(minute);
  if (everyMinutes && hour === '*' && dayOfMonth === '*' && dayOfWeek === '*') {
    return everyMinutes[1] === '1' ? 'Every minute' : `Every ${everyMinutes[1]} minutes`;
  }
  if (!isNumber(minute)) return expression;

  const everyHours = /^\*\/(\d+)$/.exec(hour);
  if ((hour === '*' || everyHours) && dayOfMonth === '*' && dayOfWeek === '*') {
    const interval =
      everyHours && everyHours[1] !== '1' ? `Every ${everyHours[1]} hours` : 'Every hour';
    return Number(minute) === 0 ? interval : `${interval} at :${pad(Number(minute))}`;
  }
  if (!isNumber(hour)) return expression;

  const time = `${pad(Number(hour))}:${pad(Number(minute))}`;
  if (dayOfMonth === '*' && dayOfWeek === '*') return `Daily at ${time}`;
  if (dayOfMonth === '*' && dayOfWeek === '1-5') return `Weekdays at ${time}`;
  if (dayOfMonth === '*' && isNumber(dayOfWeek)) {
    const weekday = WEEKDAYS[Number(dayOfWeek) % WEEKDAYS.length];
    return weekday ? `Every ${weekday} at ${time}` : expression;
  }
  if (isNumber(dayOfMonth) && dayOfWeek === '*') {
    return `Monthly on the ${ordinal(Number(dayOfMonth))} at ${time}`;
  }
  return expression;
}

/** Level of a worker log line such as "06:15:37 WARN  Pune: …"; INFO when none is given. */
export function logLevelOf(line: string): LogLevel {
  const words = line.split(/\s+/, 3);
  return LOG_LEVELS.find((level) => words.includes(level)) ?? 'INFO';
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}
