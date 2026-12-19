import { apiGet, apiPost, apiPostForm, apiPut } from './client';

export type OffboardingLookup = { id: string; name: string; code?: string | null };

export type OffboardingListRow = {
  id: string;
  caseNumber: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  designationName?: string | null;
  separationType: string;
  status: string;
  lastWorkingDate?: string | null;
  confirmedLastWorkingDate?: string | null;
  nextAction: string;
  nextActionKey: string;
  openAssetCount: number;
  openExceptionCount: number;
  exitInterviewCompleted: boolean;
  accountDeactivated: boolean;
  relievingLetterGenerated: boolean;
  experienceLetterGenerated: boolean;
  personalEmailVerified: boolean;
  personalEmail?: string | null;
  finalSettlementDocumentStatus: string;
  handoverStatus: string;
  handoverClientTransferStatus: string;
};

export type OffboardingDocument = {
  id: string;
  documentType: string;
  documentStatus: string;
  emailStatus: string;
  fileName?: string | null;
  sentTo?: string | null;
  sentDate?: string | null;
  documentVersion?: number;
  publishedDate?: string | null;
};

export type ExitDocumentSendItemResult = {
  documentId: string;
  documentType: string;
  documentVersion: number;
  outcome: string;
  message?: string | null;
};

export type SendExitDocumentsResult = {
  detail: OffboardingDetail;
  recipientEmail: string;
  results: ExitDocumentSendItemResult[];
  summary: string;
};

export type OffboardingHistory = {
  id: number;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  remarks?: string | null;
  createdDate: string;
};

export type OffboardingException = {
  id: string;
  category: string;
  severity: string;
  reason: string;
  status: string;
  resolution?: string | null;
};

export type ExitAsset = {
  id: string;
  allocationId?: number;
  assetAllocationId?: number;
  assetCode: string;
  assetName: string;
  allocationStatus: string;
  allocatedDate: string;
  isCurrent: boolean;
  returnRequestDate?: string | null;
  assetCategory?: string | null;
  serialNumber?: string | null;
  conditionAtReturn?: string | null;
  remarks?: string | null;
  actualReturnDate?: string | null;
  verifiedByName?: string | null;
  isManual?: boolean;
  isMandatory?: boolean;
  allocationPublicId?: string | null;
  employeeAcknowledged?: boolean;
  conditionAtAllocation?: string | null;
  expectedReturnDate?: string | null;
  brand?: string | null;
  modelNumber?: string | null;
  requiresAcknowledgement?: boolean;
  acknowledgedDate?: string | null;
};

export type AvailableExitAsset = {
  id: string;
  assetId: number;
  assetCode: string;
  assetName: string;
  categoryName?: string | null;
  serialNumber?: string | null;
};

export type AssignableExitAsset = {
  allocationId: string;
  assetCode: string;
  assetName: string;
  assetCategory?: string | null;
  serialNumber?: string | null;
  allocatedDate: string;
  currentCondition?: string | null;
};

export type AssetHandoverReceiver = {
  id: string;
  name: string;
  title?: string | null;
};

export type AssetHandoverActivity = {
  key: string;
  label: string;
  completed: boolean;
};

export type AssetHandoverHistory = {
  id: number;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  remarks?: string | null;
  createdDate: string;
  actorName?: string | null;
};

export type AssetHandoverPackage = {
  id: string;
  status: string;
  handoverDate?: string | null;
  handoverLocation?: string | null;
  receivedByUserId?: string | null;
  receivedByName?: string | null;
  remarks?: string | null;
  reportingManagerName?: string | null;
  locations: string[];
  receivers: AssetHandoverReceiver[];
  assets: ExitAsset[];
  evidence: import('./workspace').ExitAttachment[];
  activities: AssetHandoverActivity[];
  returnedCount: number;
  totalCurrentCount: number;
  activitiesCompleted: number;
  activitiesTotal: number;
  stepIndex: number;
  canEdit: boolean;
  canSubmit: boolean;
  canApprove: boolean;
  canMarkReturned: boolean;
  canReject?: boolean;
  handoverStatusLabel?: string;
  caseNumber?: string;
  employeeName?: string;
  employeeCode?: string;
  departmentName?: string | null;
  designationName?: string | null;
  lastWorkingDate?: string | null;
  handoverDueDate?: string | null;
  pendingAssetCount?: number;
  openExceptionCount?: number;
  exceptions?: OffboardingException[];
  history?: AssetHandoverHistory[];
};

