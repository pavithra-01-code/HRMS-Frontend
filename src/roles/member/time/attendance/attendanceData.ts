import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

export type DayKind =
  | 'present'
  | 'absent'
  | 'unmarked'
  | 'weekend'
  | 'holiday'
  | 'leave'
  | 'onduty'
  | 'upcoming'
  | 'today';

/** One punch pair in minutes from midnight. `out` is empty while the session is running. */
export interface Punch {
  in: number;
  out?: number;
}

export interface DayRecord {
  date: Date;
  kind: DayKind;
  punches: Punch[];
  /** Holiday or leave name. */
  title?: string;
  note?: string;
  /** Closed work minutes from the attendance row, when the API sent them. */
  workedMinutes?: number;
  shiftName?: string;
  shiftStart?: number;
  shiftEnd?: number;
  lateMinutes?: number;
  earlyMinutes?: number;
}

export function shiftOf(record: DayRecord) {
  const start = record.shiftStart ?? SHIFT.start;
  const end = record.shiftEnd ?? SHIFT.end;
  return {
    name: record.shiftName || SHIFT.name,
    start,
    end,
    minutes: Math.max(1, end - start),
    label:
      record.shiftStart !== undefined && record.shiftEnd !== undefined
        ? `${clockOf(start)} – ${clockOf(end)}`
        : SHIFT_LABEL,
  };
}

export const SHIFT = { name: 'General', start: 10 * 60, end: 19 * 60 + 40 } as const;
export const SHIFT_MINUTES = SHIFT.end - SHIFT.start;
export const SHIFT_LABEL = '10:00 AM – 7:40 PM';

/** Visible hours on the timeline — early enough for a 6:55 AM biometric in. */
export const AXIS = { start: 6 * 60, end: 22 * 60 } as const;
export const AXIS_HOURS = Array.from(
  { length: (AXIS.end - AXIS.start) / 60 + 1 },
  (_, index) => AXIS.start / 60 + index,
);

export const KIND_LABEL: Record<DayKind, string> = {
  present: 'Present',
  absent: 'Absent',
  unmarked: 'Not marked',
  weekend: 'Weekend',
  holiday: 'Holiday',
  leave: 'Paid leave',
  onduty: 'On duty',
  upcoming: 'Upcoming',
  today: 'Today',
};

/** Line and label colours for each status on the timeline and calendar. */
export const KIND_STYLE: Record<
  DayKind,
  { line: string; dot: string; pill: string; soft: string }
> = {
  present: {
    line: 'bg-success',
    dot: 'border-success',
    pill: 'border-success/40 bg-success/10 text-success',
    soft: 'bg-success/10 text-success',
  },
  absent: {
    line: 'bg-destructive',
    dot: 'border-destructive',
    pill: 'border-destructive/40 bg-destructive/10 text-destructive',
    soft: 'bg-destructive/10 text-destructive',
  },
  unmarked: {
    line: 'bg-muted-foreground/40',
    dot: 'border-muted-foreground/50 bg-muted-foreground/50',
    pill: 'border-border bg-muted text-muted-foreground',
    soft: 'bg-muted text-muted-foreground',
  },
  weekend: {
    line: 'bg-warning',
    dot: 'border-warning bg-warning',
    pill: 'border-warning/40 bg-warning/10 text-warning',
    soft: 'bg-warning/12 text-warning',
  },
  holiday: {
    line: 'bg-info',
    dot: 'border-info bg-info',
    pill: 'border-info/40 bg-info/10 text-info',
    soft: 'bg-info/12 text-info',
  },
  leave: {
    line: 'bg-violet',
    dot: 'border-violet bg-violet',
    pill: 'border-violet/40 bg-violet/10 text-violet',
    soft: 'bg-violet/12 text-violet',
  },
  onduty: {
    line: 'bg-primary',
    dot: 'border-primary',
    pill: 'border-primary/40 bg-primary/10 text-primary',
    soft: 'bg-primary/10 text-primary',
  },
  upcoming: {
    line: 'bg-muted-foreground/40',
    dot: 'border-muted-foreground/50 bg-muted-foreground/50',
    pill: 'border-border bg-muted text-muted-foreground',
    soft: 'bg-muted text-muted-foreground',
  },
  today: {
    line: 'bg-primary',
    dot: 'border-primary',
    pill: 'border-primary/40 bg-primary/10 text-primary',
    soft: 'bg-primary/10 text-primary',
  },
};

export const dayKey = (date: Date) => format(date, 'yyyy-MM-dd');

