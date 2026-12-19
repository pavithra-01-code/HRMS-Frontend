import { addDays, addHours, nextSunday, set, startOfHour } from 'date-fns';

import {
  WEEK_START_DAYS,
  WEEK_START_INDEX,
  type BackupFrequency,
  type WeekStartDay,
} from '../constants/system.constants';
import type { RoleMfa } from '../types/system.types';

const IPV4_OCTETS = 4;
const OCTET_MAX = 255;
const PREFIX_MAX = 32;
const SIX_HOURS = 6;

/** An IPv4 address, optionally with a CIDR prefix: "203.0.113.10" or "10.20.0.0/16". */
export function isValidIpOrCidr(value: string): boolean {
  const [address = '', prefix, ...extra] = value.trim().split('/');
  if (extra.length > 0) return false;
  if (prefix !== undefined) {
    if (!/^\d{1,2}$/.test(prefix) || Number(prefix) > PREFIX_MAX) return false;
  }
  const octets = address.split('.');
  return (
    octets.length === IPV4_OCTETS &&
    octets.every((octet) => /^(0|[1-9]\d{0,2})$/.test(octet) && Number(octet) <= OCTET_MAX)
  );
}

/** Share of users (not roles) who must use MFA, as a whole percentage. */
export function mfaCoverage(mfa: readonly RoleMfa[]): number {
  const users = mfa.reduce((total, item) => total + item.users, 0);
  if (!users) return 0;
  const required = mfa
    .filter((item) => item.mode === 'REQUIRED')
    .reduce((total, item) => total + item.users, 0);
  return Math.round((required / users) * 100);
}

/** The client locale's `weekStartsOn` index as a week-start choice (Monday when unknown). */
export function weekStartFromIndex(index: number): WeekStartDay {
  return WEEK_START_DAYS.find((day) => WEEK_START_INDEX[day] === index) ?? 'MONDAY';
}

/** When the next scheduled backup runs after `now`. */
export function nextBackupAt(frequency: BackupFrequency, time: string, now: Date): Date {
  if (frequency === 'HOURLY') return addHours(startOfHour(now), 1);
  if (frequency === 'EVERY_6_HOURS') {
    const hour = (Math.floor(now.getHours() / SIX_HOURS) + 1) * SIX_HOURS;
    return addHours(set(now, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 }), hour);
  }
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  const at = (day: Date) => set(day, { hours, minutes, seconds: 0, milliseconds: 0 });
  if (frequency === 'DAILY') {
    const today = at(now);
    return today > now ? today : addDays(today, 1);
  }
  const sunday = now.getDay() === 0 ? at(now) : at(nextSunday(now));
  return sunday > now ? sunday : addDays(sunday, 7);
}