export type AssetHandoverBoardSummary = {
  totalCases: number;
  notStarted: number;
  inProgress: number;
  pendingVerification: number;
  cleared: number;
  withExceptions: number;
};

export type AssetHandoverBoardRow = {
  id: string;
  caseNumber: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  designationName?: string | null;
  reportingManagerName?: string | null;
  lastWorkingDate?: string | null;
  handoverDueDate?: string | null;
  assignedAssetCount: number;
  returnedAssetCount: number;
  pendingAssetCount: number;
  exceptionCount: number;
  handoverStatus: string;
  packageStatus: string;
  lastUpdatedUtc?: string | null;
};

export type AssetHandoverBoard = {
  summary: AssetHandoverBoardSummary;
  items: AssetHandoverBoardRow[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
};

export type SettlementLine = {
  key: string;
  label: string;
  kind: 'EARNING' | 'DEDUCTION' | string;
  amount: number;
};

export type SettlementConfirmation = {
  id: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  documentStatus: string;
  uploadedDate: string;
};

export type SettlementCalculation = {
  periodStart: string;
  periodEnd: string;
  confirmedLwd: string;
  paidThroughDate?: string | null;
  joinDate: string;
  periodBasisNote: string;
  masterSalary: number;
  salaryStructureName?: string | null;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  pendingSalaryAmount: number;
  pendingSalaryManuallyAdjusted: boolean;
  calculatedAt: string;
  calculatedByDisplayName?: string | null;
  attendance: {
    workingDays: number;
    daysWorked: number;
    leaveDays: number;
    lateDays: number;
    paidLeaveDays: number;
    nightShiftDays: number;
    attendanceRowCount: number;
  };
  earningsBreakdown: { code: string; name: string; componentType: string; amount: number }[];
  deductionBreakdown: { code: string; name: string; componentType: string; amount: number }[];
  engine?: string;
  recoveries?: SettlementRecoveryItem[];
  manualLineKeys?: string[];
  warnings?: string[];
  leaveEncashments?: SettlementLeaveEncashmentItem[];
  statutoryItems?: SettlementStatutoryItem[];
};

export type SettlementLeaveEncashmentItem = {
  leaveTypeId: string;
  leaveTypeCode: string;
  leaveTypeName: string;
  balanceDays: number;
  alreadyEncachedDays: number;
  eligibleDays: number;
  encashableDays: number;
  salaryBasis?: string | null;
  dayDivisor?: number | null;
  dailyRate?: number | null;
  amount: number;
  eligibility: string;
  explanation: string;
  formula: string;
};

export type SettlementStatutoryItem = {
  code: string;
  name: string;
  amount: number;
  isEmployeeDeduction: boolean;
  eligibility: string;
  explanation: string;
};

export type SettlementRecoveryItem = {
  category: string;
  lineKey: string;
  kind: string;
  sourceId: string;
  sourceType: string;
  reference: string;
  suggestedAmount: number;
  appliedAmount: number;
  eligibility: string;
  explanation: string;
  manuallyAdjusted: boolean;
  exclusionReason?: string | null;
};

export type SettlementPayment = {
  approvedNetAmount: number;
  paidAmount?: number | null;
  paymentDate?: string | null;
  paymentMode?: string | null;
  transactionReference?: string | null;
  paidAt?: string | null;
  paidByDisplayName?: string | null;
  paymentRemarks?: string | null;
  isZeroBalance: boolean;
  isNegativeHold: boolean;
  evidenceDocumentId?: string | null;
};

export type MarkSettlementPaidRequest = {
  paymentDate: string;
  paymentMode: string;
  transactionReference?: string | null;
  remarks?: string | null;
  confirmedAmount?: number | null;
  confirmZeroBalance?: boolean;
};

export type OffboardingSettlement = {
  id?: string | null;
  status: string;
  settlementDate?: string | null;
  grossAmount: number;
  deductionAmount: number;
  netAmount: number;
  paymentReference?: string | null;
  remarks?: string | null;
  uan?: string | null;
  pan?: string | null;
  uanMasked?: string | null;
  panMasked?: string | null;
  lines: SettlementLine[];
  canEdit: boolean;
  canSubmit: boolean;
  canApprove: boolean;
  canReject: boolean;
  confirmationDocuments?: SettlementConfirmation[];
  history?: OffboardingHistory[];
  canCalculate?: boolean;
  calculation?: SettlementCalculation | null;
  confirmedLastWorkingDate?: string | null;
  canMarkPaid?: boolean;
  canCompleteSettlement?: boolean;
  payment?: SettlementPayment | null;
};

export type DeactivationBlocker = { code: string; message: string };

export type DeactivationException = {
  id: string;
  category: string;
  status: string;
  reason: string;
  resolution?: string | null;
  resolvedDate?: string | null;
};

export type DeactivationReadiness = {
  offboardingId: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  caseStatus: string;
  employeeIsActive: boolean;
  userAccountActive: boolean;
  linkedUserCount: number;
  confirmedLastWorkingDate?: string | null;
  settlementStatus?: string | null;
  settlementSatisfied: boolean;
  handoverStatus: string;
  openAssetCount: number;
  assetsSatisfied: boolean;
  exitInterviewCompleted: boolean;
  feedbackFormAssigned: boolean;
  feedbackFinalized: boolean;
  feedbackSatisfied: boolean;
  relievingLetterGenerated: boolean;
  experienceLetterGenerated: boolean;
  lettersPublished: boolean;
  personalEmailVerified: boolean;
  lettersSent: boolean;
  accountDeactivated: boolean;
  accountDeactivatedDate?: string | null;
  accountDeactivationSatisfied: boolean;
  canDeactivate: boolean;
  canComplete: boolean;
  deactivationBlockers: DeactivationBlocker[];
  completionBlockers: DeactivationBlocker[];
  approvedExceptions: DeactivationException[];
  sessionRevocationNote: string;
};

export type OffboardingDetail = OffboardingListRow & {
  effectiveDate: string;
  noticePeriodStartDate?: string | null;
  noticePeriodDays?: number | null;
  reason?: string | null;
  otherReason?: string | null;
  details?: string | null;
  handoverPlanNotes?: string | null;
  handoverRecipient?: string | null;
  handoverCriticalSystems?: string | null;
  handoverOpenItemsJson?: string | null;
  handoverPendingApprovals?: string | null;
  handoverKeyContacts?: string | null;
  handoverDocsLocation?: string | null;
  history: OffboardingHistory[];
  documents: OffboardingDocument[];
  exceptions: OffboardingException[];
};

export type OffboardingKpis = {
  totalOpen: number;
  pendingApproval: number;
  inNotice: number;
  exitInProgress: number;
  overdueLastWorkingDay: number;
  completedThisMonth: number;
};

export type OffboardingLookups = {
  employees: OffboardingLookup[];
  separationTypes: string[];
  statuses: string[];
  exitReasons: string[];
};

export type CreateOffboarding = {
  employeeId: string;
  separationType: string;
  effectiveDate: string;
  noticePeriodDays?: number | null;
  lastWorkingDate?: string | null;
  personalEmail?: string;
  personalMobile?: string;
  reason?: string;
  otherReason?: string;
  details?: string;
  createResignationRecord?: boolean;
};

export type OffboardingSection =
  | "dashboard"
  | "interviews"
  | "inprogress"
  | "checklists"
  | "exceptions"
  | "final-settlement"
  | "letters"
  | "reports";

const qs = (params: Record<string, string | undefined | boolean>) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === "" || value === false) return;
    query.set(key, String(value));
  });
  const extra = query.toString();
  return extra ? `?${extra}` : "";
};

