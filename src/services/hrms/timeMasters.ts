import { apiDelete, apiGet, apiPost, apiPostForm, apiPut, http, ApiError } from './client';

export type TimeLookup = { id: string; name: string; extra?: string | null };
export type TimeLookups = {
  branches: TimeLookup[];
  departments: TimeLookup[];
  shifts: TimeLookup[];
  employees: TimeLookup[];
  leaveTypes: TimeLookup[];
  employmentTypes: string[];
  dayTypes: string[];
  categories: string[];
  accrualFrequencies: string[];
};
export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number };

export type ShiftRow = {
  id: string; code: string; name: string; startTime: string; endTime: string;
  graceMinutes: number; breakMinutes: number; isNightShift: boolean; isActive: boolean; hasCalendar: boolean;
};
export type CalendarDay = { weekday: number; dayType: string; startTime?: string | null; endTime?: string | null };
export type WeekRule = { weekNumber: number; weekday: number; dayType: string; startTime?: string | null; endTime?: string | null };
export type CalendarAssignment = { id: string; assignmentType: string; targetLabel: string };
export type CalendarDetail = {
  id: string; name: string; branchId?: string | null; isActive: boolean; effectiveFrom: string; effectiveTo: string;
  timeZoneId: string; location?: string | null; description?: string | null;
  days: CalendarDay[]; weekRules: WeekRule[]; assignments: CalendarAssignment[];
};
export type ShiftDetail = ShiftRow & { maintainCalendar: boolean; calendar?: CalendarDetail | null };
export type SaveShift = {
  code: string; name: string; startTime: string; endTime: string; graceMinutes: number; breakMinutes: number;
  isNightShift: boolean; isActive: boolean; maintainCalendar: boolean;
  calendar?: {
    name?: string; branchId?: string; isActive: boolean; effectiveFrom: string; effectiveTo: string;
    timeZoneId?: string; location?: string; description?: string; days: CalendarDay[]; weekRules: WeekRule[];
  };
};

export type HolidayRow = {
  id: string; name: string; holidayDate: string; holidayEndDate: string; shiftName: string;
  description?: string | null; isOptional: boolean; isActive: boolean;
};
export type HolidayDetail = {
  id: string; name: string; holidayDate: string; holidayEndDate: string; isOptional: boolean; isActive: boolean;
  description?: string | null; appliesToAllDepartments: boolean; departmentIds: string[]; branchId?: string | null; shiftId?: string | null;
};
export type SaveHoliday = Omit<HolidayDetail, "id">;
export type HolidayImportResult = { successCount: number; failedCount: number; errors: { rowNumber: number; message: string }[] };

export type LeaveTypeRow = {
  id: string; code: string; name: string; maxDaysPerYear: number; isPaid: boolean; isCarryForward: boolean;
  requiresApproval: boolean; isActive: boolean; category?: string | null;
};
export type LeaveTypeDetail = LeaveTypeRow & {
  description?: string | null; isEncashable: boolean; requiresMedicalCertificate: boolean;
  medicalCertAdjacentToHoliday: boolean; medicalCertSandwich: boolean; medicalCertMinDays?: number | null;
  isDescriptionMandatory: boolean; advanceNoticeValue?: number | null; advanceNoticeUnit?: string | null; lateSubmissionGraceDays?: number | null;
};
export type LeaveSummary = { activeTypes: number; pending: number; approvedThisMonth: number; rejectedThisMonth: number; onLeaveToday: number };

export type PolicyItem = { leaveTypeId: string; leaveTypeCode?: string; leaveTypeName?: string; entitledDays: number; accrualFrequency: string; isCarryForward: boolean };
export type PolicyAssignment = { id: string; targetType: string; targetLabel: string; priority: number };
export type PolicyRow = { id: string; code: string; name: string; year: number; itemCount: number; assignmentCount: number; isDefault: boolean; isActive: boolean };
export type PolicyApproval = {
  required: boolean;
  managerApproval: boolean;
  hrApproval: boolean;
};
export type PolicyDetail = {
  id: string; code: string; name: string; year: number; description?: string | null; isDefault: boolean; isActive: boolean;
  approval?: PolicyApproval;
  items: PolicyItem[]; assignments: PolicyAssignment[];
};
export type SavePolicy = {
  code: string;
  name: string;
  description?: string | null;
  year: number;
  isDefault: boolean;
  isActive: boolean;
  approval?: PolicyApproval;
  items: Array<{
    leaveTypeId: string;
    entitledDays: number;
    accrualFrequency: string;
    isCarryForward: boolean;
  }>;
};

const qs = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};
const page = { pageNumber: 1, pageSize: 1000 };

