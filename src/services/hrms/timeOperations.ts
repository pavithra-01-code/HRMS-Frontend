import { apiGet, apiPost, apiPut } from './client';

export type TimeOpsLookup = { id: string; name: string; extra?: string | null };

export type AttendanceLookups = {
  employees: TimeOpsLookup[];
  departments: TimeOpsLookup[];
  shifts: TimeOpsLookup[];
  statuses: string[];
  sources: string[];
};

export type AttendanceKpis = {
  activeEmployees: number;
  clockedInToday: number;
  presentToday: number;
  absentToday: number;
  lateToday: number;
  onLeaveToday: number;
  halfDayToday: number;
  unmarkedToday: number;
};

export type AttendanceRow = {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName?: string | null;
  attendanceDate: string;
  shiftId?: string | null;
  shiftName?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  status: string;
  workHours?: number | null;
  overtimeHours?: number | null;
  lateMinutes: number;
  source: string;
  remarks?: string | null;
};

export type SaveAttendance = {
  employeeId: string;
  attendanceDate: string;
  shiftId?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  status: string;
  workHours?: number | null;
  overtimeHours?: number | null;
  lateMinutes: number;
  source: string;
  remarks?: string | null;
};

export type LeaveBalanceRow = {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  year: number;
  entitledDays: number;
  usedDays: number;
  carriedForwardDays: number;
  availableDays: number;
};

export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number };

const attendances = "/api/v1/attendances";
const balances = "/api/v1/leave-balances";

function qs(params: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const timeOperationsApi = {
  access: () => apiGet<{ canCreate: boolean; canPunch: boolean }>(`${attendances}/access-context`),
  lookups: () => apiGet<AttendanceLookups>(`${attendances}/lookups`),
  kpis: () => apiGet<AttendanceKpis>(`${attendances}/dashboard/kpis`),
  filter: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<AttendanceRow>>(`${attendances}/filter${qs({ pageNumber: "1", pageSize: "1000", ...filters })}`),
  get: (id: string) => apiGet<AttendanceRow>(`${attendances}/${id}`),
  create: (body: SaveAttendance) => apiPost<AttendanceRow>(attendances, body),
  update: (id: string, body: SaveAttendance) => apiPut<AttendanceRow>(`${attendances}/${id}`, body),
  checkIn: (id: string) => apiPost<AttendanceRow>(`${attendances}/${id}/check-in`),
  checkOut: (id: string) => apiPost<AttendanceRow>(`${attendances}/${id}/check-out`),
  balanceLookups: () => apiGet<AttendanceLookups>(`${balances}/lookups`),
  balances: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<LeaveBalanceRow>>(`${balances}/filter${qs({ pageNumber: "1", pageSize: "1000", ...filters })}`),
  updateBalances: (body: {
    employeeId: string;
    year: number;
    items: { id: string; entitledDays: number; usedDays: number; carriedForwardDays: number }[];
  }) => apiPut<LeaveBalanceRow[]>(balances, body)
};

export const timeOperationsKeys = {
  all: ["time-operations"] as const,
  lookups: ["time-operations", "lookups"] as const,
  kpis: ["time-operations", "kpis"] as const,
  list: (filters: Record<string, string | undefined>) => ["time-operations", "attendance", filters] as const,
  balances: (filters: Record<string, string | undefined>) => ["time-operations", "balances", filters] as const
};

export function codedLookupLabel(item: TimeOpsLookup) {
  return item.extra ? `${item.extra} - ${item.name}` : item.name;
}

export function uniqueLookups(items: TimeOpsLookup[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${(item.extra ?? "").toLowerCase()}|${item.name.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