export const offboardingApi = {
  access: () => apiGet<{
    canCreate: boolean;
    canEdit: boolean;
    canApprove: boolean;
    canComplete: boolean;
    canRecordSettlementPayment?: boolean;
    canViewDeactivationReadiness?: boolean;
    canDeactivateAccount?: boolean;
    canCompleteOffboarding?: boolean;
    canApproveException?: boolean;
  }>("/api/v1/offboardings/access-context"),
  lookups: () => apiGet<OffboardingLookups>("/api/v1/offboardings/lookups"),
  kpis: () => apiGet<OffboardingKpis>("/api/v1/offboardings/dashboard/kpis"),
  policies: () => apiGet<{ id: string; separationType: string; noticeDays: number; isActive: boolean }[]>("/api/v1/offboardings/policies"),
  filter: (filters: Record<string, string | undefined | boolean>) =>
    apiGet<{ items: OffboardingListRow[]; totalCount: number }>(`/api/v1/offboardings/filter${qs(filters)}`),
  get: (id: string) => apiGet<OffboardingDetail>(`/api/v1/offboardings/${id}`),
  create: (body: CreateOffboarding) => apiPost<OffboardingDetail>("/api/v1/offboardings", body),
  syncResignations: () => apiPost<{ created: number; skipped: number; message: string }>("/api/v1/offboardings/sync-resignations"),
  act: (id: string, action: string, body?: unknown) => apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/${action}`, body ?? {}),
  submitHandover: (id: string, body: Record<string, string | null>) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/handover/submit-plan`, body),
  handover: (id: string, step: "manager-review" | "work-transfer" | "client-transfer" | "confirm", remarks?: string) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/handover/${step}`, { remarks }),
  uploadSettlement: (id: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiPostForm<OffboardingDetail>(`/api/v1/offboardings/${id}/documents/settlement`, form);
  },
  generate: (id: string, documentType: string, createNewVersion = false) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/documents/generate`, {
      documentType,
      createNewVersion,
    }),
  generateAll: (id: string) => apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/documents/generate-all`),
  preview: (id: string, documentId: string) =>
    apiGet<{ title: string; html: string }>(`/api/v1/offboardings/${id}/documents/${documentId}/preview`),
  submitDocumentApproval: (id: string, documentId: string, remarks?: string) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/documents/${documentId}/submit-approval`, {
      remarks: remarks ?? null,
    }),
  approveDocument: (id: string, documentId: string, remarks?: string) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/documents/${documentId}/approve`, {
      remarks: remarks ?? null,
    }),
  publish: (id: string, documentId: string) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/documents/${documentId}/publish`),
  send: (
    id: string,
    body: { sendExperienceLetter: boolean; sendRelievingLetter: boolean; forceResend?: boolean },
  ) => apiPost<SendExitDocumentsResult>(`/api/v1/offboardings/${id}/send-exit-documents`, body),
  verifyEmail: (id: string) => apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/verify-personal-email`),
  resolveException: (exceptionId: string, resolution: string) =>
    apiPost(`/api/v1/offboardings/exceptions/${exceptionId}/resolve`, { resolution }),
  createException: (id: string, body: { category?: string; severity?: string; reason: string }) =>
    apiPost<OffboardingException>(`/api/v1/offboardings/${id}/exceptions`, body),
  assetHandoverBoard: (filters: Record<string, string | undefined | number> = {}) =>
    apiGet<AssetHandoverBoard>(
      `/api/v1/offboardings/asset-handover/board${qs({
        pageNumber: String(filters.pageNumber ?? 1),
        pageSize: String(filters.pageSize ?? 20),
        searchTerm: filters.searchTerm ? String(filters.searchTerm) : undefined,
        handoverStatus: filters.handoverStatus ? String(filters.handoverStatus) : undefined,
      })}`,
    ),
  exitAssets: (id: string) => apiGet<ExitAsset[]>(`/api/v1/offboardings/${id}/assets`),
  availableExitAssets: (id: string) =>
    apiGet<AvailableExitAsset[]>(`/api/v1/offboardings/${id}/assets/available`),
  assignableExitAssets: (id: string) =>
    apiGet<AssignableExitAsset[]>(`/api/v1/offboardings/${id}/assets/assignable`),
  addExitAsset: (id: string, body: { assetId: string; conditionAtAllocation?: string; remarks?: string }) =>
    apiPost<ExitAsset[]>(`/api/v1/offboardings/${id}/assets/add`, body),
  addChecklistAsset: (
    id: string,
    body: {
      mode: 'assigned' | 'manual';
      allocationId?: string;
      assetName?: string;
      assetCategory?: string;
      assetCode?: string;
      serialNumber?: string;
      expectedCondition?: string;
      isMandatory?: boolean;
      remarks?: string;
    },
  ) => apiPost<AssetHandoverPackage>(`/api/v1/offboardings/${id}/asset-handover/checklist-items`, body),
  markExitAssetsReturned: (
    id: string,
    body: { checklistItemIds?: string[]; allocationIds?: string[]; conditionAtReturn?: string; remarks?: string },
  ) => apiPost<ExitAsset[]>(`/api/v1/offboardings/${id}/assets/mark-returned`, body),
  verifyChecklistItem: (
    id: string,
    checklistItemId: string,
    body?: { conditionAtReturn?: string; remarks?: string; recoveryCost?: number },
  ) =>
    apiPost<AssetHandoverPackage>(
      `/api/v1/offboardings/${id}/asset-handover/checklist-items/${checklistItemId}/verify`,
      body ?? {},
    ),
  updateChecklistItem: (
    id: string,
    checklistItemId: string,
    body: { conditionAtReturn?: string; remarks?: string },
  ) =>
    apiPut<AssetHandoverPackage>(
      `/api/v1/offboardings/${id}/asset-handover/checklist-items/${checklistItemId}`,
      body,
    ),
  receiveExitAsset: (id: string, allocationId: string, body?: { conditionAtReturn?: string; remarks?: string; recoveryCost?: number }) =>
    apiPost<ExitAsset[]>(`/api/v1/offboardings/${id}/assets/${allocationId}/return-receive`, body ?? {}),
  updateExitAsset: (id: string, allocationId: string, body: { conditionAtReturn?: string; remarks?: string; markReturnRequested?: boolean }) =>
    apiPut<ExitAsset[]>(`/api/v1/offboardings/${id}/assets/${allocationId}`, body),
  receiveAllExitAssets: (id: string, body?: { conditionAtReturn?: string; remarks?: string }) =>
    apiPost<ExitAsset[]>(`/api/v1/offboardings/${id}/assets/return-receive-all`, body ?? {}),
  listAssetEvidence: (id: string) => apiGet<import('./workspace').ExitAttachment[]>(`/api/v1/offboardings/${id}/assets/evidence`),
  uploadAssetEvidence: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm<import('./workspace').ExitAttachment>(`/api/v1/offboardings/${id}/assets/evidence`, form);
  },
  getAssetHandover: (id: string) => apiGet<AssetHandoverPackage>(`/api/v1/offboardings/${id}/asset-handover`),
  saveAssetHandover: (
    id: string,
    body: {
      handoverDate?: string | null;
      handoverLocation?: string | null;
      receivedByUserId?: string | null;
      remarks?: string | null;
    },
  ) => apiPut<AssetHandoverPackage>(`/api/v1/offboardings/${id}/asset-handover`, body),
  submitAssetHandover: (id: string, remarks?: string) =>
    apiPost<AssetHandoverPackage>(`/api/v1/offboardings/${id}/asset-handover/submit`, { remarks }),
  approveAssetHandover: (id: string, remarks?: string) =>
    apiPost<AssetHandoverPackage>(`/api/v1/offboardings/${id}/asset-handover/approve`, { remarks }),
  rejectAssetHandover: (id: string, remarks: string) =>
    apiPost<AssetHandoverPackage>(`/api/v1/offboardings/${id}/asset-handover/reject`, { remarks }),
  getDeactivationReadiness: (id: string) =>
    apiGet<DeactivationReadiness>(`/api/v1/offboardings/${id}/deactivation-readiness`),
  deactivateAccount: (id: string, remarks?: string) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/deactivate-account`, { remarks }),
  completeOffboarding: (id: string, remarks?: string) =>
    apiPost<OffboardingDetail>(`/api/v1/offboardings/${id}/complete`, { remarks }),
  getSettlement: (id: string) => apiGet<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement`),
  calculateSettlement: (id: string) =>
    apiPost<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement/calculate`),
  saveSettlement: (
    id: string,
    body: {
      settlementDate?: string | null;
      paymentReference?: string | null;
      remarks?: string | null;
      lines: SettlementLine[];
      recoveryExclusions?: { sourceId: string; reason: string }[];
    },
  ) => apiPut<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement`, body),
  submitSettlement: (id: string, remarks?: string) =>
    apiPost<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement/submit`, { remarks }),
  approveSettlement: (id: string, remarks?: string) =>
    apiPost<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement/approve`, { remarks }),
  rejectSettlement: (id: string, remarks: string) =>
    apiPost<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement/reject`, { remarks }),
  markSettlementPaid: (id: string, body: MarkSettlementPaidRequest) =>
    apiPost<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement/mark-paid`, body),
  markSettlementPaidWithEvidence: (id: string, body: MarkSettlementPaidRequest, evidence?: File | null) => {
    const form = new FormData();
    form.append('paymentDate', body.paymentDate);
    form.append('paymentMode', body.paymentMode);
    if (body.transactionReference) form.append('transactionReference', body.transactionReference);
    if (body.remarks) form.append('remarks', body.remarks);
    if (body.confirmedAmount != null) form.append('confirmedAmount', String(body.confirmedAmount));
    if (body.confirmZeroBalance) form.append('confirmZeroBalance', 'true');
    if (evidence) form.append('evidence', evidence);
    return apiPostForm<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement/mark-paid`, form);
  },
  completeSettlement: (id: string, remarks?: string) =>
    apiPost<OffboardingSettlement>(`/api/v1/offboardings/${id}/settlement/complete`, { remarks }),
};

export const offboardingKeys = {
  all: ["people-offboarding"] as const,
  lookups: ["people-offboarding", "lookups"] as const,
  kpis: ["people-offboarding", "kpis"] as const,
  policies: ["people-offboarding", "policies"] as const,
  list: (section: string, filters: Record<string, string | undefined | boolean | number>) => ["people-offboarding", section, filters] as const,
  detail: (id: string) => ["people-offboarding", "case", id] as const
};

export const sectionQuery = (section: OffboardingSection): Record<string, string | undefined | boolean> => {
  if (section === "interviews") return { stage: "interview" };
  if (section === "inprogress") return { stage: "active" };
  if (section === "checklists") return { stage: "clearance" };
  if (section === "exceptions") return { openOnly: true };
  if (section === "letters") return { stage: "letters" };
  if (section === "final-settlement") return { stage: "settlement" };
  return {};
};
