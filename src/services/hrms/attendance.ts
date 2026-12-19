import { apiDelete, apiGet, apiPost } from './client';

export type DailyPunch = {
  checkIn: string;
  checkOut?: string | null;
  source: string;
  checkInLocationLabel?: string | null;
  checkOutLocationLabel?: string | null;
  checkInLatitude?: number | null;
  checkInLongitude?: number | null;
  checkOutLatitude?: number | null;
  checkOutLongitude?: number | null;
  logId?: string | null;
};

export type DailyDay = {
  date: string;
  dayName: string;
  dateLabel: string;
  tableDate: string;
  isToday: boolean;
  status: string;
  leaveTypeName?: string | null;
  holidayName?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  workedMinutes: number;
  paidBreakMinutes: number;
  breakTakenMinutes: number;
  unpaidBreakMinutes: number;
  permissionMinutes: number;
  lateMinutes: number;
  earlyMinutes: number;
  shiftName: string;
  shiftStart: string;
  shiftEnd: string;
  expectedLogOff: string;
  punches: DailyPunch[];
  isWfhWebDay?: boolean;
};

function readBool(source: Record<string, unknown>, camel: string, pascal: string): boolean | undefined {
  const value = source[camel] ?? source[pascal];
  return typeof value === "boolean" ? value : undefined;
}

function readString(source: Record<string, unknown>, camel: string, pascal: string) {
  const value = source[camel] ?? source[pascal];
  return typeof value === "string" ? value : value == null ? null : undefined;
}

