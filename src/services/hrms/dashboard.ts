import { apiGet, apiPost } from './client';

import type {
  CelebrationItem,
  CelebrationsPayload,
  SendCelebrationWishPayload,
} from '@/roles/common/celebrations/celebrationTypes';

export type DashboardKpis = {
  totalEmployees: number;
  activeEmployees: number;
  onLeaveToday: number;
  openPositions: number;
  monthlyPayroll: number;
  pendingLeaveRequests: number;
  attendanceToday: number;
  /** Marked Absent only — excludes Not marked / incomplete punches. */
  absentToday: number;
  trainingInProgress: number;
};

export type DashboardPersonal = {
  todayStatus: string;
  monthPresent: number;
  leaveBalance: number;
  pendingExpenses: number;
  assignedTrainings: number;
  openTickets: number;
  presentHours: string;
};

export type DashboardPendingAction = {
  entityId: string;
  module: string;
  actionType: string;
  description: string;
  requestedDate: string;
  requestedBy: string;
};

export type DashboardActivityItem = {
  id: number;
  actorName: string;
  module: string;
  action: string;
  description: string;
  createdDate: string;
};

export type DashboardPending = {
  totalPending: number;
  pendingLeaveRequests: number;
  pendingExpenseClaims: number;
  pendingAppraisals: number;
  pendingOnboardings: number;
  pendingResignations: number;
  recentActions: DashboardPendingAction[];
};

export type DashboardModuleSnapshot = {
  key: string;
  activeCount: number;
  pendingCount: number;
  completedCount: number;
  totalCount: number;
};

export type DashboardWorkspace = {
  kpis: DashboardKpis;
  personal: DashboardPersonal;
  pending: DashboardPending;
  kpiCards: { key: string; label: string; alert: boolean }[];
  roleLabel: string;
  scopeLabel: string;
  subtitle: string;
  modules: DashboardModuleSnapshot[];
};

export type DashboardOrganization = { id: string; name: string; code?: string | null };

export type NamedPoint = { label: string; active?: number; joined?: number; exited?: number; present?: number; absent?: number; onLeave?: number; approved?: number; pending?: number; rejected?: number; totalNet?: number };

function readNum(source: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return 0;
}

/** Normalise leave-trend payloads (camel/Pascal, nested points, or a bare array). */
export function normalizeLeaveTrendPoints(
  raw: { points?: NamedPoint[]; Points?: NamedPoint[] } | NamedPoint[] | null | undefined,
): NamedPoint[] {
  const list = Array.isArray(raw)
    ? raw
    : ((raw?.points ?? raw?.Points ?? []) as unknown[]);
  return list.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      label: String(row.label ?? row.Label ?? ''),
      approved: readNum(row, 'approved', 'Approved'),
      pending: readNum(row, 'pending', 'Pending'),
      rejected: readNum(row, 'rejected', 'Rejected'),
    };
  });
}

export type WorkforceTrendPeriod = { startDate: string; endDate: string };

export type WorkforceTrendSummary = {
  startingHeadcount: number;
  totalJoined: number;
  totalExited: number;
  closingHeadcount: number;
  netChange: number;
  percentageChange: number;
};

export type WorkforceTrendMonth = {
  month: string;
  label: string;
  monthStart: string;
  monthEnd: string;
  openingHeadcount: number;
  joined: number;
  exited: number;
  closingHeadcount: number;
  netChange: number;
  percentageChange: number;
};

export type WorkforceTrendInsights = {
  growthSummary: string;
  highestJoiningMonth?: string | null;
  highestJoiningCount: number;
  highestExitMonth?: string | null;
  highestExitCount: number;
  averageMonthlyGrowth: number;
};

export type WorkforceTrendDetails = {
  points: NamedPoint[];
  period: WorkforceTrendPeriod;
  summary: WorkforceTrendSummary;
  monthlyData: WorkforceTrendMonth[];
  insights: WorkforceTrendInsights;
};

export type WorkforceTrendQuery = {
  months?: number;
  organizationId?: string;
  departmentId?: string;
  locationId?: string;
  startDate?: string;
  endDate?: string;
};

export type AttendanceInsightsQuery = {
  organizationId?: string;
  departmentId?: string;
  locationId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
};

