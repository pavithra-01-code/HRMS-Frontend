import type {
  GobDocumentRequirement,
  GobFormField,
  GobFormSectionConfig,
  GobStageActivityMapping,
  GobStageCapabilitiesConfig,
  GobStructuredStageConfig,
} from './stageConfiguration.types';
import type { GobAuditLog } from './globalOnboarding.types';

export interface GobPolicyRuntimeItemState {
  policyId: string;
  readSeconds: number;
  readCompleted: boolean;
  acknowledged: boolean;
  acceptedName?: string | null;
  acknowledgedAtUtc?: string | null;
}

export interface GobVideoRuntimeItemState {
  videoId: string;
  watchedSeconds: number;
  watchPercent: number;
  completed: boolean;
  completedAtUtc?: string | null;
}

export interface GobAcknowledgementRuntimeState {
  acknowledged: boolean;
  typedName?: string | null;
  checkedItems: string[];
  acknowledgedAtUtc?: string | null;
}

export interface GobESignRuntimeState {
  signed: boolean;
  signerName?: string | null;
  signatureData?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  signedAtUtc?: string | null;
}

export interface GobPhotoRuntimeState {
  uploaded: boolean;
  fileStorageId?: number | null;
  filePublicId?: string | null;
  fileName?: string | null;
  uploadedAtUtc?: string | null;
}

export interface GobVerificationCheckResultState {
  checkId: string;
  checkCode: string;
  status: 'Pending' | 'InProgress' | 'Review' | 'Cleared' | 'Failed' | 'Exception' | string;
  scoreOrValue?: string | null;
  evidenceNotes?: string | null;
  riskLevel?: string | null;
  screeningSummary?: string | null;
  reviewerName?: string | null;
  reviewedAtUtc?: string | null;
  eligibilityStatus?: string | null;
  extractionStatus?: string | null;
  extractionConfidence?: number | null;
  extractionRemarks?: string | null;
  reportDate?: string | null;
  bureauName?: string | null;
  reportReference?: string | null;
  appliedRuleId?: string | null;
  appliedRuleName?: string | null;
  appliedRuleVersion?: number | null;
  clearScoreThreshold?: number | null;
  exceptionStatus?: string | null;
  exceptionReason?: string | null;
  exceptionApprovalReference?: string | null;
  exceptionRemarks?: string | null;
  exceptionApprovalDocumentId?: string | null;
  exceptionSubmittedBy?: string | null;
  exceptionSubmittedAtUtc?: string | null;
  exceptionReviewedBy?: string | null;
  exceptionReviewedAtUtc?: string | null;
  requestStatus?: string | null;
  requestSentAtUtc?: string | null;
  reportUploadedAtUtc?: string | null;
  recruiterNotified?: boolean;
}

export interface GobQuizOverrideRuntimeState {
  extraAttemptsGranted: number;
  hrApprovedOverride: boolean;
  overrideByName?: string | null;
  overrideReason?: string | null;
  overrideAtUtc?: string | null;
}

export interface GobScreeningConfig {
  surepassConfigured: boolean;
  ecourtAdvanceEnabled: boolean;
  ecourtIndividualEnabled: boolean;
  pepEnabled: boolean;
  providerMode: 'Live' | 'ManualFallback' | string;
  statusMessage?: string | null;
}

export interface GobScreeningRunResult {
  kind: 'EcourtAdvance' | 'EcourtIndividual' | 'Pep' | string;
  providerMode: 'Live' | 'ManualFallback' | string;
  status: 'Completed' | 'PendingFetch' | 'Failed' | string;
  riskLevel: 'None' | 'Low' | 'Medium' | 'High' | string;
  summary: string;
  externalCaseId?: string | null;
  executedAtUtc: string;
  executedBy: string;
  matchedRecordsCount: number;
  rawPayloadPreview?: string | null;
}