function readNumber(source: Record<string, unknown>, camel: string, pascal: string) {
  const value = source[camel] ?? source[pascal];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export function normalizeDailyBoard(raw: DailyBoard | Record<string, unknown>): DailyBoard {
  const board = raw as Record<string, unknown>;
  const current = raw as DailyBoard;
  return {
    ...current,
    timer: (readString(board, "timer", "Timer") ?? current.timer) || "00:00:00",
    canWebPunch: readBool(board, "canWebPunch", "CanWebPunch") ?? current.canWebPunch,
    canCheckIn: readBool(board, "canCheckIn", "CanCheckIn") ?? current.canCheckIn,
    canCheckOut: readBool(board, "canCheckOut", "CanCheckOut") ?? current.canCheckOut,
    isCheckedIn: readBool(board, "isCheckedIn", "IsCheckedIn") ?? current.isCheckedIn,
    serverTimeUtc: readString(board, "serverTimeUtc", "ServerTimeUtc") ?? current.serverTimeUtc,
    activeCheckInUtc: readString(board, "activeCheckInUtc", "ActiveCheckInUtc") ?? current.activeCheckInUtc,
    timerClosedMinutes: readNumber(board, "timerClosedMinutes", "TimerClosedMinutes") ?? current.timerClosedMinutes,
    webPunchMessage: (readString(board, "webPunchMessage", "WebPunchMessage") ?? current.webPunchMessage) as
      | string
      | null
      | undefined,
    punchDate: readString(board, "punchDate", "PunchDate") ?? current.punchDate
  };
}

export type DailyBoard = {
  shiftName: string;
  shiftStart: string;
  shiftEnd: string;
  timer: string;
  breakTaken: string;
  expectedLogOff: string;
  canViewTeam: boolean;
  days: DailyDay[];
  canWebPunch?: boolean;
  canCheckIn?: boolean;
  canCheckOut?: boolean;
  isCheckedIn?: boolean;
  serverTimeUtc?: string | null;
  activeCheckInUtc?: string | null;
  timerClosedMinutes?: number;
  webPunchMessage?: string | null;
  punchDate?: string | null;
};

export type DailyPunchAction = {
  note?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string | null;
};

export type TeamRow = {
  employeeName: string;
  employeeCode: string;
  designation: string;
  status: string;
  clockIn?: string | null;
  clockOut?: string | null;
  hours: string;
  overtime: string;
};

export type TeamBoard = {
  date: string;
  clockedIn: number;
  total: number;
  rows: TeamRow[];
};

export type AttendanceWindow = { checkIn: string; checkOut: string };

export type AttendanceReasonOption = { id: string; name: string };

export type AttendanceRequest = {
  id: string;
  attendanceDate: string;
  endDate?: string | null;
  regularizationType: string;
  status: string;
  reason: string;
  windows: AttendanceWindow[];
};

export type SubmitAttendanceRequest = {
  attendanceDate: string;
  endDate?: string | null;
  regularizationType: string;
  reason: string;
  attendanceReasonId?: string | null;
  windows: AttendanceWindow[];
};

const root = "/api/v1/me/attendance";

export type AttendanceEventNote = {
  id: string;
  eventId: string;
  attendanceDate: string;
  label: string;
  noteText: string;
  createdAt: string;
  updatedAt?: string | null;
};

export type UnscheduledBreakGap = {
  eventId: string;
  gapStart: string;
  gapEnd: string;
  durationMinutes: number;
  scheduledOverlapMinutes: number;
  unscheduledMinutes: number;
  note?: AttendanceEventNote | null;
};

export type AttendanceAuditEntry = {
  at: string;
  action: string;
  summary: string;
};

export type AttendanceDayDetail = {
  date: string;
  shiftName: string;
  shiftStart: string;
  shiftEnd: string;
  firstCheckIn?: string | null;
  lastCheckOut?: string | null;
  totalWorkedMinutes: number;
  otherBreakMinutes: number;
  paidBreakMinutes?: number;
  breakTakenMinutes?: number;
  sessions: DailyPunch[];
  otherBreaks: UnscheduledBreakGap[];
  auditHistory: AttendanceAuditEntry[];
  guidanceMessage: string;
};

export type SaveAttendanceEventNote = {
  attendanceDate: string;
  eventId: string;
  label?: string | null;
  noteText: string;
};

export const attendanceApi = {
  daily: async (anchor: string) =>
    normalizeDailyBoard(await apiGet<DailyBoard>(`${root}/daily`, { params: { anchor } })),
  team: (date: string) => apiGet<TeamBoard>(`${root}/team`, { params: { date } }),
  requests: () => apiGet<AttendanceRequest[]>(`${root}/requests`),
  reasons: () => apiGet<AttendanceReasonOption[]>(`${root}/reasons`),
  effectivePolicy: (requestType: string, asOf?: string) =>
    apiGet<{
      policyId?: string | null;
      policyCode: string;
      policyName: string;
      applicationDeadline?: string | null;
      guidanceMessage?: string | null;
      rules: Record<string, unknown>;
    } | null>(`${root}/effective-policy`, { params: { requestType, asOf } }),
  submit: (dto: SubmitAttendanceRequest) => apiPost<AttendanceRequest>(`${root}/requests`, dto),
  checkIn: async (dto: DailyPunchAction) =>
    normalizeDailyBoard(await apiPost<DailyBoard>(`${root}/check-in`, dto)),
  checkOut: async (dto: DailyPunchAction) =>
    normalizeDailyBoard(await apiPost<DailyBoard>(`${root}/check-out`, dto)),
  dayDetail: (date: string) =>
    apiGet<AttendanceDayDetail>(`${root}/day-detail`, { params: { date } }),
  saveEventNote: (dto: SaveAttendanceEventNote) =>
    apiPost<AttendanceEventNote>(`${root}/event-notes`, dto),
  deleteEventNote: (noteId: string) => apiDelete(`${root}/event-notes/${noteId}`),
};

export const attendanceKeys = {
  all: ["my-attendance"] as const,
  daily: (anchor: string) => ["my-attendance", "daily", anchor] as const,
  team: (date: string) => ["my-attendance", "team", date] as const,
  requests: ["my-attendance", "requests"] as const,
  reasons: ["my-attendance", "reasons"] as const,
  effectivePolicy: (requestType: string, asOf: string) =>
    ["my-attendance", "effective-policy", requestType, asOf] as const,
  dayDetail: (date: string) => ["my-attendance", "day-detail", date] as const,
};