async function download(path: string) {
  const response = await http.get(path, { responseType: "blob" });
  const blob = response.data as Blob;
  const header = response.headers["content-disposition"] as string | undefined;
  const match = header?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const name = match?.[1] ? decodeURIComponent(match[1]) : "download.csv";
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export const timeMastersApi = {
  lookups: () => apiGet<TimeLookups>("/api/v1/time-masters/lookups"),
  shifts: (filters: Record<string, string | undefined>) => apiGet<Paged<ShiftRow>>(`/api/v1/time-masters/shifts/filter${qs({ ...page, ...filters })}`),
  shift: (id: string) => apiGet<ShiftDetail>(`/api/v1/time-masters/shifts/${id}`),
  createShift: (body: SaveShift) => apiPost<ShiftDetail>("/api/v1/time-masters/shifts", body),
  updateShift: (id: string, body: SaveShift) => apiPut<ShiftDetail>(`/api/v1/time-masters/shifts/${id}`, body),
  deleteShift: (id: string) => apiDelete(`/api/v1/time-masters/shifts/${id}`),
  addShiftAssignment: (id: string, body: { assignmentType: string; targetId?: string }) => apiPost<CalendarAssignment>(`/api/v1/time-masters/shifts/${id}/assignments`, body),
  deleteShiftAssignment: (id: string) => apiDelete(`/api/v1/time-masters/shift-assignments/${id}`),
  holidays: (filters: Record<string, string | undefined>) => apiGet<Paged<HolidayRow>>(`/api/v1/time-masters/holidays/filter${qs({ ...page, ...filters })}`),
  holiday: (id: string) => apiGet<HolidayDetail>(`/api/v1/time-masters/holidays/${id}`),
  createHoliday: (body: SaveHoliday) => apiPost<HolidayDetail>("/api/v1/time-masters/holidays", body),
  updateHoliday: (id: string, body: SaveHoliday) => apiPut<HolidayDetail>(`/api/v1/time-masters/holidays/${id}`, body),
  deleteHoliday: (id: string) => apiDelete(`/api/v1/time-masters/holidays/${id}`),
  exportHolidays: (filters: Record<string, string | undefined>) => download(`/api/v1/time-masters/holidays/export${qs(filters)}`),
  holidayTemplate: () => download("/api/v1/time-masters/holidays/template"),
  importHolidays: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm<HolidayImportResult>("/api/v1/time-masters/holidays/import", form);
  },
  leaveSummary: () => apiGet<LeaveSummary>("/api/v1/time-masters/leave-summary"),
  leaveTypes: (filters: Record<string, string | undefined>) => apiGet<Paged<LeaveTypeRow>>(`/api/v1/time-masters/leave-types/filter${qs({ ...page, ...filters })}`),
  leaveType: (id: string) => apiGet<LeaveTypeDetail>(`/api/v1/time-masters/leave-types/${id}`),
  createLeaveType: (body: Omit<LeaveTypeDetail, "id">) => apiPost<LeaveTypeDetail>("/api/v1/time-masters/leave-types", body),
  updateLeaveType: (id: string, body: Omit<LeaveTypeDetail, "id">) => apiPut<LeaveTypeDetail>(`/api/v1/time-masters/leave-types/${id}`, body),
  deleteLeaveType: (id: string) => apiDelete(`/api/v1/time-masters/leave-types/${id}`),
  policies: (filters: Record<string, string | undefined>) => apiGet<Paged<PolicyRow>>(`/api/v1/time-masters/leave-policies/filter${qs({ ...page, ...filters })}`),
  policy: (id: string) => apiGet<PolicyDetail>(`/api/v1/time-masters/leave-policies/${id}`),
  createPolicy: (body: SavePolicy) => apiPost<PolicyDetail>("/api/v1/time-masters/leave-policies", body),
  updatePolicy: (id: string, body: SavePolicy) => apiPut<PolicyDetail>(`/api/v1/time-masters/leave-policies/${id}`, body),
  deletePolicy: (id: string) => apiDelete(`/api/v1/time-masters/leave-policies/${id}`),
  addPolicyAssignment: (id: string, body: { targetType: string; targetKey: string }) => apiPost<PolicyAssignment>(`/api/v1/time-masters/leave-policies/${id}/assignments`, body),
  deletePolicyAssignment: (id: string) => apiDelete(`/api/v1/time-masters/policy-assignments/${id}`),
  syncBalances: (year: number) => apiPost<{ updated: number; message: string }>(`/api/v1/time-masters/leave-policies/sync?year=${year}`, {})
};

export const timeKeys = {
  all: ["time-masters"] as const,
  lookups: ["time-masters", "lookups"] as const,
  shifts: (filters: object) => ["time-masters", "shifts", filters] as const,
  holidays: (filters: object) => ["time-masters", "holidays", filters] as const,
  types: (filters: object) => ["time-masters", "leave-types", filters] as const,
  summary: ["time-masters", "leave-summary"] as const,
  policies: (filters: object) => ["time-masters", "policies", filters] as const
};

export { ApiError };
