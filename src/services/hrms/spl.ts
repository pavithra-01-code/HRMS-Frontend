import { apiDelete, apiDownload, apiGet, apiPost, apiPut } from './client';

export interface SplPolicyDto {
  id: string;
  branchId?: string | null;
  leaveTypeId?: string | null;
  isEnabled: boolean;
  leaveName: string;
  leaveCode: string;
  description?: string | null;
  status: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  leaveYear: number;
  applicableCategories: string[];

  enableSalaryStructureEligibility: boolean;
  eligibleSalaryStructureIds: string[];
  enableManualLeaderEligibility: boolean;
  enableAutoEligibilityValidation: boolean;
  allowHrEligibilityOverride: boolean;

  entitlementMethod: 'Fixed' | 'Individual' | 'Manual' | string;
  fixedEntitlementDays?: number | null;
  renewalFrequency: 'Annual' | 'None' | string;
  annualRenewalEnabled: boolean;
  entitlementEffectiveDate?: string | null;
  entitlementExpiryDate?: string | null;
  carryForwardEnabled: boolean;
  maxCarryForwardDays?: number | null;
  expiryHandling: 'Lapse' | 'CarryForward' | string;
  maxEntitlementDays?: number | null;
  allowAdditionalGrants: boolean;
  allowNegativeBalance: boolean;

  transfersEnabled: boolean;
  allowTransferToAnyActiveEmployee: boolean;
  allowedRecipientDepartmentIds: string[];
  allowedRecipientCategories: string[];
  allowMultipleTransfers: boolean;
  maxDaysPerTransfer?: number | null;
  maxCumulativeDaysPerRecipient?: number | null;
  allowPartialDayTransfer: boolean;
  minTransferableUnit: number;
  requireTransferReason: boolean;
  requireTransferRemarks: boolean;
  requireTransferApproval: boolean;
  allowTransferCancellation: boolean;
  allowTransferReversal: boolean;
  allowSelfTransfer: boolean;
  allowRecipientRedistribution: boolean;

  transferApprovalMode: string;
  leaveApplicationApprovalMode: string;
  configurationVersion?: number;
  modifiedDate?: string | null;
}

export interface SplLookupItemDto {
  id: string;
  name: string;
  code?: string | null;
}

export interface SplEmployeeLookupDto {
  id: string;
  employeeCode: string;
  name: string;
  departmentName?: string | null;
  designationName?: string | null;
  salaryStructureName?: string | null;
  isActive: boolean;
  currentSplBalance: number;
}

export interface SplLookupsDto {
  salaryStructures: SplLookupItemDto[];
  departments: SplLookupItemDto[];
  branches: SplLookupItemDto[];
  employmentTypes: string[];
  activeEmployees: SplEmployeeLookupDto[];
}

export interface SplLeaderEligibilityDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName?: string | null;
  designationName?: string | null;
  salaryStructureName?: string | null;
  sourceType: string;
  individualEntitlementDays?: number | null;
  isHrOverride: boolean;
  overrideReason?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isActive: boolean;
  meetsSalaryStructureRule: boolean;
  currentlyEligible: boolean;
}

export interface SaveSplLeaderEligibilityDto {
  employeeId: string;
  individualEntitlementDays?: number | null;
  isHrOverride: boolean;
  overrideReason?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
}

export interface SplInitialLeaderCandidateDto {
  searchName: string;
  matchStatus: string;
  matches: SplEmployeeLookupDto[];
}

export interface SplSeedInitialLeadersResultDto {
  addedCount: number;
  alreadyPresentCount: number;
  salaryStructuresLinkedCount: number;
  candidates: SplInitialLeaderCandidateDto[];
}

export interface GrantSplEntitlementDto {
  employeeId: string;
  leaveYear: number;
  grantType: string;
  grantedDays: number;
  carriedForwardDays: number;
  effectiveDate?: string | null;
  expiryDate?: string | null;
  remarks?: string | null;
}

export interface SplEntitlementGrantDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  leaveYear: number;
  grantType: string;
  grantedDays: number;
  carriedForwardDays: number;
  effectiveDate: string;
  expiryDate?: string | null;
  remarks?: string | null;
  createdDate: string;
}

export interface SplDashboardSummaryDto {
  totalEntitlement: number;
  totalTransferred: number;
  totalConsumed: number;
  pendingTransfers: number;
  availableBalance: number;
}

