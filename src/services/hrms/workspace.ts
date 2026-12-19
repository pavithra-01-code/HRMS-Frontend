import { apiDelete, apiDownload, apiGet, apiPost, apiPostForm, apiPut } from './client';

export type PolicySection = { id: string; title: string; category?: string | null; policyVersion: number; effectiveDate?: string | null; isMandatory: boolean; contentHtml: string };
export type CompanyPolicy = { templateName?: string | null; organizationName?: string | null; isDefaultTemplate: boolean; policies: PolicySection[] };
export type ExitForm = { wouldWorkAgain?: boolean | null; wouldRecommend?: boolean | null; metExpectations?: boolean | null; mostMeaningfulAspect?: string | null; leastSatisfyingAspect?: string | null; improvementSuggestions?: string | null };
export type ExitHistory = { action: string; toStatus?: string | null; createdDate: string; remarks?: string | null };
export type ExitAttachment = {
  id: string;
  fileName: string;
  contentType?: string | null;
  fileSizeBytes: number;
  documentStatus: string;
  uploadedDate: string;
};
export type ExitContext = {
  available: boolean; blockedMessage?: string | null; employeeName: string; employeeCode?: string | null;
  designationName?: string | null; departmentName?: string | null; locationName?: string | null; dateOfJoining?: string | null;
  reportingManagerName?: string | null; companyEmail?: string | null; existingPersonalEmail?: string | null;
  defaultNoticeDays: number; hasOpenExit: boolean; openExitStatus?: string | null; exitReasons: string[];
  hasReportingManager?: boolean;
  phoneDialCode?: string | null;
  existingPersonalMobile?: string | null;
  expectedLastWorkingDate?: string | null;
  employmentEntity?: string | null;
  employmentEntityClassification?: string | null;
  hrPartnerName?: string | null;
  secondaryManagerName?: string | null;
  hasSecondaryManager?: boolean;
  helpEmail?: string | null;
  helpPhone?: string | null;
};
export type ExitCase = {
  id: string; caseNumber: string; separationType: string; status: string; personalEmail?: string | null;
  resignationDate?: string | null; effectiveDate?: string | null; noticePeriodDays?: number | null;
  proposedLastWorkingDate?: string | null; lastWorkingDate?: string | null; confirmedLastWorkingDate?: string | null; reason?: string | null;
  otherReason?: string | null; details?: string | null; managerReviewedDate?: string | null; approvedDate?: string | null;
  clarificationRemarks?: string | null; exitForm?: ExitForm | null; handoverStatus: string;
  handoverRecipient?: string | null; handoverKeyContacts?: string | null; handoverCriticalSystems?: string | null;
  handoverOpenItemsJson?: string | null; handoverPendingApprovals?: string | null; handoverDocsLocation?: string | null;
  handoverPlanNotes?: string | null; history: ExitHistory[];
  /** Asset handover package DB status (Draft / PENDING_APPROVAL / APPROVED). */
  assetHandoverPackageStatus?: string | null;
  /** UI label: Not Started / In Progress / Pending Verification / Returned. */
  assetHandoverStatusLabel?: string | null;
  initiationType?: string | null;
  personalMobile?: string | null;
  noticePeriodStatus?: string | null;
  declarationAcceptedAt?: string | null;
  noticePeriodStartDate?: string | null;
  contractualNoticeEndDate?: string | null;
  nextAction?: string | null;
  reportingManagerName?: string | null;
  secondaryManagerName?: string | null;
  managerRemarks?: string | null;
  approvalRemarks?: string | null;
  parallelApprovals?: ParallelApprovalSummary | null;
};

export type ParallelApprovalSlot = {
  id: string;
  role: string;
  roleLabel: string;
  approverEmployeeId?: string | null;
  approverName?: string | null;
  status: string;
  remarks?: string | null;
  decisionAt?: string | null;
  assignedAt: string;
};