export interface GobCibilRuntimeSummary {
  requestStatus?: string | null;
  extractionStatus?: string | null;
  eligibilityStatus?: string | null;
  exceptionStatus?: string | null;
  scoreOrValue?: string | null;
  reportDate?: string | null;
  bureauName?: string | null;
  reportReference?: string | null;
  extractionConfidence?: number | null;
  appliedRuleVersion?: number | null;
  clearScoreThreshold?: number | null;
  appliedRuleName?: string | null;
  hasReportDocument?: boolean;
  hasMdApprovalDocument?: boolean;
}

export interface GobVerificationRuntimeState {
  consentGiven: boolean;
  consentAtUtc?: string | null;
  checks: GobVerificationCheckResultState[];
  screenings?: GobScreeningRunResult[];
  cibil?: GobCibilRuntimeSummary | null;
}

export interface GobTaskRuntimeItemState {
  taskId: string;
  status: 'Pending' | 'InProgress' | 'Completed' | 'NotApplicable' | string;
  evidenceNotes?: string | null;
  completedByName?: string | null;
  completedAtUtc?: string | null;
}

export interface GobCustomActivityRuntimeState {
  confirmed: boolean;
  notes?: string | null;
  confirmedAtUtc?: string | null;
}

export interface GobStageCapabilityRuntimeState {
  policies: GobPolicyRuntimeItemState[];
  videos: GobVideoRuntimeItemState[];
  acknowledgement?: GobAcknowledgementRuntimeState | null;
  eSign?: GobESignRuntimeState | null;
  photo?: GobPhotoRuntimeState | null;
  verification?: GobVerificationRuntimeState | null;
  tasks: GobTaskRuntimeItemState[];
  customActivity?: GobCustomActivityRuntimeState | null;
  quizOverride?: GobQuizOverrideRuntimeState | null;
}

export interface GobActivityGate {
  activityCode: string;
  activityType: string;
  unlocked: boolean;
  lockReason?: string | null;
  complete: boolean;
}

export interface GobPortalPrerequisiteGate {
  policiesComplete: boolean;
  videosUnlocked: boolean;
  videosLockReason?: string | null;
  videosComplete: boolean;
  quizUnlocked: boolean;
  quizLockReason?: string | null;
  quizComplete: boolean;
  acknowledgementComplete: boolean;
  eSignComplete: boolean;
  photoComplete: boolean;
  activityGates?: Record<string, GobActivityGate> | null;
}

export interface GobPortalStageSummary {
  stageId: string;
  stageCode: string;
  stageName: string;
  description?: string | null;
  stageType: string;
  iconKey: string;
  stageOrder: number;
  isApplicable: boolean;
  isMandatory: boolean;
  stageStatus: string;
  isLocked: boolean;
  lockReason?: string | null;
  correctionRemarks?: string | null;
  enabledCapabilityCount: number;
  lastSavedAtUtc?: string | null;
  submittedAtUtc?: string | null;
  completedAtUtc?: string | null;
}

export interface GobPortalStatusBreakdown {
  completed: number;
  inProgress: number;
  pending: number;
  correctionRequired: number;
  locked: number;
  notApplicable: number;
}

export interface GobPortalRecentUpdate {
  stageName: string;
  title: string;
  status: string;
  timestampUtc: string;
}

export interface GobPortalSession {
  assignmentId: string;
  candidateName: string;
  candidateEmail: string;
  position?: string | null;
  department?: string | null;
  companyName?: string | null;
  workLocation?: string | null;
  packName: string;
  packCode: string;
  packVersionNumber: number;
  countryCode: string;
  countryName: string;
  assignmentStatus: string;
  effectiveFromDate?: string | null;
  invitationExpiresAtUtc?: string | null;
  progressPercent: number;
  completedStages: number;
  totalStages: number;
  photoStageId?: string | null;
  hasProfilePhoto: boolean;
  statusBreakdown: GobPortalStatusBreakdown;
  nextStageId?: string | null;
  nextStageName?: string | null;
  nextStageDescription?: string | null;
  recentUpdates: GobPortalRecentUpdate[];
  canFinalSubmit: boolean;
  finalSubmitBlockers: string[];
  stages: GobPortalStageSummary[];
  cibilStageId?: string | null;
  cibilUploadAvailable?: boolean;
  cibilReportUploaded?: boolean;
  /** True after candidate completed package final submit (pack may stay InProgress for HR). */
  hasFinalSubmitted?: boolean;
}

