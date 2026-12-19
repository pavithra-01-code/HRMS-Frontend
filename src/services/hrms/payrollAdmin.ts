import { apiDelete, apiDownload, apiGet, apiPost, apiPut } from './client';
import type { PayslipView } from './payslips';

export type PayrollLookup = { id: string; name: string; extra?: string | null };

export type PayrollAccess = {
  canCreate: boolean;
  canProcess: boolean;
  canApprove: boolean;
  canExport: boolean;
  canViewAmounts: boolean;
};

export type PayrollLookups = {
  employees: PayrollLookup[];
  departments: PayrollLookup[];
  statuses: string[];
  currencies: string[];
  payslipStatuses: string[];
  myDepartmentName?: string | null;
  companyCurrency?: string | null;
  employeeCategories?: PayrollLookup[];
};

export type PayrollActivity = {
  id: number;
  actionType: string;
  actionStatus: string;
  reason?: string | null;
  createdAt: string;
};

export type PayrollDashboard = {
  totalEmployees: number;
  employeesWithSalaryConfigured: number;
  employeesWithoutSalaryConfigured: number;
  currentMonthPayrollStatus: string;
  totalGrossPay?: number | null;
  totalNetPay?: number | null;
  pendingPayrollApprovals: number;
  canViewSensitiveAmounts: boolean;
  recentActivities: PayrollActivity[];
};

export type PayrollRunKpis = {
  totalRuns: number;
  draftRuns: number;
  processingRuns: number;
  processedRuns: number;
  cancelledRuns: number;
  totalNetThisMonth: number;
  dueWithinWeek: number;
};

export type PayrollRunRow = {
  id: string;
  runCode: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  currencyCode: string;
  status: string;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  lineCount: number;
  createdDate: string;
  processedDate?: string | null;
  approvedDate?: string | null;
  releasedDate?: string | null;
};

export type PayrollLineRow = {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName?: string | null;
  grossAmount: number;
  totalDeductions: number;
  netAmount: number;
  payableDays?: number | null;
  status: string;
};

export type PayrollRunDetail = { run: PayrollRunRow; lines: PayrollLineRow[] };

export type SavePayrollRun = {
  runCode?: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  currencyCode: string;
  payGroup?: string;
  employeeScope?: string;
  departmentId?: string | null;
  categoryCodes?: string[];
};

export type PayrollRunDeskRow = {
  id: string;
  runCode: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  payGroup: string;
  employeeScope: string;
  departmentName?: string | null;
  employeeCount: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  createdByName?: string | null;
  createdDate: string;
  needsAttention?: boolean;
  attendanceFetchedAt?: string | null;
  attendanceApprovedAt?: string | null;
  categoryCodes?: string | null;
};

export type PayrollRunBoardLine = {
  lineId?: string | null;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName?: string | null;
  grossAmount?: number | null;
  totalDeductions?: number | null;
  netAmount?: number | null;
  processStatus: string;
  verificationStatus: string;
  remarks?: string | null;
  workingDays?: number | null;
  daysWorked?: number | null;
  paidLeaveDays?: number | null;
  otherApprovedPaidDays?: number | null;
  payableDays?: number | null;
  lopDays?: number | null;
  lopDeductionAmount?: number | null;
  attendanceReviewStatus?: string | null;
  attendanceReviewRemarks?: string | null;
  unpaidDays?: number | null;
  weeklyOffDays?: number | null;
  holidayDays?: number | null;
  calculationTrace?: string | null;
  tdsAmount?: number | null;
};

export type PayrollAttendanceDay = {
  date: string;
  kind: string;
  unit: number;
  source: string;
  note?: string | null;
};

export type PayrollAttendanceDrilldown = {
  lineId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  workingDays?: number | null;
  daysWorked?: number | null;
  paidLeaveDays?: number | null;
  otherApprovedPaidDays?: number | null;
  payableDays?: number | null;
  lopDays?: number | null;
  lopDeductionAmount?: number | null;
  attendanceReviewStatus?: string | null;
  days: PayrollAttendanceDay[];
};

