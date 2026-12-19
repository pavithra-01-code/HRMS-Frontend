export interface GobStageBasicSettings {
  allowMultipleUploads: boolean;
  requireHrReview: boolean;
  candidateEditable: boolean;
  hrEditable: boolean;
  ownerRole?: string | null;
  ownerUser?: string | null;
  priority: string;
  dueDays?: number | null;
  allowExceptions: boolean;
  exceptionApprover?: string | null;
  mandatoryMode: 'Mandatory' | 'Optional' | 'Conditional' | string;
}

export interface GobDocumentRequirement {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category: string;
  enabled: boolean;
  mandatory: boolean;
  condition: string;
  candidateUpload: boolean;
  hrUpload: boolean;
  allowMultipleFiles: boolean;
  frontBackUpload: boolean;
  collectDocumentNumber: boolean;
  collectIssueDate: boolean;
  collectExpiryDate: boolean;
  validateExpiry: boolean;
  verificationRequired: boolean;
  reviewer?: string | null;
  approvalRequired: boolean;
  allowedFormats: string[];
  maxSizeMb: number;
  minFiles: number;
  maxFiles: number;
  instructions?: string | null;
  sortOrder: number;
  minExpiryMonths?: number | null;
  conditionalFieldCode?: string | null;
}

export interface GobFormSectionConfig {
  id: string;
  key: string;
  title: string;
  description?: string | null;
  repeatable: boolean;
  minItems: number;
  maxItems: number;
  enabled: boolean;
  conditionSummary?: string | null;
  sortOrder: number;
  uniqueFieldCode?: string | null;
  uniqueValues?: string[] | null;
}

export interface GobFormField {
  id: string;
  code: string;
  label: string;
  fieldType: string;
  section: string;
  required: boolean;
  enabled: boolean;
  candidateEditable: boolean;
  hrEditable: boolean;
  readOnly: boolean;
  placeholder?: string | null;
  helpText?: string | null;
  defaultValue?: string | null;
  options?: string[] | null;
  min?: number | null;
  max?: number | null;
  minLength?: number | null;
  maxLength?: number | null;
  regexPattern?: string | null;
  conditionSummary?: string | null;
  sortOrder: number;
  sensitive?: boolean;
  /** Stage to copy value from at portal runtime (e.g. CANDIDATE_REGISTRATION). */
  autofillFromStageCode?: string | null;
  /** Source field/section code; defaults to `code` when omitted. */
  autofillFromFieldCode?: string | null;
}

export interface GobValidationRule {
  id: string;
  name: string;
  targetType: 'Stage' | 'Field' | 'Document' | string;
  targetCode?: string | null;
  ruleType: string;
  value?: string | null;
  errorMessage: string;
  enabled: boolean;
}

export interface GobConditionRule {
  id: string;
  field: string;
  operator: string;
  value?: string | null;
}

export interface GobConditionGroup {
  combinator: 'AND' | 'OR' | string;
  rules: GobConditionRule[];
  summary?: string | null;
}

export interface GobStageDependency {
  executionMode: string;
  dependsOnStageIds: string[];
  completionRequirement: string;
  eventTrigger?: string | null;
  summary?: string | null;
}

export interface GobApprovalStep {
  id: string;
  order: number;
  role: string;
  specificUser?: string | null;
  escalationDays?: number | null;
}

export interface GobStageApproval {
  approvalRequired: boolean;
  approvalMode: 'Sequential' | 'Parallel' | string;
  allowRejection: boolean;
  allowCorrectionRequest: boolean;
  requireCommentsOnReject: boolean;
  allowExceptionApproval: boolean;
  exceptionApproverRole?: string | null;
  approvers: GobApprovalStep[];
}

export interface GobStageInstructions {
  beforeStage?: string | null;
  duringStage?: string | null;
  afterSubmission?: string | null;
  uploadInstructions?: string | null;
  internalHrNotes?: string | null;
}