export type ParallelApprovalSummary = {
  overallStatus: string;
  approvedCount: number;
  requiredCount: number;
  progressLabel: string;
  slots: ParallelApprovalSlot[];
};

export type ExitSettlementSummary = {
  available: boolean;
  message?: string | null;
  settlementStatus?: string | null;
  grossAmount?: number | null;
  netAmount?: number | null;
  deductionAmount?: number | null;
  paymentStatus?: string | null;
  paymentDate?: string | null;
  canAcknowledge: boolean;
  acknowledged: boolean;
};

export type MyExitLetter = {
  id: string;
  documentType: string;
  title: string;
  documentVersion: number;
  documentStatus: string;
  publishedDate?: string | null;
  sentDate?: string | null;
  canDownload: boolean;
};

export type SystemLookup = { id: string; name: string; extra?: string | null };
export type TriggerOption = { code: string; name: string; category: string };
export type SystemLookups = {
  templates: SystemLookup[];
  roles: SystemLookup[];
  departments: SystemLookup[];
  employees: SystemLookup[];
  triggers: TriggerOption[];
  designations?: SystemLookup[];
  organizations?: SystemLookup[];
};
export type Paged<T> = { items: T[]; totalCount: number; pageNumber: number; pageSize: number };
export type EmailTemplateRow = { id: string; name: string; subject: string; isActive: boolean };
export type EmailTemplateDetail = EmailTemplateRow & { code: string; bodyHtml: string };
export type Recipient = { type: string; targetId?: string | null; targetName?: string | null };
export type RuleRow = { id: string; name: string; triggerCode: string; triggerLabel: string; runAtLocalTime?: string | null; emailTemplateName?: string | null; recipientCount: number; isActive: boolean };
export type RuleDetail = { id: string; name: string; triggerCode: string; emailTemplateId: string; runAtLocalTime?: string | null; isActive: boolean; recipients: Recipient[] };
export type AuditRow = {
  createdDate: string;
  userName?: string | null;
  userId?: string | null;
  entityName: string;
  action: string;
  details?: string | null;
  ipAddress?: string | null;
};

const qs = (filters: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== "") params.set(key, String(value)); });
  return params.toString();
};

