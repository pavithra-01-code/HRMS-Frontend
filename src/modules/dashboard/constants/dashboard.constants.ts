import type { AccentTone } from '@/components/common/tones';

export const DASHBOARD_ROUTES = {
  home: '/home',
} as const;

/** Screens the home links to that belong to modules not built yet (see docs/product/screen-map.md). */
export const DASHBOARD_LINKS = {
  approvals: '/inbox',
  recruitment: '/recruitment/ats',
  people: '/employees',
  reports: '/reports',
  myAttendance: '/me/attendance',
} as const;

export const DASHBOARD_ENDPOINTS = {
  organisation: '/dashboard/organisation',
  myDay: '/dashboard/my-day',
  punch: '/attendance/punch',
  leaveDecision: (id: string) => `/leave/requests/${id}/decision`,
  birthdayWish: (employeeId: string) => `/dashboard/birthdays/${employeeId}/wish`,
  celebrations: '/api/v1/dashboard/celebrations',
  celebrationWish: '/api/v1/dashboard/celebrations/wish',
} as const;

export type DashboardArea = 'top' | 'main' | 'aside' | 'bottom';

/**
 * The top, main and bottom grids are 12 columns wide from xl (1280px), 2 columns on tablets
 * and narrow laptops (or zoomed-in desktops), and 1 column on phones.
 */ export const DASHBOARD_COLUMNS = 12;
export const DEFAULT_COL_SPAN = 6;

/**
 * Below xl the grid has 2 columns (from sm). Small cards (KPIs) pair up from sm, half-width
 * cards from md; everything else takes the full row.
 */
const COL_SPAN_CLASSES: Record<number, string> = {
  1: 'sm:col-span-1 xl:col-span-1',
  2: 'sm:col-span-1 xl:col-span-2',
  3: 'sm:col-span-1 xl:col-span-3',
  4: 'sm:col-span-2 xl:col-span-4',
  5: 'sm:col-span-2 xl:col-span-5',
  6: 'sm:col-span-2 md:col-span-1 xl:col-span-6',
  7: 'sm:col-span-2 xl:col-span-7',
  8: 'sm:col-span-2 xl:col-span-8',
  9: 'sm:col-span-2 xl:col-span-9',
  10: 'sm:col-span-2 xl:col-span-10',
  11: 'sm:col-span-2 xl:col-span-11',
  12: 'sm:col-span-2 xl:col-span-12',
};

export const colSpanClass = (colSpan: number) =>
  COL_SPAN_CLASSES[colSpan] ?? COL_SPAN_CLASSES[DEFAULT_COL_SPAN];

/** Late hiring stages stand out; earlier ones use the brand gradient. */
export const PIPELINE_STAGE_TONES: Readonly<Record<string, AccentTone>> = {
  offer: 'warning',
  hired: 'success',
};

export const WORK_HOURS_PERIODS = ['week', 'month'] as const;
export type WorkHoursPeriod = (typeof WORK_HOURS_PERIODS)[number];

export const WORK_HOURS_PERIOD_LABELS: Record<WorkHoursPeriod, string> = {
  week: 'View by Week',
  month: 'View by Month',
};

export const ATTENDANCE_PERIODS = ['today', 'week', 'month'] as const;
export type AttendancePeriod = (typeof ATTENDANCE_PERIODS)[number];

export const ATTENDANCE_PERIOD_LABELS: Record<AttendancePeriod, string> = {
  today: 'Today',
  week: 'This Week',
  month: 'This Month',
};

/** Order, label and colour of each slice in the attendance overview. */
export const ATTENDANCE_STATES = [
  { key: 'present', label: 'Present', tone: 'success' },
  { key: 'remote', label: 'Remote', tone: 'info' },
  { key: 'onLeave', label: 'On Leave', tone: 'warning' },
  { key: 'absent', label: 'Absent', tone: 'danger' },
] as const satisfies ReadonlyArray<{ key: string; label: string; tone: AccentTone }>;
export type AttendanceState = (typeof ATTENDANCE_STATES)[number]['key'];

export const LEAVE_DECISIONS = ['APPROVED', 'REJECTED'] as const;
export type LeaveDecision = (typeof LEAVE_DECISIONS)[number];

/** Accent of a schedule entry; maps to theme status tokens. */
export const EVENT_TONES = ['primary', 'info', 'success', 'warning'] as const;
export type EventTone = (typeof EVENT_TONES)[number];

export const EVENT_TONE_CLASSES: Record<EventTone, string> = {
  primary: 'border-l-primary bg-primary/12',
  info: 'border-l-info bg-info/12',
  success: 'border-l-success bg-success/12',
  warning: 'border-l-warning bg-warning/12',
};