export interface GobPortalStageValidation {
  isValid: boolean;
  errors: string[];
}

export interface GobPortalDocumentSubmission {
  id: string;
  documentCode: string;
  documentName: string;
  side: string;
  fileName: string;
  contentType: string;
  fileSizeBytes: number;
  documentNumber?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  reviewStatus: string;
  correctionRemarks?: string | null;
  uploadedAtUtc: string;
}

export interface GobPortalQuizAttempt {
  id: string;
  attemptNumber: number;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  passingScorePercent: number;
  passed: boolean;
  isHrOverride: boolean;
  attemptedAtUtc: string;
}

export interface GobPortalQuizState {
  enabled: boolean;
  required: boolean;
  title: string;
  description?: string | null;
  passingScorePercent: number;
  maxAttempts: number;
  attemptsUsed: number;
  attemptsRemaining: number;
  passed: boolean;
  isLocked: boolean;
  lockReason?: string | null;
  questions: Array<{ id: string; prompt: string; options: string[] }>;
  attempts: GobPortalQuizAttempt[];
  extraAttemptsGranted?: number;
  hrApprovedOverride?: boolean;
}

export interface GobPortalStageDetail {
  stageId: string;
  stageCode: string;
  stageName: string;
  stageType: string;
  iconKey: string;
  stageOrder: number;
  isMandatory: boolean;
  stageStatus: string;
  isLocked: boolean;
  lockReason?: string | null;
  correctionRemarks?: string | null;
  instructionsBefore?: string | null;
  instructionsDuring?: string | null;
  instructionsAfter?: string | null;
  uploadInstructions?: string | null;
  formSections: GobFormSectionConfig[];
  formFields: GobFormField[];
  documentRequirements: GobDocumentRequirement[];
  sanitizedCapabilities: GobStageCapabilitiesConfig;
  formData: Record<string, unknown>;
  capabilityState: GobStageCapabilityRuntimeState;
  quiz?: GobPortalQuizState | null;
  gates: GobPortalPrerequisiteGate;
  uploadedDocuments: GobPortalDocumentSubmission[];
  lastSavedAtUtc?: string | null;
  lastSubmittedAtUtc?: string | null;
  activities?: GobStageActivityMapping[] | null;
}

export interface SubmitGobQuizAttemptResponse {
  attempt: GobPortalQuizAttempt;
  passed: boolean;
  attemptsRemaining: number;
  isLocked: boolean;
  message: string;
}

// HR Review Workspace & Final Checklist
export interface GobHrDocumentSubmission extends GobPortalDocumentSubmission {
  internalHrNotes?: string | null;
  reviewedByName?: string | null;
  reviewedAtUtc?: string | null;
  uploadedByHr: boolean;
}

export interface GobHrStageWorkspace {
  stageId: string;
  stageCode: string;
  stageName: string;
  stageType: string;
  iconKey: string;
  stageOrder: number;
  isApplicable: boolean;
  isMandatory: boolean;
  candidateVisible: boolean;
  stageOwner: string;
  stageStatus: string;
  reviewStatus: string;
  reviewerName?: string | null;
  correctionRemarks?: string | null;
  internalHrNotes?: string | null;
  isExceptionApproved: boolean;
  exceptionReason?: string | null;
  submittedAtUtc?: string | null;
  reviewedAtUtc?: string | null;
  completedAtUtc?: string | null;
  config: GobStructuredStageConfig;
  formData: Record<string, unknown>;
  capabilityState: GobStageCapabilityRuntimeState;
  documents: GobHrDocumentSubmission[];
  quizAttempts: GobPortalQuizAttempt[];
  gates: GobPortalPrerequisiteGate;
}

export interface GobFinalChecklistItem {
  stageId: string;
  stageCode: string;
  stageName: string;
  stageOwner: string;
  isMandatory: boolean;
  candidateVisible: boolean;
  stageStatus: string;
  passed: boolean;
  isExceptionApproved: boolean;
  statusReason: string;
}

