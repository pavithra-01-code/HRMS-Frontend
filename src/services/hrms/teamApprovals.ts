import { apiGet, apiPost } from './client';

export type TeamWindow = { checkIn: string; checkOut: string };

export type AttendanceApprovalRow = {
  id: string;
  attendanceDate: string;
  endDate?: string | null;
  employeeName: string;
  employeeCode: string;
  designation: string;
  regularizationType: string;
  typeLabel: string;
  status: string;
  reason: string;
  windows: TeamWindow[];
  canApprove: boolean;
  canVerify: boolean;
  allowWebPunch: boolean;
};

export type LeaveTypeOption = { id: string; code: string; name: string };

export type LeaveApprovalRow = {
  id: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  leaveTypeName: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  handoverTo?: string | null;
  handoverStatus?: string | null;
  status: string;
  submitted: string;
  reason: string;
  canApprove: boolean;
};

export type LeaveApprovalBoard = {
  approved: number;
  pending: number;
  rejected: number;
  total: number;
  items: LeaveApprovalRow[];
};

export type EmployeeOption = { id: string; name: string; code: string };

export type ResignationApprovalRow = {
  id: string;
  caseNumber: string;
  employeeName: string;
  employeeCode: string;
  separationType: string;
  lastWorkingDate?: string | null;
  status: string;
  nextAction: string;
  openAssets: number;
  reason?: string | null;
  details?: string | null;
  canManagerDecide: boolean;
  canHrDecide: boolean;
  noticePeriodDays?: number | null;
  departmentName?: string | null;
  designationName?: string | null;
  requestedOn: string;
  joinDate?: string | null;
  experienceLabel?: string | null;
  managerRemarks?: string | null;
  managerReviewedDate?: string | null;
  canDeptHeadDecide?: boolean;
  canReturnForCorrection?: boolean;
  parallelApprovals?: import('./workspace').ParallelApprovalSummary | null;
};

export type ResignationApprovalBoard = {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
  items: ResignationApprovalRow[];
};

const rootAttendance = '/api/v1/team/attendance-approvals';

function asList<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function readId(value: unknown): string {
  return value == null ? '' : String(value);
}

function normalizeAttendanceApproval(raw: unknown): AttendanceApprovalRow {
  const row = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const windows = asList<Record<string, unknown>>(row.windows ?? row.Windows).map((item) => ({
    checkIn: String(item.checkIn ?? item.CheckIn ?? ''),
    checkOut: String(item.checkOut ?? item.CheckOut ?? ''),
  }));
  return {
    id: readId(row.id ?? row.Id),
    attendanceDate: String(row.attendanceDate ?? row.AttendanceDate ?? ''),
    endDate: row.endDate == null && row.EndDate == null ? null : String(row.endDate ?? row.EndDate),
    employeeName: String(row.employeeName ?? row.EmployeeName ?? ''),
    employeeCode: String(row.employeeCode ?? row.EmployeeCode ?? ''),
    designation: String(row.designation ?? row.Designation ?? ''),
    regularizationType: String(row.regularizationType ?? row.RegularizationType ?? ''),
    typeLabel: String(row.typeLabel ?? row.TypeLabel ?? ''),
    status: String(row.status ?? row.Status ?? ''),
    reason: String(row.reason ?? row.Reason ?? ''),
    windows,
    canApprove: Boolean(row.canApprove ?? row.CanApprove),
    canVerify: Boolean(row.canVerify ?? row.CanVerify),
    allowWebPunch: Boolean(row.allowWebPunch ?? row.AllowWebPunch),
  };
}

const qs = (params: Record<string, string | undefined>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const extra = query.toString();
  return extra ? `?${extra}` : "";
};

export const attendanceApprovalsApi = {
  list: async (filters: Record<string, string | undefined>) =>
    asList(await apiGet(`${rootAttendance}${qs(filters)}`)).map(normalizeAttendanceApproval),
  approve: (id: string, remarks?: string, enableWebPunch?: boolean) =>
    apiPost<AttendanceApprovalRow>(`${rootAttendance}/${id}/approve`, { remarks, enableWebPunch }),
  reject: (id: string, remarks: string) => apiPost<AttendanceApprovalRow>(`${rootAttendance}/${id}/reject`, { remarks }),
  verify: (id: string, remarks?: string) => apiPost<AttendanceApprovalRow>(`${rootAttendance}/${id}/verify`, { remarks }),
  approveAll: (filters: Record<string, string | undefined>) =>
    apiPost<{ count: number }>(`${rootAttendance}/approve-all${qs(filters)}`, {}),
  rejectAll: (filters: Record<string, string | undefined>, remarks: string) =>
    apiPost<{ count: number }>(`${rootAttendance}/reject-all${qs(filters)}`, { remarks })
};

export const leaveApprovalsApi = {
  lookups: () => apiGet<{ leaveTypes: LeaveTypeOption[] }>("/api/v1/team/leave-approvals/lookups"),
  board: (filters: Record<string, string | undefined>) =>
    apiGet<LeaveApprovalBoard>(`/api/v1/team/leave-approvals${qs(filters)}`),
  approve: (id: string, remarks?: string) => apiPost<LeaveApprovalRow>(`/api/v1/team/leave-approvals/${id}/approve`, { remarks }),
  reject: (id: string, remarks: string) => apiPost<LeaveApprovalRow>(`/api/v1/team/leave-approvals/${id}/reject`, { remarks })
};

export const resignationApprovalsApi = {
  lookups: () => apiGet<{ employees: EmployeeOption[]; types: string[] }>("/api/v1/team/resignation-approvals/lookups"),
  list: (filters: Record<string, string | undefined>) =>
    apiGet<ResignationApprovalBoard>(`/api/v1/team/resignation-approvals${qs(filters)}`),
  managerApprove: (id: string, remarks?: string) => apiPost<ResignationApprovalRow>(`/api/v1/team/resignation-approvals/${id}/manager-approve`, { remarks }),
  managerReject: (id: string, remarks: string) => apiPost<ResignationApprovalRow>(`/api/v1/team/resignation-approvals/${id}/manager-reject`, { remarks }),
  deptHeadApprove: (id: string, remarks?: string) =>
    apiPost<ResignationApprovalRow>(`/api/v1/team/resignation-approvals/${id}/dept-head-approve`, { remarks }),
  deptHeadReject: (id: string, remarks: string) =>
    apiPost<ResignationApprovalRow>(`/api/v1/team/resignation-approvals/${id}/dept-head-reject`, { remarks }),
  hrApprove: (id: string, remarks?: string) => apiPost<ResignationApprovalRow>(`/api/v1/team/resignation-approvals/${id}/hr-approve`, { remarks }),
  hrReject: (id: string, remarks: string) => apiPost<ResignationApprovalRow>(`/api/v1/team/resignation-approvals/${id}/hr-reject`, { remarks }),
  returnForCorrection: (id: string, role: string, remarks: string) =>
    apiPost<ResignationApprovalRow>(
      `/api/v1/team/resignation-approvals/${id}/return-for-correction?role=${encodeURIComponent(role)}`,
      { remarks },
    ),
};

export const teamApprovalKeys = {
  attendance: (filters: object) => ["team-attendance-approvals", filters] as const,
  leave: (filters: object) => ["team-leave-approvals", filters] as const,
  leaveLookups: ["team-leave-approvals", "lookups"] as const,
  resignation: (filters: object) => ["team-resignation-approvals", filters] as const,
  resignationLookups: ["team-resignation-approvals", "lookups"] as const
};