export interface GobStageDocumentRules {
  allowMultipleUploads: boolean;
  defaultMaxFileSizeMb: number;
  defaultAllowedFormats: string[];
}

export interface GobStageCompletionCriteria {
  mode: 'AllRequired' | 'AnyRequired' | 'Custom';
  requireAllMandatoryFields: boolean;
  requireAllMandatoryDocuments: boolean;
  requireDocumentApproval: boolean;
  requireHrReview: boolean;
  requireApprovalGate: boolean;
  requireCandidateAcknowledgement?: boolean;
  requireVideoWatched?: boolean;
  requireQuizPass: boolean;
  minQuizScorePercent?: number | null;
  allowOptionalStageSkip: boolean;
  allowExceptionOverride: boolean;
  customSummary?: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// OPTIONAL CAPABILITY REGISTRY TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type GobCapabilityKey =
  | 'policies'
  | 'videos'
  | 'quiz'
  | 'acknowledgement'
  | 'eSign'
  | 'photo'
  | 'verification'
  | 'tasks'
  | 'integration'
  | 'customActivity';

export interface GobPolicyItemConfig {
  id: string;
  title: string;
  version: string;
  category: string;
  content: string;
  mandatory: boolean;
  requireFullRead: boolean;
  minReadSeconds: number;
  sortOrder: number;
  linkedPolicyGuid?: string | null;
}

export interface GobPoliciesCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  requireSequentialReading: boolean;
  acknowledgementWording?: string | null;
  policies: GobPolicyItemConfig[];
}

export interface GobVideoItemConfig {
  id: string;
  title: string;
  description?: string | null;
  videoUrl: string;
  durationSeconds: number;
  minWatchPercent: number;
  mandatory: boolean;
  sortOrder: number;
  linkedVideoGuid?: string | null;
}

export interface GobVideosCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  requirePoliciesFirst: boolean;
  videos: GobVideoItemConfig[];
}

export interface GobQuizQuestionConfig {
  id: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  explanation?: string | null;
}

export interface GobQuizCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  title: string;
  description?: string | null;
  passingScorePercent: number;
  maxAttempts: number;
  timeLimitMinutes?: number | null;
  requirePoliciesFirst: boolean;
  requireVideosFirst: boolean;
  allowHrOverride: boolean;
  linkedQuizGuid?: string | null;
  questions: GobQuizQuestionConfig[];
}

export interface GobAcknowledgementCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  title: string;
  statementText: string;
  requireTypedName: boolean;
  requireCheckbox: boolean;
  checklistItems?: string[] | null;
}

export interface GobESignCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  documentTitle: string;
  documentSummary?: string | null;
  consentText: string;
  requireFullNameMatch: boolean;
  signerRole: string;
}

export interface GobPhotoCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  allowCameraCapture: boolean;
  allowUpload: boolean;
  allowedFormats: string[];
  maxSizeMb: number;
  instructions?: string | null;
}

export interface GobVerificationCheckConfig {
  id: string;
  code: string;
  name: string;
  category: string;
  mandatory: boolean;
  description?: string | null;
  autoClearMinScore?: number | null;
  allowZeroScoreClear?: boolean;
  requireMdApprovalOnException?: boolean;
  blockEmployeeConversion?: boolean;
}

export type GobCibilRuleConditionType = 'ScoreGte' | 'ScoreEq' | 'ScoreBetween' | 'ScoreLt';
export type GobCibilRuleDecision = 'Clear' | 'ReviewRequired';

export interface GobCibilEligibilityRule {
  id: string;
  name: string;
  enabled: boolean;
  conditionType: GobCibilRuleConditionType | string;
  minScore?: number | null;
  maxScore?: number | null;
  decision: GobCibilRuleDecision | string;
  mdExceptionRequired: boolean;
  sortOrder: number;
}

