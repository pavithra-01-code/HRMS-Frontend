import { apiGet, apiPost } from '@/services/hrms/client';

const root = '/api/v1/payroll/global-tax/integration';

export type ReadinessResult = {
  passed: boolean;
  taxPackLegalStatus: string;
  items: {
    key: string;
    name: string;
    required: boolean;
    passed: boolean;
    result: string;
    failureReason: string | null;
    remediation: string | null;
  }[];
};

export type IntegrationRun = {
  publicId: string;
  companyId: number;
  payrollRunPublicId: string | null;
  payrollRunId: number | null;
  countryCode: string;
  taxYear: string | null;
  periodStart: string;
  periodEnd: string;
  integrationMode: string;
  status: string;
  taxPackLegalStatus: string;
  affectsNetPay: boolean;
  employeeCount: number;
  successCount: number;
  failureCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  startedDate: string | null;
  completedDate: string | null;
  ruleVersionPublicId: string | null;
  configSnapshotPublicId: string | null;
};

export type IntegrationEmployee = {
  publicId: string;
  employeeId: number;
  employeeCode: string | null;
  employeeName: string | null;
  existingTdsWithheld: number | null;
  globalTaxableIncome: number | null;
  globalTaxLiability: number | null;
  globalTaxWithheld: number | null;
  differenceAmount: number | null;
  differenceClass: string | null;
  status: string;
  reconciliationStatus: string | null;
  strategyCode: string | null;
  calculationPublicId: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  traceSummary: string | null;
};

export type UatSession = {
  publicId: string;
  companyId: number;
  countryCode: string;
  taxYear: string | null;
  payrollRunPublicId: string | null;
  integrationRunPublicId: string | null;
  status: string;
  notes: string | null;
  createdDate: string;
  approvedDate: string | null;
  completedDate: string | null;
};

export type Activation = {
  publicId: string;
  companyId: number;
  countryCode: string;
  activationMode: string;
  lifecycleStatus: string;
  taxPackLegalStatus: string;
  featureWithholdingEnabled: boolean;
  readinessPassed: boolean;
  effectiveFrom: string | null;
  reason: string | null;
  createdDate: string;
  approvedDate: string | null;
  activatedDate: string | null;
};

export type MonitoringDashboard = {
  integrationRuns: number;
  completedRuns: number;
  failedRuns: number;
  parallelRuns: number;
  uatSessions: number;
  uatApproved: number;
  activations: number;
  activated: number;
  suspended: number;
  blockedByLegalPack: number;
};

export const globalTaxIntegrationApi = {
  readiness: (countryCode: string) =>
    apiGet<ReadinessResult>(`${root}/readiness`, { params: { countryCode } }),
  monitoring: () => apiGet<MonitoringDashboard>(`${root}/monitoring`),
  listRuns: (take = 50) => apiGet<IntegrationRun[]>(`${root}/runs`, { params: { take } }),
  getRun: (id: string) => apiGet<IntegrationRun>(`${root}/runs/${id}`),
  runEmployees: (id: string) => apiGet<IntegrationEmployee[]>(`${root}/runs/${id}/employees`),
  startRun: (body: {
    payrollRunPublicId?: string | null;
    countryCode: string;
    integrationMode: string;
    taxYear?: string | null;
    templateCode?: string | null;
    jurisdictionCode?: string | null;
    idempotencyKeyPrefix: string;
  }) => apiPost<IntegrationRun>(`${root}/runs`, body),
  listUat: (take = 50) => apiGet<UatSession[]>(`${root}/uat`, { params: { take } }),
  createUat: (body: {
    payrollRunPublicId?: string | null;
    countryCode: string;
    taxYear?: string | null;
    notes?: string | null;
  }) => apiPost<UatSession>(`${root}/uat`, body),
  startUat: (id: string) => apiPost<UatSession>(`${root}/uat/${id}/start`, {}),
  transitionUat: (id: string, action: string, reason?: string | null) =>
    apiPost<UatSession>(`${root}/uat/${id}/transition`, { action, reason: reason ?? null }),
  listActivations: () => apiGet<Activation[]>(`${root}/activations`),
  getActivation: (countryCode: string) => apiGet<Activation>(`${root}/activations/${countryCode}`),
  requestActivation: (body: {
    countryCode: string;
    mode: string;
    reason: string;
    effectiveFrom?: string | null;
  }) => apiPost<Activation>(`${root}/activations/request`, body),
  transitionActivation: (id: string, action: string, reason?: string | null) =>
    apiPost<Activation>(`${root}/activations/${id}/transition`, { action, reason: reason ?? null }),
};
