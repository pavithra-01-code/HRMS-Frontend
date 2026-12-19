import { apiGet, apiPost, apiPut, http } from './client';

export type AttendanceSetting = {
  requestType: string;
  title: string;
  isEnabled: boolean;
  allowsFutureDates: boolean;
  beforeValue?: number | null;
  beforeUnit?: string | null;
  afterDays?: number | null;
  from?: string | null;
  to?: string | null;
};

export type AttendanceSettingWrite = {
  isEnabled: boolean;
  beforeValue?: number | null;
  beforeUnit?: string | null;
  afterDays?: number | null;
};

export type VendorPunch = {
  employeeCode: string;
  punchTime: string;
  punchType: string;
  status: string;
  error?: string | null;
};

export type VendorPunchLine = { employeeCode: string; punchTime: string; punchType?: string | null };
export type VendorBatch = { accepted: number; queued: number; processed: number; message: string };

export type ScreeningRow = { id: string; checkType: string; status: string; summary?: string | null; createdDate: string };

export type WorkforceRow = {
  id: string;
  employeeName?: string | null;
  operationType: string;
  operationDate: string;
  status: string;
  reason: string;
};

export type LeaveImportResult = { updated: number; failed: number; errors: string[] };

const root = "/api/v1/feature-pack";

export const featurePackApi = {
  settings: () => apiGet<AttendanceSetting[]>(`${root}/attendance-submission`),
  saveSetting: (requestType: string, body: AttendanceSettingWrite) =>
    apiPut<AttendanceSetting>(`${root}/attendance-submission/${requestType}`, body),
  vendorPunches: () => apiGet<VendorPunch[]>(`${root}/vendor-punches`),
  queueVendor: (lines: VendorPunchLine[]) => apiPost<VendorBatch>(`${root}/vendor-punches`, lines),
  screenings: (invitationId: string) => apiGet<ScreeningRow[]>(`${root}/screenings/${invitationId}`),
  runScreening: (invitationId: string, checkType: string) =>
    apiPost<ScreeningRow>(`${root}/screenings/${invitationId}`, { checkType }),
  operations: () => apiGet<WorkforceRow[]>(`${root}/workforce-operations`),
  saveOperation: (body: { employeeId?: string | null; operationType: string; operationDate: string; reason: string }) =>
    apiPost<WorkforceRow>(`${root}/workforce-operations`, body),
  decideOperation: (id: string, status: "Approved" | "Rejected") =>
    apiPost<WorkforceRow>(`${root}/workforce-operations/${id}/${status}`),
  exportBalances: async (year: number) => {
    const response = await http.get(`${root}/leave-balances/export`, { params: { year }, responseType: "blob" });
    const blob = response.data as Blob;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `leave-balances-${year}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },
  importBalances: (csv: string, year: number) => apiPost<LeaveImportResult>(`${root}/leave-balances/import`, { csv, year })
};

export const featurePackKeys = {
  settings: ["feature-pack", "attendance-submission"] as const,
  vendor: ["feature-pack", "vendor-punches"] as const,
  screenings: (id: string) => ["feature-pack", "screenings", id] as const,
  operations: ["feature-pack", "workforce"] as const
};