export type SavePayrollDeskDetail = {
  lineId?: string | null;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId?: string | null;
  grossAmount?: number | null;
  totalDeductions?: number | null;
  netAmount?: number | null;
  status?: string | null;
  remarks?: string | null;
};

export type PayrollRunBoard = {
  run: PayrollRunDeskRow;
  processedCount: number;
  failedCount: number;
  notProcessedCount: number;
  verifiedCount: number;
  queryCount: number;
  pendingVerificationCount: number;
  lines: PayrollRunBoardLine[];
  attendanceApprovedCount?: number;
  attendancePendingCount?: number;
  attendanceExceptionCount?: number;
};

export type PayslipAdminRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  payrollRunCode: string;
  month: number;
  year: number;
  currencyCode: string;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  status: string;
  publishedDate?: string | null;
  createdDate: string;
  downloadedDate?: string | null;
};

export type PayrollAuditRow = {
  id: number;
  createdAt: string;
  userName?: string | null;
  actionType: string;
  actionStatus: string;
  reason?: string | null;
  ipAddress?: string | null;
  roleName?: string | null;
};

export type PayrollMonthSummary = {
  year: number;
  month: number;
  periodLabel: string;
  runCount: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  status: string;
};

export type PayrollReportSlice = { name: string; amount: number };

export type PayrollReportPerson = {
  employeeCode: string;
  employeeName: string;
  departmentName?: string | null;
  gross: number;
  deductions: number;
  net: number;
  bankName?: string | null;
  accountLast4?: string | null;
  ifscCode?: string | null;
};

export type PayrollReportDepartment = {
  departmentName: string;
  employees: number;
  gross: number;
  deductions: number;
  net: number;
};

export type PayrollReportPack = {
  employeeCount: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  components: PayrollReportSlice[];
  trend: PayrollMonthSummary[];
  employees: PayrollReportPerson[];
  departments: PayrollReportDepartment[];
  statutory: PayrollReportSlice[];
};

export type PayrollOversightLookups = {
  runs: PayrollLookup[];
  runStatuses: string[];
  auditActions: string[];
  auditStatuses: string[];
};

export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number };

const qs = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

function download(path: string) {
  return apiDownload(path);
}

