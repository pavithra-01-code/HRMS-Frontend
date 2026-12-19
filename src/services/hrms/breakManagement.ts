import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from './client';

export type BreakConfigurationRow = {
  id: string;
  configurationName: string;
  shiftId: string;
  shiftCode: string;
  shiftName: string;
  breakName: string;
  startTime: string;
  endTime: string;
  allowedMinutes: number;
  graceMinutes: number;
  maximumMinutes: number;
  dailyGraceMinutes: number;
  graceMode: string;
  applicableDays?: string | null;
  applicableDepartmentIds?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isActive: boolean;
  hasUsage: boolean;
};

export type BreakConfigurationSummary = {
  shiftId: string;
  shiftName: string;
  breaks: BreakConfigurationRow[];
  totalAllowedMinutes: number;
  totalDailyGraceMinutes: number;
  graceMode: string;
  applicableTo: string;
};

export type SaveBreakConfiguration = {
  configurationName: string;
  shiftId: string;
  breakName: string;
  startTime: string;
  endTime: string;
  allowedMinutes: number;
  graceMinutes: number;
  maximumMinutes: number;
  dailyGraceMinutes: number;
  graceMode: string;
  applicableDays?: string | null;
  applicableDepartmentIds?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isActive: boolean;
};

export type EmployeeBreakSlot = {
  configurationId: string;
  breakName: string;
  scheduledStart: string;
  scheduledEnd: string;
  allowedMinutes: number;
  graceMinutes: number;
  maximumMinutes: number;
  status: string;
  activeLogId?: string | null;
  actualStart?: string | null;
  actualEnd?: string | null;
  actualMinutes: number;
  excessMinutes: number;
  beyondGraceMinutes: number;
  remainingMinutes: number;
  elapsedMinutes: number;
};

export type EmployeeBreakToday = {
  attendanceDate: string;
  shiftId?: string | null;
  shiftName?: string | null;
  shiftWindow?: string | null;
  hasActiveBreak: boolean;
  activeBreakLogId?: string | null;
  activeBreakName?: string | null;
  breaks: EmployeeBreakSlot[];
  totalAllowedMinutes: number;
  totalActualMinutes: number;
  totalRemainingMinutes: number;
  totalExcessMinutes: number;
  totalGraceMinutes: number;
  beyondGraceMinutes: number;
  overallStatus: string;
  explanation?: string | null;
};

export type EmployeeBreakHistoryRow = {
  date: string;
  totalAllowedMinutes: number;
  totalActualMinutes: number;
  excessMinutes: number;
  beyondGraceMinutes: number;
  status: string;
};

export type BreakMonitorKpis = {
  employeesTracked: number;
  withinBreakLimits: number;
  withinGrace: number;
  exceededBreakLimits: number;
  incompleteBreakRecords: number;
  totalExcessMinutes: number;
  totalBeyondGraceMinutes: number;
  employeesRequiringReview: number;
};

export type BreakMonitorRow = {
  summaryId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  shiftName?: string | null;
  attendanceDate: string;
  morningBreak: string;
  lunchBreak: string;
  eveningBreak: string;
  totalAllowedMinutes: number;
  totalActualMinutes: number;
  excessMinutes: number;
  graceMinutes: number;
  beyondGraceMinutes: number;
  exceededBreakCount: number;
  status: string;
  reviewStatus: string;
};

export type BreakMonitorPage = {
  kpis: BreakMonitorKpis;
  items: BreakMonitorRow[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type BreakDetail = {
  summaryId: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  designation?: string | null;
  shiftName?: string | null;
  attendanceDate: string;
  timeline: Array<{
    breakName: string;
    scheduled: string;
    actualStart?: string | null;
    actualEnd?: string | null;
    durationMinutes: number;
    allowedMinutes: number;
    excessMinutes: number;
    beyondGraceMinutes: number;
    status: string;
    sessionNumber: number;
  }>;
  totalAllowedMinutes: number;
  totalActualMinutes: number;
  totalExcessMinutes: number;
  totalGraceMinutes: number;
  beyondGraceMinutes: number;
  employeeExplanation?: string | null;
  hrRemarks?: string | null;
  status: string;
  reviewStatus: string;
  auditHistory: string[];
};

const qs = (params: Record<string, string | number | undefined | null>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || value === '__all__') return;
    search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
};

export const breakManagementApi = {
  list: (shiftId?: string) =>
    apiGet<BreakConfigurationSummary>(
      `/api/v1/time-masters/break-configurations${qs({ shiftId })}`,
    ),
  get: (id: string) => apiGet<BreakConfigurationRow>(`/api/v1/time-masters/break-configurations/${id}`),
  create: (body: SaveBreakConfiguration) =>
    apiPost<BreakConfigurationRow>('/api/v1/time-masters/break-configurations', body),
  update: (id: string, body: SaveBreakConfiguration) =>
    apiPut<BreakConfigurationRow>(`/api/v1/time-masters/break-configurations/${id}`, body),
  setStatus: (id: string, isActive: boolean) =>
    apiPatch(`/api/v1/time-masters/break-configurations/${id}/status`, { isActive }),
  remove: (id: string) => apiDelete(`/api/v1/time-masters/break-configurations/${id}`),
  copy: (sourceShiftId: string, targetShiftId: string, effectiveFrom?: string) =>
    apiPost<BreakConfigurationSummary>('/api/v1/time-masters/break-configurations/copy', {
      sourceShiftId,
      targetShiftId,
      effectiveFrom,
    }),
  seedDefaults: (shiftId: string) =>
    apiPost<BreakConfigurationSummary>(
      `/api/v1/time-masters/break-configurations/seed-defaults${qs({ shiftId })}`,
      {},
    ),
  today: () => apiGet<EmployeeBreakToday>('/api/v1/me/attendance/breaks/today'),
  day: (date: string) =>
    apiGet<EmployeeBreakToday>(`/api/v1/me/attendance/breaks/day${qs({ date })}`),
  start: (body: { breakConfigurationId: string; remarks?: string; idempotencyKey?: string }) =>
    apiPost<EmployeeBreakToday>('/api/v1/me/attendance/breaks/start', body),
  end: (body: { breakLogId?: string; remarks?: string; idempotencyKey?: string }) =>
    apiPost<EmployeeBreakToday>('/api/v1/me/attendance/breaks/end', body),
  history: (page = 1, pageSize = 20) =>
    apiGet<{ items: EmployeeBreakHistoryRow[]; totalCount: number; pageNumber: number; pageSize: number }>(
      `/api/v1/me/attendance/breaks/history${qs({ page, pageSize })}`,
    ),
  monitor: (filters: Record<string, string | number | undefined | null>) =>
    apiGet<BreakMonitorPage>(`/api/v1/dashboard/attendance-insights/breaks${qs(filters)}`),
  detail: (summaryId: string) =>
    apiGet<BreakDetail>(`/api/v1/dashboard/attendance-insights/breaks/${summaryId}`),
  review: (summaryId: string, body: { hrRemarks?: string; employeeExplanation?: string }) =>
    apiPost<BreakDetail>(`/api/v1/dashboard/attendance-insights/breaks/${summaryId}/review`, body),
};

export const breakKeys = {
  all: ['break-management'] as const,
  configs: (shiftId?: string) => ['break-management', 'configs', shiftId ?? ''] as const,
  today: ['break-management', 'today'] as const,
  day: (date: string) => ['break-management', 'day', date] as const,
  history: (page: number) => ['break-management', 'history', page] as const,
  monitor: (filters: object) => ['break-management', 'monitor', filters] as const,
  detail: (id: string) => ['break-management', 'detail', id] as const,
};
