import type { StatusTone } from '@/components/common/StatusBadge';
import { format12, isoDate, parseIso } from '@/modules/ess/utils/dates';
import { statusTone } from '@/modules/ess/utils/statusTone';
import type { AttendanceRequest, DailyBoard, DailyDay } from '@/services/hrms/attendance';
import type { LeaveRequest, LeaveTypeBalance, UpcomingItem } from '@/services/hrms/leave';
import type { MyPayslip } from '@/services/hrms/payslips';
import type { MyProfile } from '@/services/hrms/profile';
import type { PolicySection } from '@/services/hrms/workspace';

export const MEMBER_HOME_ROUTES = {
  profile: '/me/profile',
  attendance: '/me/attendance',
  punch: '/me/attendance/punch',
  regularize: '/me/attendance/requests',
  leave: '/me/leave',
  payslips: '/me/payslips',
  assets: '/me/assets',
  policies: '/me/policies',
} as const;

export type AttendanceKind =
  | 'present'
  | 'halfday'
  | 'absent'
  | 'holiday'
  | 'leave'
  | 'wfh'
  | 'weekoff'
  | 'unmarked';

export type MemberTask = {
  id: string;
  type: string;
  subject: string;
  status: string;
  date: string;
  href: string;
};

export type MemberEvent = {
  id: string;
  name: string;
  date: string;
  dateLabel: string;
  badge: string;
  tone: StatusTone;
};

export function motivationLine(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Wishing you a clear, productive morning.';
  if (hour < 17) return 'Keep the momentum going this afternoon.';
  return 'Finish strong — you have done well today.';
}

export function nextOccurrence(iso: string | null | undefined, today = new Date()): string | null {
  if (!iso) return null;
  const source = parseIso(iso.slice(0, 10));
  if (Number.isNaN(source.getTime())) return null;
  const next = new Date(today.getFullYear(), source.getMonth(), source.getDate());
  if (isoDate(next) < isoDate(today)) next.setFullYear(next.getFullYear() + 1);
  return isoDate(next);
}