export const growthApi = {
  policy: () => apiGet<CompanyPolicy>("/api/v1/growth/policy"),
  exitContext: () => apiGet<ExitContext>("/api/v1/growth/my-exit"),
  exitCase: () => apiGet<ExitCase | null>("/api/v1/growth/my-exit/case"),
  saveExitDraft: (body: Record<string, unknown>) => apiPost<ExitCase>("/api/v1/growth/my-exit/draft", body),
  submitExit: (body: Record<string, unknown>) => apiPost<ExitCase>("/api/v1/growth/my-exit", body),
  submitHandover: (body: Record<string, unknown>) => apiPost<ExitCase>("/api/v1/growth/my-exit/handover", body),
  exitAttachments: () => apiGet<ExitAttachment[]>("/api/v1/growth/my-exit/attachments"),
  uploadExitAttachment: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm<ExitAttachment>("/api/v1/growth/my-exit/attachments", form);
  },
  deleteExitAttachment: (documentId: string) =>
    apiDelete(`/api/v1/growth/my-exit/attachments/${documentId}`),
  exitAssets: () => apiGet<import('./offboardings').ExitAsset[]>("/api/v1/growth/my-exit/assets"),
  updateExitAsset: (allocationId: string, body: { conditionAtReturn?: string; remarks?: string; markReturnRequested?: boolean }) =>
    apiPut<import('./offboardings').ExitAsset[]>(`/api/v1/growth/my-exit/assets/${allocationId}`, body),
  acknowledgeExitAsset: (
    allocationId: string,
    body: { conditionAtReceipt?: string; remarks?: string; reportIssue?: boolean; confirmReceipt?: boolean } = {},
  ) =>
    apiPost<import('./offboardings').ExitAsset[]>(
      `/api/v1/growth/my-exit/assets/${allocationId}/acknowledge`,
      { confirmReceipt: true, ...body },
    ),
  reportExitAssetIssue: (allocationId: string, body: { conditionAtReceipt?: string; remarks?: string } = {}) =>
    apiPost<import('./offboardings').ExitAsset[]>(
      `/api/v1/growth/my-exit/assets/${allocationId}/report-issue`,
      body,
    ),
  markAllAssetsReturnRequested: () =>
    apiPost<import('./offboardings').ExitAsset[]>("/api/v1/growth/my-exit/assets/mark-all-return-requested", {}),
  submitAssetHandover: (body?: { handoverDate?: string | null; handoverLocation?: string | null; remarks?: string | null }) =>
    apiPost<ExitCase>("/api/v1/growth/my-exit/asset-handover/submit", body ?? {}),
  listAssetEvidence: () => apiGet<ExitAttachment[]>("/api/v1/growth/my-exit/assets/evidence"),
  uploadAssetEvidence: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiPostForm<ExitAttachment>("/api/v1/growth/my-exit/assets/evidence", form);
  },
  myFeedbackAssignments: () =>
    apiGet<import('./exitFeedbackForms').MyExitFeedbackAssignment[]>(
      "/api/v1/growth/my-exit/feedback-assignments",
    ),
  myFeedbackAssignment: (assignmentId: string) =>
    apiGet<import('./exitFeedbackForms').MyExitFeedbackAssignmentDetail>(
      `/api/v1/growth/my-exit/feedback-assignments/${assignmentId}`,
    ),
  saveFeedbackDraft: (
    assignmentId: string,
    body: { answers: import('./exitFeedbackForms').FeedbackAnswer[] },
  ) =>
    apiPut<import('./exitFeedbackForms').MyExitFeedbackAssignmentDetail>(
      `/api/v1/growth/my-exit/feedback-assignments/${assignmentId}/draft`,
      body,
    ),
  submitFeedback: (
    assignmentId: string,
    body: { answers: import('./exitFeedbackForms').FeedbackAnswer[] },
  ) =>
    apiPost<import('./exitFeedbackForms').MyExitFeedbackAssignmentDetail>(
      `/api/v1/growth/my-exit/feedback-assignments/${assignmentId}/submit`,
      body,
    ),
  myExitDocuments: () => apiGet<MyExitLetter[]>('/api/v1/growth/my-exit/documents'),
  downloadMyExitDocument: (documentId: string, fallbackName = 'exit-letter.html') =>
    apiDownload(`/api/v1/growth/my-exit/documents/${documentId}/download`, fallbackName),
  myExitSettlement: () => apiGet<ExitSettlementSummary>('/api/v1/growth/my-exit/settlement'),
};

export type EmailLook = {
  brand: string;
  logoBase64?: string | null;
  supportUrl: string;
  supportLabel: string;
  noteText: string;
  sampleBody: string;
  footerTitle: string;
  facebookUrl: string;
  instagramUrl: string;
  xUrl: string;
  linkedInUrl: string;
};

export type SaveEmailLook = EmailLook;

export type IntegrationSummary = {
  total: number;
  connected: number;
  disconnected: number;
  inactive: number;
};

export type IntegrationRow = {
  id: string;
  name: string;
  integrationType: string;
  provider?: string | null;
  connectionStatus: 'Connected' | 'Disconnected' | 'Inactive' | string;
  lastSyncDate?: string | null;
  isActive: boolean;
  isPlaceholder: boolean;
};

export type SmtpIntegrationConfig = {
  enabled: boolean;
  host: string;
  port: number;
  useSsl: boolean;
  username?: string | null;
  hasPassword: boolean;
  fromAddress: string;
  fromName: string;
  isEmailNotification: boolean;
};

export type BiometricIntegrationConfig = {
  vendorCompanyId?: string | null;
  defaultTimeZoneId: string;
  duplicateWindowSeconds: number;
};