export const payrollAdminApi = {
  access: () => apiGet<PayrollAccess>("/api/v1/payroll-dashboard/access-context"),
  dashboard: () => apiGet<PayrollDashboard>("/api/v1/payroll-dashboard"),
  lock: () => apiPost<boolean>("/api/v1/payroll-dashboard/lock"),
  lookups: () => apiGet<PayrollLookups>("/api/v1/payroll-runs/lookups"),
  runKpis: () => apiGet<PayrollRunKpis>("/api/v1/payroll-runs/dashboard/kpis"),
  runs: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<PayrollRunRow>>(`/api/v1/payroll-runs/filter${qs({ pageNumber: 1, pageSize: 1000, ...filters })}`),
  run: (id: string) => apiGet<PayrollRunDetail>(`/api/v1/payroll-runs/${id}`),
  create: (body: SavePayrollRun) => apiPost<PayrollRunRow>("/api/v1/payroll-runs", body),
  update: (id: string, body: SavePayrollRun) => apiPut<PayrollRunRow>(`/api/v1/payroll-runs/${id}`, body),
  process: (id: string) => apiPost<PayrollRunRow>(`/api/v1/payroll-runs/${id}/process`, {}, { timeout: 300000 }),
  fetchAttendance: (id: string) =>
    apiPost<PayrollRunBoard>(`/api/v1/payroll-runs/${id}/attendance/fetch`, {}, { timeout: 300000 }),
  desk: () => apiGet<PayrollRunDeskRow[]>("/api/v1/payroll-runs/desk"),
  board: (id: string) => apiGet<PayrollRunBoard>(`/api/v1/payroll-runs/${id}/board`),
  verifyLine: (id: string, lineId: string, body: { status: string; remarks?: string }) =>
    apiPost<PayrollRunBoard>(`/api/v1/payroll-runs/${id}/lines/${lineId}/verification`, body),
  attendanceReview: (id: string, lineId: string, body: { status: string; remarks?: string }) =>
    apiPost<PayrollRunBoard>(`/api/v1/payroll-runs/${id}/lines/${lineId}/attendance-review`, body),
  approveAllAttendance: (id: string) =>
    apiPost<PayrollRunBoard>(`/api/v1/payroll-runs/${id}/attendance-review/approve-all`),
  attendanceDrilldown: (id: string, lineId: string) =>
    apiGet<PayrollAttendanceDrilldown>(`/api/v1/payroll-runs/${id}/lines/${lineId}/attendance`),
  saveDetail: (id: string, body: SavePayrollDeskDetail) =>
    apiPut<PayrollRunBoard>(`/api/v1/payroll-runs/${id}/details`, body),
  sendBack: (id: string) => apiPost<PayrollRunRow>(`/api/v1/payroll-runs/${id}/send-back`),
  cancel: (id: string) => apiPost<PayrollRunRow>(`/api/v1/payroll-runs/${id}/cancel`),
  delete: (id: string) => apiDelete(`/api/v1/payroll-runs/${id}`),
  verifyHr: (id: string) => apiPost<PayrollRunRow>(`/api/v1/payroll-runs/${id}/verify-hr`),
  approveFinance: (id: string) => apiPost<PayrollRunRow>(`/api/v1/payroll-runs/${id}/approve-finance`),
  lockRun: (id: string) => apiPost<PayrollRunRow>(`/api/v1/payroll-runs/${id}/lock`),
  release: (id: string) => apiPost<PayrollRunRow>(`/api/v1/payroll-runs/${id}/release`),
  dump: (id: string) => download(`/api/v1/payroll-runs/${id}/dump`),
  oversightLookups: () => apiGet<PayrollOversightLookups>("/api/v1/payroll-oversight/lookups"),
  audit: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<PayrollAuditRow>>(`/api/v1/payroll-oversight/audit/filter${qs({ pageNumber: 1, pageSize: 1000, ...filters })}`),
  monthly: (filters: Record<string, string | number | undefined>) =>
    apiGet<PayrollMonthSummary[]>(`/api/v1/payroll-oversight/reports/monthly${qs(filters)}`),
  reportPack: (filters: Record<string, string | number | undefined>) =>
    apiGet<PayrollReportPack>(`/api/v1/payroll-oversight/reports/pack${qs(filters)}`),
  filteredDump: (filters: Record<string, string | number | undefined>) =>
    download(`/api/v1/payroll-oversight/reports/dump${qs(filters)}`),
  payslips: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<PayslipAdminRow>>(`/api/v1/payroll-payslips/filter${qs({ pageNumber: 1, pageSize: 1000, ...filters })}`),
  downloadPayslip: (id: string) => download(`/api/v1/payroll-payslips/${id}/file`),
  payslipDetail: (id: string) => apiGet<PayslipView>(`/api/v1/payroll-payslips/${id}`),
};

export const payrollAdminKeys = {
  all: ["people-payroll"] as const,
  dashboard: ["people-payroll", "dashboard"] as const,
  lookups: ["people-payroll", "lookups"] as const,
  kpis: ["people-payroll", "kpis"] as const,
  runs: (filters: object) => ["people-payroll", "runs", filters] as const,
  run: (id: string) => ["people-payroll", "run", id] as const,
  payslips: (filters: object) => ["people-payroll", "payslips", filters] as const,
  oversight: ["people-payroll", "oversight"] as const,
  audit: (filters: object) => ["people-payroll", "audit", filters] as const,
  monthly: (filters: object) => ["people-payroll", "monthly", filters] as const
};