export interface SplLeaderRowDto {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName?: string | null;
  designationName?: string | null;
  salaryStructureName?: string | null;
  originalEntitlement: number;
  receivedDays: number;
  transferredDays: number;
  consumedDays: number;
  pendingTransferDays: number;
  availableBalance: number;
  policyStatus: string;
  canTransfer: boolean;
}

export interface SplLeadershipDashboardDto {
  canViewOrgWide: boolean;
  isAuthorizedLeader: boolean;
  policyEnabled: boolean;
  leaveName: string;
  leaveCode: string;
  leaveYear: number;
  summary: SplDashboardSummaryDto;
  leaders: SplLeaderRowDto[];
}

export interface CreateSplTransferDto {
  sourceEmployeeId?: string | null;
  recipientEmployeeId: string;
  days: number;
  effectiveDate?: string | null;
  expiryDate?: string | null;
  reason: string;
  remarks?: string | null;
  idempotencyKey?: string | null;
}

export interface SplTransferDto {
  id: string;
  leaveYear: number;
  sourceEmployeeId: string;
  sourceEmployeeCode: string;
  sourceEmployeeName: string;
  recipientEmployeeId: string;
  recipientEmployeeCode: string;
  recipientEmployeeName: string;
  recipientDepartmentName?: string | null;
  originalOwnerEmployeeId: string;
  originalOwnerName: string;
  days: number;
  consumedDays: number;
  reservedDays: number;
  reversedDays: number;
  reversibleDays: number;
  transferDate: string;
  effectiveDate: string;
  expiryDate?: string | null;
  reason: string;
  remarks?: string | null;
  transferStatus: string;
  approvalStatus: string;
  rejectionReason?: string | null;
  createdByName?: string | null;
}

export interface SplTransactionDto {
  id: string;
  leaveYear: number;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  transactionType: string;
  creditDays: number;
  debitDays: number;
  referenceTransferId?: string | null;
  referenceLeaveRequestId?: string | null;
  originalOwnerName?: string | null;
  description: string;
  transactionDate: string;
}

export interface MySplSummaryDto {
  policyEnabled: boolean;
  leaveTypeId?: string | null;
  leaveName: string;
  leaveCode: string;
  leaveYear: number;
  isAuthorizedLeader: boolean;
  canTransfer: boolean;
  availableSpl: number;
  entitledSpl: number;
  receivedSpl: number;
  transferredOutSpl: number;
  consumedSpl: number;
  pendingApprovalSpl: number;
  transactions: SplTransactionDto[];
}

export interface SplReportRowDto {
  transferId: string;
  transferDate: string;
  originalOwnerName: string;
  fromLeaderCode: string;
  fromLeaderName: string;
  fromSalaryStructure?: string | null;
  toEmployeeCode: string;
  toEmployeeName: string;
  toDepartment?: string | null;
  transferredDays: number;
  consumedDays: number;
  reservedDays: number;
  reversedDays: number;
  remainingDays: number;
  transferStatus: string;
  approvalStatus: string;
  effectiveDate: string;
  expiryDate?: string | null;
  reason: string;
}

export interface SplAuditLogDto {
  id: string;
  action: string;
  entityType: string;
  entityPublicId?: string | null;
  remarks?: string | null;
  performedByName?: string | null;
  performedAt: string;
}

export interface SplReportDto {
  summary: SplDashboardSummaryDto;
  rows: SplReportRowDto[];
  recentAuditLogs: SplAuditLogDto[];
}

const root = '/api/v1/spl';

export const splKeys = {
  all: ['spl'] as const,
  policy: (leaveYear?: number) => [...splKeys.all, 'policy', leaveYear ?? 'current'] as const,
  lookups: (leaveYear?: number) => [...splKeys.all, 'lookups', leaveYear ?? 'current'] as const,
  leaders: (leaveYear: number) => [...splKeys.all, 'eligibility', leaveYear] as const,
  entitlements: (leaveYear: number) => [...splKeys.all, 'entitlements', leaveYear] as const,
  dashboard: (leaveYear: number) => [...splKeys.all, 'dashboard', leaveYear] as const,
  recipients: (search: string, leaveYear: number) => [...splKeys.all, 'recipients', search, leaveYear] as const,
  transfers: (leaveYear: number) => [...splKeys.all, 'transfers', leaveYear] as const,
  transactions: (leaveYear: number, employeeId?: string) => [...splKeys.all, 'transactions', leaveYear, employeeId ?? 'self'] as const,
  mySummary: (leaveYear: number) => [...splKeys.all, 'me', leaveYear] as const,
  report: (params: Record<string, string | number | undefined>) => [...splKeys.all, 'report', params] as const,
};