export interface GobCibilRuleEngineConfig {
  enabled: boolean;
  ruleName: string;
  status: 'Draft' | 'Active' | string;
  ruleVersion: number;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  clearScoreThreshold: number;
  zeroScoreHandling: GobCibilRuleDecision | string;
  belowThresholdDecision: GobCibilRuleDecision | string;
  mdExceptionRequired: boolean;
  recruiterNotificationEnabled: boolean;
  manualVerificationOnExtractionFailure: boolean;
  rules: GobCibilEligibilityRule[];
}

export interface GobVerificationCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  providerType: 'Manual' | 'API' | string;
  providerName: string;
  requireCandidateConsent: boolean;
  consentText?: string | null;
  allowExceptionOverride: boolean;
  checks: GobVerificationCheckConfig[];
  screeningKinds?: string[] | null;
  requireMdApprovalForException?: boolean;
  enforceCountryConvertGate?: boolean;
  cibilRuleEngine?: GobCibilRuleEngineConfig | null;
}

export interface GobTaskItemConfig {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  ownerRole: string;
  candidateVisible: boolean;
  mandatory: boolean;
  slaDays?: number | null;
  requireEvidence: boolean;
  sortOrder: number;
}

export interface GobTasksCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  tasks: GobTaskItemConfig[];
}

export interface GobIntegrationCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  integrationType: string;
  targetReference?: string | null;
  triggerMode: string;
  notes?: string | null;
}

export interface GobCustomActivityCapability {
  enabled: boolean;
  required: boolean;
  order: number;
  title: string;
  description?: string | null;
  instructions?: string | null;
  requireConfirmation: boolean;
  requireAttachment: boolean;
}

export interface GobStageCapabilitiesConfig {
  policies?: GobPoliciesCapability | null;
  videos?: GobVideosCapability | null;
  quiz?: GobQuizCapability | null;
  acknowledgement?: GobAcknowledgementCapability | null;
  eSign?: GobESignCapability | null;
  photo?: GobPhotoCapability | null;
  verification?: GobVerificationCapability | null;
  tasks?: GobTasksCapability | null;
  integration?: GobIntegrationCapability | null;
  customActivity?: GobCustomActivityCapability | null;
}

export type GobActivityType =
  | 'FORM'
  | 'DOCUMENT'
  | 'POLICY'
  | 'VIDEO'
  | 'QUIZ'
  | 'PHOTO'
  | 'ESIGN'
  | 'ACKNOWLEDGEMENT'
  | 'VERIFICATION_CONSENT'
  | 'TASK'
  | 'INTEGRATION'
  | 'CUSTOM_ACTIVITY'
  | 'FINAL_REVIEW';

export type GobActivityCategory =
  | 'Forms & Data'
  | 'Documents'
  | 'Learning & Policies'
  | 'Verification & Consent'
  | 'Candidate Actions'
  | 'Custom Activities';

export interface GobStageActivityMapping {
  activityId: string;
  activityType: GobActivityType;
  activityCode: string;
  displayName: string;
  enabled: boolean;
  mandatory: boolean;
  isCore: boolean;
  sortOrder: number;
  visibility: 'Candidate' | 'InternalHR' | 'Both' | string;
  dependsOnActivityCodes?: string[] | null;
  completionSummary?: string | null;
}

export interface GobStructuredStageConfig {
  schemaVersion: number;
  basic: GobStageBasicSettings;
  documents: GobDocumentRequirement[];
  formFields: GobFormField[];
  formSections: string[];
  formSectionConfigs?: GobFormSectionConfig[] | null;
  validationRules: GobValidationRule[];
  conditions: GobConditionGroup;
  dependencies: GobStageDependency;
  approvals: GobStageApproval;
  instructions: GobStageInstructions;
  documentRules?: GobStageDocumentRules | null;
  completionCriteria?: GobStageCompletionCriteria | null;
  capabilities?: GobStageCapabilitiesConfig | null;
  activities?: GobStageActivityMapping[] | null;
}