export function minutesOf(date: Date) {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

export function weekOf(date: Date) {
  return eachDayOfInterval({
    start: startOfWeek(date, { weekStartsOn: 1 }),
    end: endOfWeek(date, { weekStartsOn: 1 }),
  });
}

/** Whole weeks covering the month, Monday first, for the calendar view. */
export function monthGridOf(date: Date) {
  return eachDayOfInterval({
    start: startOfWeek(startOfMonth(date), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(date), { weekStartsOn: 1 }),
  });
}

export function monthDaysOf(date: Date) {
  return eachDayOfInterval({ start: startOfMonth(date), end: endOfMonth(date) });
}

export function firstIn(record: DayRecord) {
  return record.punches[0]?.in;
}

export function lastOut(record: DayRecord) {
  return record.punches.at(-1)?.out;
}

/** Worked minutes. Only today's open punch counts up to `now`. */
export function workedMinutes(record: DayRecord, now: Date) {
  if (record.kind !== 'today' && record.workedMinutes && record.workedMinutes > 0) {
    return record.workedMinutes;
  }
  return record.punches.reduce((total, punch, index) => {
    const next = record.punches[index + 1];
    const end =
      punch.out ??
      (next ? next.in : record.kind === 'today' ? minutesOf(now) : undefined);
    if (end === undefined) return total;
    return total + Math.max(0, end - punch.in);
  }, 0);
}

export function breakMinutes(record: DayRecord) {
  return record.punches.slice(1).reduce((total, punch, index) => {
    const previous = record.punches[index];
    return total + (previous?.out === undefined ? 0 : Math.max(0, punch.in - previous.out));
  }, 0);
}

export function lateBy(record: DayRecord) {
  if (record.lateMinutes !== undefined) return Math.max(0, record.lateMinutes);
  const start = firstIn(record);
  return start === undefined ? 0 : Math.max(0, Math.round(start - shiftOf(record).start));
}

export function earlyBy(record: DayRecord) {
  if (record.earlyMinutes !== undefined) return record.kind === 'today' ? 0 : Math.max(0, record.earlyMinutes);
  const end = lastOut(record);
  if (end === undefined || record.kind === 'today') return 0;
  return Math.max(0, Math.round(shiftOf(record).end - end));
}

export function isRunning(record: DayRecord) {
  if (record.kind !== 'today') return false;
  const last = record.punches.at(-1);
  return last !== undefined && last.out === undefined;
}

/** 601 → "10:01 AM". */
export function clockOf(minutes: number) {
  const whole = Math.floor(minutes);
  const hours = Math.floor(whole / 60) % 24;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const shown = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(shown).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')} ${suffix}`;
}

/** 530 → "08:50". */
export function durationOf(minutes: number) {
  const whole = Math.max(0, Math.floor(minutes));
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

/** Seconds → "01:50:31". */
export function stopwatchOf(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return [whole / 3600, (whole % 3600) / 60, whole % 60]
    .map((part) => String(Math.floor(part)).padStart(2, '0'))
    .join(':');
}

export function hourLabel(hour: number) {
  const suffix = hour >= 12 ? 'PM' : 'AM';
  return `${hour % 12 === 0 ? 12 : hour % 12} ${suffix}`;
}

/** 0–100 position of a time on the timeline axis. */
export function axisPercent(minutes: number) {
  const span = AXIS.end - AXIS.start;
  return Math.min(100, Math.max(0, ((minutes - AXIS.start) / span) * 100));
}

export interface Summary {
  payableDays: number;
  present: number;
  onDuty: number;
  paidLeave: number;
  holiday: number;
  weekend: number;
  absent: number;
  presentMinutes: number;
  onDutyMinutes: number;
}

export function summarise(records: DayRecord[], now: Date): Summary {
  const count = (kind: DayKind) => records.filter((record) => record.kind === kind).length;
  const minutes = (kinds: DayKind[]) =>
    records
      .filter((record) => kinds.includes(record.kind))
      .reduce((total, record) => total + workedMinutes(record, now), 0);
  const today = records.some((record) => record.kind === 'today' && record.punches.length > 0);
  const present = count('present') + (today ? 1 : 0);
  const onDuty = count('onduty');
  const paidLeave = count('leave');
  const holiday = count('holiday');
  const weekend = count('weekend');
  return {
    payableDays: present + onDuty + paidLeave + holiday + weekend,
    present,
    onDuty,
    paidLeave,
    holiday,
    weekend,
    absent: count('absent'),
    presentMinutes: minutes(['present', 'today']),
    onDutyMinutes: minutes(['onduty']),
  };
}

export const nextWeek = (date: Date, step: number) => addDays(date, step * 7);