export function formatDayRange(start?: string | null, end?: string | null) {
  if (!start) return '';
  const from = parseIso(start);
  const to = end ? parseIso(end) : from;
  const startLabel = from.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: from.getFullYear() === to.getFullYear() ? undefined : 'numeric',
  });
  if (!end || start.slice(0, 10) === end.slice(0, 10)) {
    return from.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }
  const endLabel = to.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${startLabel} – ${endLabel}`;
}

export function profileHeadline(profile?: MyProfile) {
  const header = profile?.header;
  const professional = profile?.professional;
  return {
    name: header?.fullName || 'there',
    firstName: (header?.fullName || 'there').split(' ')[0],
    initials: header?.initials || 'ME',
    photoUrl: header?.photoUrl ?? undefined,
    designation: header?.designation || professional?.designationName || '',
    department: header?.department || professional?.departmentName || '',
    employeeCode: header?.employeeCode || professional?.employeeCode || '',
    location: header?.location || professional?.location || professional?.branchName || '',
    dateOfBirth: profile?.personal?.dateOfBirth ?? null,
    joinDate: header?.joinDate || professional?.joinDate || null,
    linked: Boolean(profile?.isLinked && header),
  };
}

export type MemberHeadline = ReturnType<typeof profileHeadline>;

export function todayFromBoard(board?: DailyBoard) {
  return board?.days.find((day) => day.isToday) ?? board?.days[0];
}

export function attendanceKindOf(day?: DailyDay | null): AttendanceKind {
  if (!day) return 'unmarked';
  const status = (day.status || '').toLowerCase();
  if (status.includes('half')) return 'halfday';
  if (status.includes('wfh') || status.includes('remote') || day.isWfhWebDay) return 'wfh';
  if (status.includes('weekend') || status.includes('week off') || status.includes('weekoff')) {
    return 'weekoff';
  }
  if (status.includes('holiday')) return 'holiday';
  if (status.includes('leave')) return 'leave';
  if (status.includes('absent')) return 'absent';
  if (status.includes('present') || day.checkIn) return 'present';
  return 'unmarked';
}

export function attendanceStatusLabel(day?: DailyDay | null, checkedIn = false) {
  const kind = attendanceKindOf(day);
  if (kind === 'unmarked' && checkedIn) return 'Present';
  if (kind === 'unmarked') return 'Not marked';
  if (kind === 'halfday') return 'Half day';
  if (kind === 'weekoff') return 'Week off';
  if (kind === 'wfh') return 'Work from home';
  if (kind === 'leave') return day?.leaveTypeName || 'On leave';
  if (kind === 'holiday') return day?.holidayName || 'Holiday';
  return day?.status || 'Present';
}

export function attendanceTone(kind: AttendanceKind): StatusTone {
  if (kind === 'present' || kind === 'wfh') return 'success';
  if (kind === 'halfday') return 'warning';
  if (kind === 'absent') return 'danger';
  if (kind === 'holiday') return 'info';
  if (kind === 'leave') return 'violet';
  return 'neutral';
}

export function punchDetail(day?: DailyDay | null) {
  if (day?.checkIn) return `Checked in at ${format12(day.checkIn)}`;
  return 'Not checked in';
}

export function monthAttendance(days: DailyDay[], today = new Date()) {
  const month = today.getMonth();
  const year = today.getFullYear();
  const monthDays = days.filter((day) => {
    const date = parseIso(day.date);
    return date.getFullYear() === year && date.getMonth() === month;
  });
  const present = monthDays.filter((day) => {
    const kind = attendanceKindOf(day);
    return kind === 'present' || kind === 'halfday' || kind === 'wfh';
  }).length;
  const working = monthDays.filter((day) => {
    const kind = attendanceKindOf(day);
    return kind !== 'weekoff' && kind !== 'holiday';
  }).length;
  return { present, working: Math.max(working, 1), percent: Math.min(100, Math.round((present / Math.max(working, 1)) * 100)) };
}

export function weekHours(days: DailyDay[], today = new Date()) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = isoDate(date);
    const day = days.find((row) => row.date.slice(0, 10) === key);
    return {
      day: date.toLocaleDateString('en-GB', { weekday: 'short' }),
      hours: day ? Math.round((day.workedMinutes / 60) * 10) / 10 : 0,
    };
  });
}

export function leaveBalanceTotal(types: LeaveTypeBalance[]) {
  return types.reduce((sum, type) => sum + (type.availableDays || 0), 0);
}

export function upcomingApprovedLeave(requests: LeaveRequest[], today = isoDate(new Date())) {
  return requests
    .filter((request) => /approv/i.test(request.status) && request.startDate.slice(0, 10) >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function latestPayslip(slips: MyPayslip[]) {
  return [...slips].sort((a, b) => b.year - a.year || b.month - a.month)[0] ?? null;
}

export function payslipLabel(slip: MyPayslip | null) {
  if (!slip) return '—';
  return new Date(slip.year, slip.month - 1, 1).toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
  });
}

export function nextHoliday(upcoming: UpcomingItem[], today = isoDate(new Date())) {
  return upcoming
    .filter((item) => /holiday/i.test(item.kind) && item.startDate.slice(0, 10) >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null;
}

export function latestAnnouncement(policies: PolicySection[]) {
  return [...policies].sort((a, b) => {
    if (a.isMandatory !== b.isMandatory) return a.isMandatory ? -1 : 1;
    return String(b.effectiveDate ?? '').localeCompare(String(a.effectiveDate ?? ''));
  })[0] ?? null;
}

function taskPriority(status: string) {
  const value = status.toLowerCase();
  if (value.includes('reject') || value.includes('action') || value.includes('revision')) return 1;
  if (value.includes('pend') || value.includes('submit') || value.includes('review')) return 2;
  return 3;
}

export function buildTasks(leave: LeaveRequest[], regularizations: AttendanceRequest[]): MemberTask[] {
  const rows: MemberTask[] = [
    ...leave.map((item) => ({
      id: `leave-${item.id}`,
      type: 'Leave Application',
      subject: `${item.leaveTypeName || 'Leave'} (${formatDayRange(item.startDate, item.endDate)})`,
      status: item.status || 'Pending',
      date: item.submitted || item.startDate,
      href: MEMBER_HOME_ROUTES.leave,
    })),
    ...regularizations.map((item) => ({
      id: `reg-${item.id}`,
      type: 'Regularization',
      subject: `${item.regularizationType || 'Attendance'} – ${formatDayRange(item.attendanceDate)}`,
      status: item.status || 'Pending',
      date: item.endDate || item.attendanceDate,
      href: MEMBER_HOME_ROUTES.regularize,
    })),
  ];
  return rows
    .sort((a, b) => taskPriority(a.status) - taskPriority(b.status) || b.date.localeCompare(a.date))
    .slice(0, 5);
}

export function taskTone(status: string): StatusTone {
  return statusTone(status);
}

export function buildEvents(input: {
  upcoming: UpcomingItem[];
  dateOfBirth?: string | null;
  joinDate?: string | null;
  announcementTitle?: string | null;
  today?: Date;
}): MemberEvent[] {
  const today = input.today ?? new Date();
  const todayKey = isoDate(today);
  const events: MemberEvent[] = [];

  input.upcoming
    .filter((item) => /holiday/i.test(item.kind) && item.startDate.slice(0, 10) >= todayKey)
    .slice(0, 4)
    .forEach((item) => {
      events.push({
        id: `holiday-${item.startDate}-${item.title}`,
        name: item.title || 'Holiday',
        date: item.startDate.slice(0, 10),
        dateLabel: formatDayRange(item.startDate, item.endDate),
        badge: item.isOptional ? 'Optional Holiday' : 'Holiday',
        tone: 'info',
      });
    });

  input.upcoming
    .filter((item) => /leave/i.test(item.kind) && item.startDate.slice(0, 10) >= todayKey)
    .slice(0, 3)
    .forEach((item) => {
      const pending = /pend/i.test(item.status ?? '');
      events.push({
        id: `leave-${item.startDate}-${item.title}`,
        name: item.title || 'Leave',
        date: item.startDate.slice(0, 10),
        dateLabel: formatDayRange(item.startDate, item.endDate),
        badge: pending ? 'Leave (Pending)' : 'Upcoming Leave',
        tone: pending ? 'warning' : 'violet',
      });
    });

  const anniversary = nextOccurrence(input.joinDate, today);
  if (anniversary) {
    events.push({
      id: `anniversary-${anniversary}`,
      name: 'Work Anniversary',
      date: anniversary,
      dateLabel: formatDayRange(anniversary),
      badge: 'Work Anniversary',
      tone: 'primary',
    });
  }

  const birthday = nextOccurrence(input.dateOfBirth, today);
  if (birthday) {
    events.push({
      id: `birthday-${birthday}`,
      name: 'Birthday',
      date: birthday,
      dateLabel: formatDayRange(birthday),
      badge: 'Birthday',
      tone: 'success',
    });
  }

  if (input.announcementTitle) {
    events.push({
      id: `announcement-${input.announcementTitle}`,
      name: input.announcementTitle,
      date: todayKey,
      dateLabel: 'Company update',
      badge: 'Company Event',
      tone: 'warning',
    });
  }

  return events.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
}

export function calendarCells(year: number, month: number) {
  const first = new Date(year, month, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const total = Math.ceil((startPad + daysInMonth) / 7) * 7;
  return Array.from({ length: total }, (_, index) => {
    if (index < startPad || index >= startPad + daysInMonth) return null;
    const day = index - startPad + 1;
    return { day, iso: isoDate(new Date(year, month, day)) };
  });
}

export const CALENDAR_LEGEND: { kind: AttendanceKind; label: string; className: string }[] = [
  { kind: 'present', label: 'Present', className: 'bg-success' },
  { kind: 'halfday', label: 'Half day', className: 'bg-warning' },
  { kind: 'absent', label: 'Absent', className: 'bg-destructive' },
  { kind: 'holiday', label: 'Holiday', className: 'bg-info' },
];
