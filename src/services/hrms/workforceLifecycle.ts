import { apiGet, apiPost } from './client';

export type WorkforceLookup = { id: string; name: string; code: string };

export type OnboardingRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  offer?: string | null;
  startDate: string;
  status: string;
  checklistDone: number;
  checklistTotal: number;
  completedDate?: string | null;
  canComplete: boolean;
  canCancel: boolean;
};

export type OnboardingBoard = {
  kpis: { total: number; inProgress: number; completed: number; cancelled: number; completedMonth: number };
  items: OnboardingRow[];
};

export type OffboardingRow = {
  id: string;
  caseNumber: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  separationType: string;
  lastWorkingDate?: string | null;
  status: string;
  nextAction: string;
  openAssets: number;
  reason?: string | null;
  details?: string | null;
};

export type OffboardingBoard = {
  kpis: {
    openCases: number;
    pendingApproval: number;
    inNotice: number;
    exitInProgress: number;
    lwdOverdue: number;
    completedMonth: number;
  };
  items: OffboardingRow[];
};

const qs = (params: Record<string, string | undefined>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const extra = query.toString();
  return extra ? `?${extra}` : "";
};

export const workforceOnboardingApi = {
  lookups: () => apiGet<{ employees: WorkforceLookup[]; statuses: string[] }>("/api/v1/employee-onboardings/lookups"),
  list: (filters: Record<string, string | undefined>) =>
    apiGet<OnboardingBoard>(`/api/v1/employee-onboardings${qs(filters)}`),
  initiate: (employeeId: string, startDate: string) =>
    apiPost<OnboardingRow>("/api/v1/employee-onboardings", { employeeId, startDate }),
  complete: (id: string) => apiPost<OnboardingRow>(`/api/v1/employee-onboardings/${id}/complete`),
  cancel: (id: string) => apiPost<OnboardingRow>(`/api/v1/employee-onboardings/${id}/cancel`)
};

export const workforceOffboardingApi = {
  lookups: () =>
    apiGet<{ employees: WorkforceLookup[]; types: string[]; statuses: string[] }>("/api/v1/employee-offboardings/lookups"),
  list: (filters: Record<string, string | undefined>) =>
    apiGet<OffboardingBoard>(`/api/v1/employee-offboardings${qs(filters)}`),
  initiate: (body: { employeeId: string; separationType: string; effectiveDate: string; lastWorkingDate?: string; reason?: string; details?: string }) =>
    apiPost<OffboardingRow>("/api/v1/employee-offboardings", body)
};

export const workforceLifecycleKeys = {
  onboardingLookups: ["workforce-onboarding", "lookups"] as const,
  onboarding: (filters: Record<string, string | undefined>) => ["workforce-onboarding", filters] as const,
  offboardingLookups: ["workforce-offboarding", "lookups"] as const,
  offboarding: (filters: Record<string, string | undefined>) => ["workforce-offboarding", filters] as const
};