export type IntegrationDetail = IntegrationRow & {
  smtp?: SmtpIntegrationConfig | null;
  biometric?: BiometricIntegrationConfig | null;
};

export type SaveIntegrationBody = {
  name?: string;
  provider?: string;
  isActive: boolean;
  smtp?: {
    enabled: boolean;
    host: string;
    port: number;
    useSsl: boolean;
    username?: string;
    password?: string;
    fromAddress: string;
    fromName: string;
    isEmailNotification: boolean;
  };
  biometric?: {
    vendorCompanyId?: string | null;
    defaultTimeZoneId: string;
    duplicateWindowSeconds: number;
  };
};

export type IntegrationsListResponse = {
  items: IntegrationRow[];
  summary: IntegrationSummary;
};

export const systemApi = {
  lookups: () => apiGet<SystemLookups>("/api/v1/system/lookups"),
  templates: (filters: Record<string, string | number | undefined>) => apiGet<Paged<EmailTemplateRow>>(`/api/v1/system/email-templates/filter?${qs(filters)}`),
  template: (id: string) => apiGet<EmailTemplateDetail>(`/api/v1/system/email-templates/${id}`),
  saveTemplate: (id: string | undefined, body: { name: string; subject: string; body: string; isActive: boolean }) =>
    id ? apiPut<EmailTemplateDetail>(`/api/v1/system/email-templates/${id}`, body) : apiPost<EmailTemplateDetail>("/api/v1/system/email-templates", body),
  deleteTemplate: (id: string) => apiDelete(`/api/v1/system/email-templates/${id}`),
  emailLook: () => apiGet<EmailLook>("/api/v1/system/email-look"),
  saveEmailLook: (body: SaveEmailLook) => apiPut<EmailLook>("/api/v1/system/email-look", body),
  integrations: () => apiGet<IntegrationsListResponse>("/api/v1/system/integrations"),
  integration: (id: string) => apiGet<IntegrationDetail>(`/api/v1/system/integrations/${id}`),
  saveIntegration: (id: string, body: SaveIntegrationBody) =>
    apiPut<IntegrationDetail>(`/api/v1/system/integrations/${id}`, body),
  createIntegration: (integrationType: string) =>
    apiPost<IntegrationRow>("/api/v1/system/integrations", { integrationType }),
  testIntegrationEmail: (id: string, toEmail: string) =>
    apiPost<boolean>(`/api/v1/system/integrations/${id}/test-email`, { toEmail }),
  rules: (filters: Record<string, string | number | undefined>) => apiGet<Paged<RuleRow>>(`/api/v1/system/notification-rules/filter?${qs(filters)}`),
  rule: (id: string) => apiGet<RuleDetail>(`/api/v1/system/notification-rules/${id}`),
  saveRule: (id: string | undefined, body: Record<string, unknown>) =>
    id ? apiPut<RuleDetail>(`/api/v1/system/notification-rules/${id}`, body) : apiPost<RuleDetail>("/api/v1/system/notification-rules", body),
  deleteRule: (id: string) => apiDelete(`/api/v1/system/notification-rules/${id}`),
  testEmail: (toEmail: string) => apiPost<boolean>("/api/v1/system/notification-rules/test-email", { toEmail }),
  sendNow: (id: string) => apiPost<boolean>(`/api/v1/system/notification-rules/${id}/send-now`),
  audit: (filters: Record<string, string | number | undefined>) => apiGet<Paged<AuditRow>>(`/api/v1/system/audit-logs/filter?${qs(filters)}`)
};

export const workspaceKeys = {
  all: ["growth"] as const,
  policy: ["growth", "policy"] as const,
  exit: ["growth", "exit"] as const,
  system: ["system"] as const,
  emailLook: ["system", "email-look"] as const,
  integrations: ["system", "integrations"] as const,
  templates: (filters: object) => ["system", "templates", filters] as const,
  rules: (filters: object) => ["system", "rules", filters] as const,
  audit: (filters: object) => ["system", "audit", filters] as const
};
