import { addMinutes } from 'date-fns';

import { formatDate } from '@/utils/date/formatDate';

import { WEEKLY_OFF_CODE } from '../constants/shifts.constants';
import type { DayShiftGroup, RosterRow, ShiftDefinition, ShiftStatus } from '../types/shifts.types';
import { requiresCover, type Coverage } from './coverage';

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

/** "09:30" → 570. */
export function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
}

/** Minutes from midnight; a shift that ends before it starts runs past midnight. */
export function shiftSpan(shift: Pick<ShiftDefinition, 'start' | 'end'>) {
  const start = minutesOf(shift.start);
  const end = minutesOf(shift.end);
  return { start, end: end > start ? end : end + MINUTES_PER_DAY };
}

/** 570 → "09:30 AM". Wall-clock time, so no timezone conversion. */
export function clockLabel(minutes: number): string {
  return formatDate(new Date(2000, 0, 1, 0, minutes % MINUTES_PER_DAY), 'hh:mm a');
}

export function shiftTiming(shift: Pick<ShiftDefinition, 'start' | 'end'>): string {
  const { start, end } = shiftSpan(shift);
  return `${clockLabel(start)} – ${clockLabel(end)}`;
}

/** Whole hours (in minutes) from the earliest start to the latest end across the shifts. */
export function timelineHours(shifts: readonly ShiftDefinition[]): number[] {
  if (shifts.length === 0) return [];
  const spans = shifts.map(shiftSpan);
  const first = Math.floor(Math.min(...spans.map((span) => span.start)) / MINUTES_PER_HOUR);
  const last = Math.ceil(Math.max(...spans.map((span) => span.end)) / MINUTES_PER_HOUR);
  return Array.from({ length: last - first + 1 }, (_, index) => (first + index) * MINUTES_PER_HOUR);
}

const dayStart = (day: string) => new Date(`${day}T00:00:00`);

/** Staffing on a day against the shift's organisation-wide minimum. */
export function coverStatus(shift: ShiftDefinition, day: string, staffed: number): ShiftStatus {
  if (!requiresCover(shift, day)) return { tone: 'neutral', label: 'No minimum today' };
  const short = shift.minStaff - staffed;
  return short > 0
    ? { tone: 'danger', label: `${short} short` }
    : { tone: 'success', label: 'Fully covered' };
}

/** Where one person's shift on `day` stands at `now`. */
export function rosterStatus(
  shift: ShiftDefinition | undefined,
  day: string,
  now = new Date(),
): ShiftStatus {
  if (!shift) return { tone: 'neutral', label: 'Day off' };
  const { start, end } = shiftSpan(shift);
  const from = addMinutes(dayStart(day), start);
  const to = addMinutes(dayStart(day), end);
  if (now >= to) return { tone: 'neutral', label: 'Completed' };
  if (now >= from) return { tone: 'success', label: 'On shift' };
  return now >= dayStart(day)
    ? { tone: 'info', label: 'Starts later today' }
    : { tone: 'primary', label: 'Scheduled' };
}

/** Minutes past midnight of `day` when `now` falls on it, otherwise undefined. */
export function minutesIntoDay(day: string, now = new Date()): number | undefined {
  const minutes = (now.getTime() - dayStart(day).getTime()) / 60_000;
  return minutes >= 0 && minutes < MINUTES_PER_DAY ? minutes : undefined;
}

/** One group per shift plus the weekly off, for the people in `rows` on `day`. */
export function groupDay(
  rows: readonly RosterRow[],
  shifts: readonly ShiftDefinition[],
  coverage: Coverage,
  day: string,
): DayShiftGroup[] {
  const on = (code: string) => rows.filter((row) => (row.days[day] ?? WEEKLY_OFF_CODE) === code);
  const off = on(WEEKLY_OFF_CODE);
  return [
    ...shifts.map((shift) => ({
      code: shift.code,
      name: shift.name,
      shift,
      people: on(shift.code),
      status: coverStatus(shift, day, coverage[shift.code]?.[day] ?? 0),
    })),
    {
      code: WEEKLY_OFF_CODE,
      name: 'Weekly off',
      people: off,
      status: { tone: 'neutral', label: off.length ? 'Rest day' : 'Everyone working' },
    },
  ];
}