export type AttendanceInsightsPage<T> = {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type AttendanceInsightsSummary = {
  onLeaveEmployees: number;
  onLeaveDays: number;
  workFromHomeEmployees: number;
  workFromHomeDays: number;
  permissionTakenEmployees: number;
  withoutPermissionEmployees: number;
  breakExceededEmployees: number;
  breakExcessMinutes: number;
  employeesTracked: number;
};

export type AttendanceInsightsDailyTrendPoint = {
  date: string;
  label: string;
  present: number;
  absent: number;
  onLeave: number;
  employeesTracked: number;
  presentPercent: number;
  wfh: number;
  wfhPercent: number;
  breakExceeded: number;
  breakExceededPercent: number;
};

export type AttendanceInsightsDashboardSummary = {
  period: { startDate: string; endDate: string };
  summary: AttendanceInsightsSummary;
  dailyAttendanceTrend: AttendanceInsightsDailyTrendPoint[];
  leaveWfhDistribution: {
    leaveEmployees: number;
    leaveDays: number;
    wfhEmployees: number;
    wfhDays: number;
  };
  /** EmployeeBreakLog when present; otherwise session-gap estimate. */
  breakSource: 'EmployeeBreakLog' | 'SessionGapEstimate' | string;
};

export type LeaveWfhInsightRow = {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  location: string;
  leaveDays: number;
  wfhDays: number;
  lastLeaveOrWfhDate?: string | null;
  leaveType?: string | null;
  approvalStatus: string;
};

export type PermissionInsightRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  permissionType: string;
  date: string;
  durationMinutes: number;
  approvalStatus: string;
  approver?: string | null;
};

export type ExceptionInsightRow = {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  exceptionType: string;
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  relatedRequest?: string | null;
  status: string;
  classification: string;
};

export type CheckInInsightRow = {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  lastAttendanceDate: string;
  firstCheckIn?: string | null;
  lastCheckOut?: string | null;
  workDuration: string;
  attendanceStatus: string;
};

export type BreakInsightRow = {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  maximumBreakMinutes: number;
  allowedBreakMinutes: number;
  excessMinutes: number;
  occurrences: number;
  lastExceededDate?: string | null;
  reviewStatus: string;
};

export type AttendanceInsightsBundle = {
  period: { startDate: string; endDate: string };
  summary: AttendanceInsightsSummary;
  leaveWfh: AttendanceInsightsPage<LeaveWfhInsightRow>;
  permissions: AttendanceInsightsPage<PermissionInsightRow>;
  exceptions: AttendanceInsightsPage<ExceptionInsightRow>;
  checkIns: AttendanceInsightsPage<CheckInInsightRow>;
  checkInSummary: {
    withBothPunches: number;
    missingCheckOut: number;
    missingCheckIn: number;
    averageWorkDuration: string;
    latestAttendanceDate?: string | null;
  };
  breaks: AttendanceInsightsPage<BreakInsightRow>;
  breakSummary: {
    employeesExceeded: number;
    totalExcessMinutes: number;
    totalOccurrences: number;
    averageExcessMinutes: number;
  };
};

export type EmployeeAttendanceHistory = {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  location: string;
  designation?: string | null;
  managerName?: string | null;
  summary: {
    presentDays: number;
    leaveDays: number;
    wfhDays: number;
    permissionOccurrences: number;
    breakExceededDays: number;
    totalWorkingHours: string;
  };
  days: Array<{
    date: string;
    day: string;
    firstCheckIn?: string | null;
    lastCheckOut?: string | null;
    breakDurationMinutes: number;
    allowedBreakMinutes: number;
    excessMinutes: number;
    workDuration: string;
    attendanceType: string;
    remarks?: string | null;
  }>;
  donut: Array<{ key: string; label: string; value: number }>;
};

export const dashboardKeys = {
  all: ["dashboard"] as const,
  workspace: (organizationId?: string) => [...dashboardKeys.all, "workspace", organizationId ?? "all"] as const,
  celebrations: (organizationId?: string) => [...dashboardKeys.all, "celebrations", organizationId ?? "all"] as const,
  recentActivity: (organizationId?: string) =>
    [...dashboardKeys.all, "recent-activity", organizationId ?? "all"] as const,
  workforceTrend: (filters: WorkforceTrendQuery) =>
    [...dashboardKeys.all, "workforce-trend", filters] as const,
  attendanceInsights: (filters: AttendanceInsightsQuery) =>
    [...dashboardKeys.all, "attendance-insights", filters] as const,
  attendanceInsightsSummary: (filters: AttendanceInsightsQuery) =>
    [...dashboardKeys.all, "attendance-insights-summary", filters] as const,
  attendanceInsightEmployee: (employeeId: string, filters: AttendanceInsightsQuery) =>
    [...dashboardKeys.all, "attendance-insights", "employee", employeeId, filters] as const,
};

