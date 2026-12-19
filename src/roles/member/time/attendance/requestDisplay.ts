import { Briefcase, Clock3, House, Timer, type LucideIcon } from 'lucide-react';

import type { AccentTone } from '@/components/common/tones';
import type { AttendanceRequestKind } from '@/modules/ess/constants/attendanceRequests';
import { format12, formatDayLabel } from '@/modules/ess/utils/dates';
import type { AttendanceWindow } from '@/services/hrms/attendance';

import type { RequestKind } from './attendanceRequests';
import { requestKindOf } from './mapLiveAttendance';

export const KIND_UI: Record<
  AttendanceRequestKind,
  { icon: LucideIcon; tone: AccentTone; hint: string; apply: string }
> = {
  regularization: {
    icon: Clock3,
    tone: 'warning',
    hint: 'Missed a punch or need a time correction',
    apply: 'Regularize',
  },
  onduty: {
    icon: Briefcase,
    tone: 'info',
    hint: 'Official work away from your usual desk',
    apply: 'On duty',
  },
  wfh: {
    icon: House,
    tone: 'primary',
    hint: 'Working from home for one or more days',
    apply: 'Work from home',
  },
  hourly: {
    icon: Timer,
    tone: 'violet',
    hint: 'A short permission during the shift',
    apply: 'Hourly permission',
  },
};

export function kindOfRequest(type: string): AttendanceRequestKind {
  return requestKindOf(type);
}

const LOOKS_LIKE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

/** Card / row title a person can recognise — never a database GUID. */
export function requestHeading(kind: RequestKind, date: string, reason?: string | null): string {
  const note = reason?.trim() ?? '';
  if (note && !LOOKS_LIKE_ID.test(note)) return note;
  return `${KIND_UI[kind].apply} · ${formatDayLabel(date)}`;
}

export function formatRequestDates(start: string, end?: string | null): string {
  const from = formatDayLabel(start);
  if (!end || end.slice(0, 10) === start.slice(0, 10)) return from;
  return `${from} – ${formatDayLabel(end)}`;
}

export function formatWindows(windows?: AttendanceWindow[]): string | undefined {
  if (!windows?.length) return undefined;
  return windows
    .map((window) => `${format12(window.checkIn)} – ${format12(window.checkOut)}`)
    .join(', ');
}

export function isOpenStatus(status: string): boolean {
  return /pend|review|submit|draft/i.test(status);
}

export function isApprovedStatus(status: string): boolean {
  return /approv/i.test(status);
}

export function isRejectedStatus(status: string): boolean {
  return /reject|refus|declin|cancel/i.test(status);
}