export interface GobFinalChecklist {
  assignmentId: string;
  totalApplicableStages: number;
  mandatoryStagesCount: number;
  mandatoryCompletedCount: number;
  optionalStagesCount: number;
  allMandatoryGatesSatisfied: boolean;
  isFinalApproved: boolean;
  finalApprovedAtUtc?: string | null;
  finalApprovedByName?: string | null;
  finalReviewNotes?: string | null;
  isEligibleForEmployeeConversion: boolean;
  isConvertedToEmployee: boolean;
  convertedEmployeeId?: number | null;
  convertedEmployeeCode?: string | null;
  convertedEmployeePublicId?: string | null;
  convertedAtUtc?: string | null;
  blockers: string[];
  items: GobFinalChecklistItem[];
}

export interface GobPreHireCheckBadge {
  checkKey: 'CIBIL' | 'COMPLIANCE' | 'BGV' | string;
  label: string;
  status: 'Pending' | 'Review' | 'Cleared' | 'Failed' | 'Exception' | 'NotApplicable' | string;
  scoreOrValue?: string | null;
  hasRequiredDocument: boolean;
  hasMdApprovalDocument: boolean;
  timingHint?: string | null;
  eligibilityStatus?: string | null;
  extractionStatus?: string | null;
  exceptionStatus?: string | null;
  requestStatus?: string | null;
  reportDate?: string | null;
  bureauName?: string | null;
  appliedRuleVersion?: number | null;
  clearScoreThreshold?: number | null;
  appliedRuleName?: string | null;
  extractionDateUtc?: string | null;
  extractionRemarks?: string | null;
}

export interface GobPreHireGateSummary {
  countryCode: string;
  allClearForApproval: boolean;
  allClearForConversion: boolean;
  checks: GobPreHireCheckBadge[];
  blockers: string[];
}

export interface GobHrAssignmentWorkspace {
  assignmentId: string;
  candidateId: number;
  candidateCode: string;
  candidateName: string;
  candidateEmail: string;
  position?: string | null;
  department?: string | null;
  packName: string;
  packCode: string;
  packVersionNumber: number;
  countryCode: string;
  countryName: string;
  assignmentStatus: string;
  invitationStatus: string;
  invitationExpiresAtUtc?: string | null;
  effectiveFromDate?: string | null;
  progressPercent: number;
  stages: GobHrStageWorkspace[];
  finalChecklist: GobFinalChecklist;
  auditTrail: GobAuditLog[];
  preHireGate?: GobPreHireGateSummary | null;
}

export interface GobRefOption {
  id: string;
  name: string;
  subtitle?: string | null;
}

export interface GobRefPolicyDetail {
  id: string;
  title: string;
  version: string;
  category: string;
  content: string;
  isMandatory: boolean;
}

export interface GobRefVideoDetail {
  id: string;
  title: string;
  description?: string | null;
  videoUrl: string;
  minWatchPercent: number;
  isMandatory: boolean;
}

export interface GobRefQuizDetail {
  id: string;
  title: string;
  description?: string | null;
  passingScorePercent: number;
  maxAttempts: number;
  questions: Array<{
    id: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation?: string | null;
  }>;
}

export interface GobReferenceCatalog {
  existingPolicies: GobRefOption[];
  existingVideos: GobRefOption[];
  existingQuizzes: GobRefOption[];
  organizations: GobRefOption[];
  departments: GobRefOption[];
  designations: GobRefOption[];
  shifts: GobRefOption[];
  policyDetails?: GobRefPolicyDetail[];
  videoDetails?: GobRefVideoDetail[];
  quizDetails?: GobRefQuizDetail[];
  branches?: GobRefOption[];
  reportingManagers?: GobRefOption[];
}

export interface HrConvertGobCandidateResult {
  assignmentId: string;
  employeeId: string;
  employeeCode: string;
  alreadyConverted: boolean;
  message: string;
  loginCreated?: boolean;
  credentialsEmailSent?: boolean;
}