function qs(params: Record<string, string | number | undefined | null>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') sp.set(k, String(v));
  });
  const str = sp.toString();
  return str ? `?${str}` : '';
}

export const splApi = {
  getPolicy: (leaveYear?: number) => apiGet<SplPolicyDto>(`${root}/policy${qs({ leaveYear })}`),
  savePolicy: (body: SplPolicyDto) => apiPut<SplPolicyDto>(`${root}/policy`, body),
  getLookups: (leaveYear?: number) => apiGet<SplLookupsDto>(`${root}/lookups${qs({ leaveYear })}`),

  getEligibleLeaders: (leaveYear: number) =>
    apiGet<SplLeaderEligibilityDto[]>(`${root}/eligibility${qs({ leaveYear })}`),
  addEligibleLeader: (body: SaveSplLeaderEligibilityDto) =>
    apiPost<SplLeaderEligibilityDto>(`${root}/eligibility`, body),
  removeEligibleLeader: (eligibilityId: string, reason?: string) =>
    apiDelete(`${root}/eligibility/${eligibilityId}${qs({ reason })}`),
  seedInitialLeaders: () =>
    apiPost<SplSeedInitialLeadersResultDto>(`${root}/eligibility/seed-initial`, {}),

  getEntitlementGrants: (leaveYear: number) =>
    apiGet<SplEntitlementGrantDto[]>(`${root}/entitlements${qs({ leaveYear })}`),
  grantEntitlement: (body: GrantSplEntitlementDto) =>
    apiPost<SplEntitlementGrantDto>(`${root}/entitlements/grant`, body),

  getLeadershipDashboard: (leaveYear: number) =>
    apiGet<SplLeadershipDashboardDto>(`${root}/leadership/dashboard${qs({ leaveYear })}`),
  searchRecipients: (search: string, leaveYear: number) =>
    apiGet<SplEmployeeLookupDto[]>(`${root}/leadership/recipients${qs({ search, leaveYear })}`),
  createTransfer: (body: CreateSplTransferDto) =>
    apiPost<SplTransferDto>(`${root}/leadership/transfers`, body),
  getTransfers: (leaveYear: number, leaderId?: string, recipientId?: string, status?: string) =>
    apiGet<SplTransferDto[]>(
      `${root}/leadership/transfers${qs({ leaveYear, leaderId, recipientId, status })}`,
    ),
  getTransactions: (leaveYear: number, employeeId?: string | null) =>
    apiGet<SplTransactionDto[]>(`${root}/me/transactions${qs({ leaveYear, employeeId })}`),

  approveTransfer: (id: string, remarks?: string) =>
    apiPost<SplTransferDto>(`${root}/transfers/${id}/approve`, { remarks: remarks ?? null }),
  rejectTransfer: (id: string, remarks?: string) =>
    apiPost<SplTransferDto>(`${root}/transfers/${id}/reject`, { remarks: remarks ?? null }),
  cancelTransfer: (id: string, remarks?: string) =>
    apiPost<SplTransferDto>(`${root}/transfers/${id}/cancel`, { remarks: remarks ?? null }),
  reverseTransfer: (id: string, reverseDays?: number | null, reason = '') =>
    apiPost<SplTransferDto>(`${root}/transfers/${id}/reverse`, { reverseDays, reason }),

  getMySummary: (leaveYear: number) => apiGet<MySplSummaryDto>(`${root}/me/summary${qs({ leaveYear })}`),

  getReport: (params: {
    leaveYear?: number;
    leaderId?: string;
    employeeId?: string;
    departmentId?: string;
    salaryStructureId?: string;
    transferStatus?: string;
    fromDate?: string;
    toDate?: string;
  }) => apiGet<SplReportDto>(`${root}/reports${qs(params)}`),

  exportReportCsv: (params: {
    leaveYear?: number;
    leaderId?: string;
    employeeId?: string;
    departmentId?: string;
    salaryStructureId?: string;
    transferStatus?: string;
    fromDate?: string;
    toDate?: string;
  }) =>
    apiDownload(
      `${root}/reports/export${qs(params)}`,
      `spl-report-${params.leaveYear ?? new Date().getFullYear()}.csv`,
    ),
};