export interface GobStageConfigurationResponse {
  configurationId: string;
  stageId: string;
  stageCode: string;
  name: string;
  description: string;
  stageType: string;
  category: string;
  iconKey: string;
  sortOrder: number;
  isEnabled: boolean;
  isMandatory: boolean;
  isConditional: boolean;
  conditionSummary: string | null;
  candidateVisible: boolean;
  stageOwner: string;
  instructions: string | null;
  config: GobStructuredStageConfig;
}

export interface SaveGobStageConfigurationPayload {
  name?: string;
  description?: string;
  stageType?: string;
  category?: string;
  iconKey?: string;
  isEnabled?: boolean;
  isMandatory?: boolean;
  isConditional?: boolean;
  conditionSummary?: string | null;
  candidateVisible?: boolean;
  stageOwner?: string;
  instructions?: string | null;
  config: GobStructuredStageConfig;
}

export interface UpdateGobConfigurationPayload {
  name: string;
  description?: string | null;
  legalEntityName?: string | null;
  departmentScope?: string | null;
  employeeTypeScope?: string | null;
  jobRoleScope?: string | null;
  workLocationScope?: string | null;
  metadataJson?: string | null;
}

export const DOCUMENT_FORMAT_OPTIONS = ['PDF', 'JPG', 'JPEG', 'PNG', 'DOC', 'DOCX'] as const;

export const DOCUMENT_CONDITION_PRESETS = [
  'Always',
  'If Applicable',
  'Optional (If Available)',
  'If Visa Type != None',
  'If Visa Type = Tourist/Visit OR Candidate Location = Outside UAE',
  'If Relocation Required',
  'If Experienced Hire',
] as const;

export const FORM_FIELD_TYPES = [
  'Text',
  'Textarea',
  'Number',
  'Email',
  'Phone',
  'Date',
  'DateTime',
  'Dropdown',
  'Multi-select',
  'Radio',
  'Checkbox',
  'Boolean',
  'File Upload',
  'Address',
  'Country',
  'Currency',
  'URL',
] as const;

export const CONDITION_FIELDS = [
  'Country',
  'Company',
  'Legal Entity',
  'Department',
  'Employee Type',
  'Job Role',
  'Work Location',
  'Employment Type',
  'Visa Type',
  'Candidate Location',
  'Offer CTC Band',
  'Previous Stage Result',
  'Document Status',
] as const;

export const CONDITION_OPERATORS = [
  { value: 'Equals', label: 'Equals (=)' },
  { value: 'NotEquals', label: 'Not Equals (!=)' },
  { value: 'IsEmpty', label: 'Is Empty' },
  { value: 'IsNotEmpty', label: 'Is Not Empty' },
  { value: 'GreaterThan', label: 'Greater Than (>)' },
  { value: 'LessThan', label: 'Less Than (<)' },
  { value: 'Contains', label: 'Contains' },
  { value: 'In', label: 'In List' },
  { value: 'NotIn', label: 'Not In List' },
] as const;

export const VALIDATION_RULE_TYPES = [
  'Required',
  'Min',
  'Max',
  'MinLength',
  'MaxLength',
  'Date',
  'Expiry',
  'Regex',
  'Format',
  'Duplicate',
  'Conditional',
] as const;

export const DEPENDENCY_MODES = [
  { value: 'StartImmediately', label: 'Start Immediately' },
  { value: 'Sequential', label: 'Sequential (Previous Stage)' },
  { value: 'AfterStage', label: 'After Specific Stage' },
  { value: 'AfterMultipleStages', label: 'After Multiple Stages' },
  { value: 'AfterApproval', label: 'After Approval Gate' },
  { value: 'AfterSubmission', label: 'After Candidate Submission' },
  { value: 'Parallel', label: 'Parallel Execution' },
  { value: 'Conditional', label: 'Conditional Trigger' },
] as const;

