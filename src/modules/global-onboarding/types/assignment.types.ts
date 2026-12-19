import type { GobAuditLog, GobFilterOption } from './globalOnboarding.types';

export type AssignmentTabKey =
  | 'all'
  | 'offerAccepted'
  | 'unassigned'
  | 'assigned'
  | 'inProgress'
  | 'completed'
  | 'onHold';

export interface GobAssignmentCandidateFilter {
  tab?: AssignmentTabKey;
  companyId?: number;
  countryCode?: string;
  legalEntity?: string;
  department?: string;
  jobRole?: string;
  employeeType?: string;
  location?: string;
  packName?: string;
  status?: string;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export interface GobAssignmentCounts {
  all: number;
  offerAccepted: number;
  unassigned: number;
  assigned: number;
  inProgress: number;
  completed: number;
  onHold: number;
  cancelled: number;
}

export interface GobAssignmentFacets {
  companies: GobFilterOption[];
  countries: GobFilterOption[];
  legalEntities: string[];
  departments: string[];
  jobRoles: string[];
  employeeTypes: string[];
  locations: string[];
  packs: string[];
  statuses: string[];
}

export interface GobAssignmentCandidateRow {
  candidateId: number;
  candidatePublicId: string;
  candidateCode: string;
  fullName: string;
  initials: string;
  email: string;
  phone: string | null;
  position: string;
  requisitionCode: string | null;
  companyId: number;
  companyName: string;
  legalEntity: string | null;
  countryCode: string;
  countryName: string;
  department: string | null;
  jobRole: string | null;
  employeeType: string | null;
  workLocation: string | null;
  candidateStatus: string;
  offerStatus: string;
  offerNumber: string | null;
  joinDate: string | null;
  isEligible: boolean;
  eligibilityReason: string | null;
  assignmentId: string | null;
  assignedPackId: string | null;
  assignedPackName: string | null;
  assignedPackCode: string | null;
  assignedPackVersion: number | null;
  assignmentStatus: string;
  invitationStatus: string | null;
  invitationSentAtUtc: string | null;
  completedStages: number;
  applicableStages: number;
  progressPercent: number;
  assignedAtUtc: string | null;
}

export interface GobPagedCandidates {
  items: GobAssignmentCandidateRow[];
  totalCount: number;
  page: number;
  pageSize: number;
  counts: GobAssignmentCounts;
}

export interface GobEligiblePack {
  configurationId: string;
  publishedVersionId: string;
  code: string;
  name: string;
  description: string | null;
  countryCode: string;
  countryName: string;
  legalEntityName: string | null;
  departmentScope: string | null;
  employeeTypeScope: string | null;
  jobRoleScope: string | null;
  workLocationScope: string | null;
  versionNumber: number;
  totalStages: number;
  enabledStages: number;
  mandatoryStages: number;
  conditionalStages: number;
  publishedAtUtc: string | null;
  isRecommended: boolean;
  matchScore: number;
  matchReasons: string[];
}

export interface GobAssignmentPreviewStage {
  stageCode: string;
  name: string;
  stageType: string;
  iconKey: string;
  stageOrder: number;
  isMandatory: boolean;
  isConditional: boolean;
  conditionSummary: string | null;
  stageOwner: string;
  documentCount: number;
  formFieldCount: number;
  /** When false, stage is HR/Ops-only and must not appear in Candidate Portal. */
  candidateVisible?: boolean;
}

export interface GobAssignmentPreview {
  isEligible: boolean;
  errors: string[];
  warnings: string[];
  candidateId: number;
  candidateName: string;
  candidateEmail: string;
  countryCode: string;
  countryName: string;
  configurationId: string;
  publishedVersionId: string;
  packName: string;
  packCode: string;
  versionNumber: number;
  publishedAtUtc: string | null;
  enabledStageCount: number;
  mandatoryStageCount: number;
  conditionalStageCount: number;
  stages: GobAssignmentPreviewStage[];
}

export interface BulkValidateCandidateResult {
  candidateId: number;
  candidateName: string;
  candidateEmail: string;
  countryCode: string;
  isEligible: boolean;
  reasons: string[];
  warnings: string[];
}

export interface BulkValidateResponse {
  configurationId: string;
  packName: string;
  versionNumber: number;
  eligibleCount: number;
  ineligibleCount: number;
  results: BulkValidateCandidateResult[];
}

export interface BulkAssignResultItem {
  candidateId: number;
  candidateName: string;
  succeeded: boolean;
  assignmentId: string | null;
  error: string | null;
}

export interface BulkAssignResponse {
  succeededCount: number;
  failedCount: number;
  results: BulkAssignResultItem[];
}

export interface GobAssignmentStageDetail {
  id: string;
  stageCode: string;
  stageName: string;
  stageType: string;
  iconKey: string;
  stageOrder: number;
  isApplicable: boolean;
  isMandatory: boolean;
  isConditional: boolean;
  conditionSummary: string | null;
  stageOwner: string;
  stageStatus: string;
  startedAtUtc: string | null;
  submittedAtUtc: string | null;
  reviewedAtUtc: string | null;
  completedAtUtc: string | null;
}

export interface GobAssignmentDetail {
  id: string;
  candidateId: number;
  candidateName: string;
  candidateEmail: string;
  position: string;
  companyName: string;
  countryCode: string;
  countryName: string;
  legalEntityName: string | null;
  departmentName: string | null;
  employeeType: string | null;
  configurationId: string;
  publishedVersionId: string;
  packName: string;
  packCode: string;
  packVersionNumber: number;
  assignmentStatus: string;
  invitationStatus: string;
  invitationSentAtUtc: string | null;
  invitationExpiresAtUtc: string | null;
  invitationAttempts: number;
  lastInvitationError: string | null;
  assignedAtUtc: string;
  effectiveFromDate: string | null;
  assignedByName: string | null;
  startedAtUtc: string | null;
  heldAtUtc: string | null;
  holdReason: string | null;
  completedAtUtc: string | null;
  cancelledAtUtc: string | null;
  cancellationReason: string | null;
  completedStages: number;
  applicableStages: number;
  progressPercent: number;
  stages: GobAssignmentStageDetail[];
  auditTrail: GobAuditLog[];
}

export interface GobInvitationResult {
  assignmentId: string;
  invitationStatus: string;
  sentAtUtc: string | null;
  attempts: number;
  emailDeliveredToProvider: boolean;
  message: string;
  portalPath?: string | null;
}

export interface GobTrackerRow {
  assignmentId: string;
  candidateId: number;
  candidateCode: string;
  candidateName: string;
  candidateEmail: string;
  position: string;
  requisitionCode: string | null;
  offerNumber: string | null;
  countryCode: string;
  countryName: string;
  packName: string;
  packCode: string;
  packVersionNumber: number;
  assignmentStatus: string;
  invitationStatus: string;
  invitationSentAtUtc: string | null;
  invitationExpiresAtUtc: string | null;
  assignedAtUtc: string;
  effectiveFromDate: string | null;
  lastActivityAtUtc: string | null;
  completedAtUtc: string | null;
  currentStageName: string | null;
  completedStages: number;
  applicableStages: number;
  progressPercent: number;
  isOverdue: boolean;
  convertedEmployeePublicId?: string | null;
  convertedEmployeeCode?: string | null;
}

export interface GobTrackerSummary {
  totalTracked: number;
  assigned: number;
  inProgress: number;
  onHold: number;
  completed: number;
  overdue: number;
}

export interface GobTrackerResponse {
  summary: GobTrackerSummary;
  items: GobTrackerRow[];
}
