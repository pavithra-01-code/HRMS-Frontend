export interface GobCountryOption {
  countryCode: string;
  countryName: string;
  regionLabel: string;
  configuredPackCount: number;
  defaultConfigurationId: string | null;
  defaultStatus: string;
  activeStageCount: number;
  totalStageCount: number;
  publishedVersionNumber: number | null;
}

export interface GobStageLibraryItem {
  id: string;
  code: string;
  name: string;
  description: string;
  category: string;
  stageType: string;
  iconKey: string;
  defaultMandatory: boolean;
  defaultCandidateVisible: boolean;
  defaultOwner: string;
  defaultConditional: boolean;
  allowMultiple: boolean;
  sortOrder: number;
  defaultConfigJson: string | null;
}

export interface GobStage {
  id: string;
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
  configJson: string;
  isCustom: boolean;
  stageLibraryItemId: string | null;
}

export interface GobVersion {
  id: string;
  versionNumber: number;
  status: string;
  changeSummary: string | null;
  publishedAtUtc: string;
  publishedByName: string | null;
  stageCount?: number;
}

export interface GobAuditLog {
  id: string;
  action: string;
  actorName: string | null;
  summary: string;
  createdDate: string;
}

export interface GobConfigurationSummary {
  id: string;
  code: string;
  name: string;
  description: string | null;
  countryCode: string;
  countryName: string;
  companyId: number;
  companyName: string;
  legalEntityName: string | null;
  departmentScope: string | null;
  employeeTypeScope: string | null;
  jobRoleScope: string | null;
  workLocationScope: string | null;
  status: string;
  currentVersionNumber: number;
  publishedVersionNumber: number | null;
  publishedAtUtc: string | null;
  isDefault: boolean;
  activeStageCount: number;
  totalStageCount: number;
  assignedCandidateCount: number | null;
  modifiedOrCreatedUtc: string;
}

export interface GobConfigurationDetail {
  id: string;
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
  status: string;
  currentVersionNumber: number;
  publishedVersionNumber: number | null;
  publishedAtUtc: string | null;
  isDefault: boolean;
  metadataJson: string | null;
  stages: GobStage[];
  versions: GobVersion[];
  recentAudit: GobAuditLog[];
}

export interface CreateGobConfigurationPayload {
  name: string;
  code?: string | null;
  description?: string | null;
  countryCode: string;
  countryName?: string | null;
  legalEntityName?: string | null;
  departmentScope?: string | null;
  employeeTypeScope?: string | null;
  jobRoleScope?: string | null;
  workLocationScope?: string | null;
  seedStarterStages?: boolean;
  cloneFromConfigurationId?: string | null;
}

export interface CloneGobConfigurationPayload {
  name?: string | null;
  code?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
  legalEntityName?: string | null;
  departmentScope?: string | null;
  employeeTypeScope?: string | null;
}

export interface CreateGobStagePayload {
  stageLibraryItemId?: string | null;
  stageCode?: string | null;
  name: string;
  description?: string | null;
  stageType: string;
  category?: string | null;
  iconKey?: string | null;
  isEnabled?: boolean;
  isMandatory?: boolean;
  isConditional?: boolean;
  conditionSummary?: string | null;
  candidateVisible?: boolean;
  stageOwner?: string | null;
  instructions?: string | null;
  configJson?: string | null;
  isCustom?: boolean;
  insertAtOrder?: number | null;
}

export interface UpdateGobStagePayload {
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
  configJson?: string;
}

export interface GobValidationIssue {
  code: string;
  severity: 'Error' | 'Warning' | string;
  message: string;
  stageId?: string | null;
  stageName?: string | null;
}

export interface GobValidationResult {
  isValid: boolean;
  activeStageCount: number;
  disabledStageCount: number;
  errors: GobValidationIssue[];
  warnings: GobValidationIssue[];
}

export interface GobPublishResult {
  configuration: GobConfigurationDetail;
  publishedVersion: GobVersion;
  validation: GobValidationResult;
}

export interface GobFlowPreviewActivity {
  activityCode: string;
  activityType: string;
  displayName: string;
  mandatory: boolean;
  isCore: boolean;
  sortOrder: number;
  dependsOnActivityCodes?: string[] | null;
}

export interface GobFlowPreviewStageDetail {
  stageId: string;
  formSectionCount: number;
  formFieldCount: number;
  documentRequirementCount: number;
  activities: GobFlowPreviewActivity[];
}

export interface GobFlowPreview {
  configurationId: string;
  code: string;
  name: string;
  countryCode: string;
  countryName: string;
  status: string;
  currentVersionNumber: number;
  publishedVersionNumber: number | null;
  activeStageCount: number;
  disabledStageCount: number;
  activeStages: GobStage[];
  disabledStages: GobStage[];
  stageDetails?: GobFlowPreviewStageDetail[] | null;
}

export type GobPackCategoryTab = 'all' | 'india' | 'uae' | 'other';

export interface GobPackListFilters {
  category?: GobPackCategoryTab;
  countryCode?: string;
  companyId?: string;
  legalEntity?: string;
  employeeType?: string;
  status?: string;
  search?: string;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface GobFilterOption {
  value: string;
  label: string;
}

export interface GobPackFacets {
  allCount: number;
  indiaCount: number;
  uaeCount: number;
  otherCount: number;
  countries: GobFilterOption[];
  companies: GobFilterOption[];
  legalEntities: string[];
  employeeTypes: string[];
  statuses: string[];
}

export interface GobStarterTemplateStage {
  stageCode: string;
  name: string;
  description: string;
  stageType: string;
  category: string;
  iconKey: string;
  isMandatory: boolean;
  isConditional: boolean;
  conditionSummary: string | null;
  stageOwner: string;
}

export interface GobStarterTemplate {
  templateCode: string;
  name: string;
  description: string;
  countryCode: string;
  countryName: string;
  categoryLabel: string;
  stageCount: number;
  stages: GobStarterTemplateStage[];
}

export interface UseGobTemplatePayload {
  name: string;
  code?: string | null;
  countryCode?: string | null;
  countryName?: string | null;
  description?: string | null;
  legalEntityName?: string | null;
  departmentScope?: string | null;
  employeeTypeScope?: string | null;
}

export interface ImportGobStagePayload {
  stageCode?: string | null;
  name: string;
  description?: string | null;
  stageType?: string | null;
  category?: string | null;
  iconKey?: string | null;
  isEnabled?: boolean;
  isMandatory?: boolean;
  isConditional?: boolean;
  conditionSummary?: string | null;
  candidateVisible?: boolean;
  stageOwner?: string | null;
  instructions?: string | null;
  configJson?: string | null;
}

export interface ImportGobTemplatePayload {
  sourceTemplateCode?: string | null;
  name: string;
  code?: string | null;
  countryCode: string;
  countryName?: string | null;
  description?: string | null;
  legalEntityName?: string | null;
  departmentScope?: string | null;
  employeeTypeScope?: string | null;
  stages?: ImportGobStagePayload[] | null;
}

export interface GobLegacySyncResult {
  configuration: GobConfigurationDetail;
  stagesAdded: number;
  stagesUpdated: number;
  sectionsAdded: number;
  fieldsAdded: number;
  documentsAdded: number;
  summary: string;
}