export const APPROVAL_ROLES = [
  'HR Admin',
  'HR Manager',
  'Hiring Manager',
  'Compliance Team',
  'BGV Team',
  'Finance / Payroll',
  'IT Admin',
  'Managing Director',
  'Super Admin',
] as const;

export const STAGE_TYPE_OPTIONS = [
  'Document Collection',
  'Document Upload',
  'Form',
  'Approval',
  'Verification / Check',
  'Compliance',
  'Background Verification',
  'Education',
  'Employment',
  'Induction',
  'Photo Capture',
  'eSign',
  'Payroll Setup',
  'IT / Infrastructure',
  'Administration',
  'Task',
  'Integration',
  'Final Checklist',
  'Custom Step',
] as const;

export function createEmptyStructuredConfig(): GobStructuredStageConfig {
  return {
    schemaVersion: 1,
    basic: {
      allowMultipleUploads: false,
      requireHrReview: true,
      candidateEditable: true,
      hrEditable: true,
      priority: 'Normal',
      allowExceptions: false,
      mandatoryMode: 'Mandatory',
    },
    documents: [],
    formFields: [],
    formSections: ['General'],
    validationRules: [],
    conditions: { combinator: 'AND', rules: [], summary: null },
    dependencies: {
      executionMode: 'Sequential',
      dependsOnStageIds: [],
      completionRequirement: 'Completed',
    },
    approvals: {
      approvalRequired: false,
      approvalMode: 'Sequential',
      allowRejection: true,
      allowCorrectionRequest: true,
      requireCommentsOnReject: true,
      allowExceptionApproval: false,
      approvers: [],
    },
    instructions: {},
    documentRules: {
      allowMultipleUploads: false,
      defaultMaxFileSizeMb: 5,
      defaultAllowedFormats: ['JPG', 'PNG', 'PDF'],
    },
    completionCriteria: {
      mode: 'AllRequired',
      requireAllMandatoryFields: true,
      requireAllMandatoryDocuments: true,
      requireDocumentApproval: true,
      requireHrReview: true,
      requireApprovalGate: false,
      requireQuizPass: false,
      minQuizScorePercent: null,
      allowOptionalStageSkip: true,
      allowExceptionOverride: false,
      customSummary: null,
    },
    capabilities: {},
  };
}

export const GOB_CAPABILITY_REGISTRY: Array<{
  key: GobCapabilityKey;
  label: string;
  description: string;
  category: string;
}> = [
  { key: 'policies', label: 'Policies', description: 'Attach corporate policies with reading time & candidate acknowledgement.', category: 'Induction & Governance' },
  { key: 'videos', label: 'Videos', description: 'Orientation & compliance videos with watch-percentage gates.', category: 'Induction & Governance' },
  { key: 'quiz', label: 'Quiz / Assessment', description: 'Graded assessments with pass score, retry limits & HR override.', category: 'Induction & Governance' },
  { key: 'acknowledgement', label: 'Acknowledgement', description: 'Formal candidate declaration with typed name & checklist.', category: 'Candidate Action' },
  { key: 'eSign', label: 'eSign', description: 'Digital signature consent with timestamp, IP & audit capture.', category: 'Candidate Action' },
  { key: 'photo', label: 'Photo Capture / Upload', description: 'Passport-size photograph upload or webcam capture.', category: 'Candidate Action' },
  { key: 'verification', label: 'Verification', description: 'CIBIL, AECB, BGV, sanctions, or compliance check workflows.', category: 'Verification' },
  { key: 'tasks', label: 'Task Management', description: 'Candidate-visible or internal HR/IT/Admin/Payroll checklists.', category: 'Operations' },
  { key: 'integration', label: 'Integration', description: 'Employee ID provisioning, Payroll handoff, or external webhook.', category: 'Automation' },
  { key: 'customActivity', label: 'Custom Activity', description: 'Flexible stage activity with custom instructions & confirmation.', category: 'Custom' },
];