function orgParams(organizationId?: string) {
  return organizationId ? { organizationId } : undefined;
}

export const dashboardApi = {
  workspace: (organizationId?: string) =>
    apiGet<DashboardWorkspace>("/api/v1/dashboard/workspace", { params: orgParams(organizationId) }),
  organizations: () => apiGet<DashboardOrganization[]>("/api/v1/dashboard/organizations"),
  headcount: (organizationId?: string, months = 6) =>
    apiGet<WorkforceTrendDetails>("/api/v1/dashboard/headcount-trend", {
      params: { months, ...orgParams(organizationId) },
    }),
  workforceTrend: (filters: WorkforceTrendQuery) =>
    apiGet<WorkforceTrendDetails>("/api/v1/dashboard/headcount-trend", {
      params: {
        months: filters.months ?? 6,
        organizationId: filters.organizationId,
        departmentId: filters.departmentId,
        locationId: filters.locationId,
        startDate: filters.startDate,
        endDate: filters.endDate,
      },
    }),
  attendanceInsights: (filters: AttendanceInsightsQuery) =>
    apiGet<AttendanceInsightsBundle>("/api/v1/dashboard/attendance-insights", {
      params: {
        organizationId: filters.organizationId,
        departmentId: filters.departmentId,
        locationId: filters.locationId,
        startDate: filters.startDate,
        endDate: filters.endDate,
        search: filters.search,
        status: filters.status,
        page: filters.page ?? 1,
        pageSize: filters.pageSize ?? 20,
      },
    }),
  attendanceInsightsSummary: (filters: AttendanceInsightsQuery) =>
    apiGet<AttendanceInsightsDashboardSummary>("/api/v1/dashboard/attendance-insights/summary", {
      params: {
        organizationId: filters.organizationId,
        departmentId: filters.departmentId,
        locationId: filters.locationId,
        startDate: filters.startDate,
        endDate: filters.endDate,
      },
    }),
  attendanceInsightEmployee: (employeeId: string, filters: AttendanceInsightsQuery) =>
    apiGet<EmployeeAttendanceHistory>(
      `/api/v1/dashboard/attendance-insights/employees/${employeeId}/history`,
      {
        params: {
          organizationId: filters.organizationId,
          departmentId: filters.departmentId,
          locationId: filters.locationId,
          startDate: filters.startDate,
          endDate: filters.endDate,
        },
      },
    ),
  attendanceInsightReview: (payload: {
    employeeId: string;
    date: string;
    category: string;
    action: string;
    remarks?: string;
  }) => apiPost<{ ok: boolean }>("/api/v1/dashboard/attendance-insights/review", payload),
  attendance: (organizationId?: string) =>
    apiGet<{ points: NamedPoint[] }>("/api/v1/dashboard/charts/attendance", { params: { days: 7, ...orgParams(organizationId) } }),
  leave: async (organizationId?: string) => {
    const raw = await apiGet<{ points?: NamedPoint[]; Points?: NamedPoint[] } | NamedPoint[]>(
      "/api/v1/dashboard/charts/leave-trend",
      { params: { months: 6, ...orgParams(organizationId) } },
    );
    return { points: normalizeLeaveTrendPoints(raw) };
  },
  payroll: () => apiGet<{ points: NamedPoint[] }>("/api/v1/dashboard/charts/payroll-trend", { params: { months: 6 } }),
  recruitment: () =>
    apiGet<{ applied: number; screened: number; interviewed: number; offered: number; joined: number }>(
      "/api/v1/dashboard/charts/recruitment-funnel"
    ),
  celebrations: (organizationId?: string, days = 45) =>
    apiGet<CelebrationsPayload>("/api/v1/dashboard/celebrations", {
      params: { days, ...orgParams(organizationId) },
    }),
  sendCelebrationWish: (payload: SendCelebrationWishPayload) =>
    apiPost<{ eventId: string; employeeId: string; wished: boolean }>(
      "/api/v1/dashboard/celebrations/wish",
      payload,
    ),
  recentActivity: (organizationId?: string, take = 8) =>
    apiGet<DashboardActivityItem[]>("/api/v1/dashboard/recent-activity", {
      params: { take, ...orgParams(organizationId) },
    }),
};

export type { CelebrationItem, CelebrationsPayload, SendCelebrationWishPayload };
