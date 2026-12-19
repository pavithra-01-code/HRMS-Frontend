import { apiDownload, apiGet, apiPost, apiPostForm, apiPut, http } from '@/services/hrms/client';

export type GlobalPayrollDashboard = {
  organizations: number;
  legalEntities: number;
  countries: number;
  activeConfigurations: number;
};

export type GlobalPayrollOrganizationSummary = {
  totalOrganizations: number;
  activeOrganizations: number;
  totalLegalEntities: number;
  countriesCovered: number;
};

export type GlobalPayrollOrganization = {
  id: string;
  code: string;
  name: string;
  status: string;
  legalEntityCount: number;
  createdDate: string;
  modifiedDate?: string | null;
  description?: string | null;
  organizationType?: string | null;
  tenantName?: string | null;
  defaultCurrencyCode?: string | null;
  defaultTimeZoneId?: string | null;
  countryCodes?: string[] | null;
  parentOrganizationId?: string | null;
  parentOrganizationName?: string | null;
};

export type GlobalPayrollOrganizationCountry = {
  countryCode: string;
  countryName: string;
  legalEntityCount: number;
  currencies: string[];
};

export type GlobalPayrollOrganizationActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollOrganizationDetail = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  organizationType?: string | null;
  parentOrganizationId?: string | null;
  parentOrganizationName?: string | null;
  primaryContact?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  address?: string | null;
  defaultCurrencyCode?: string | null;
  defaultTimeZoneId?: string | null;
  status: string;
  tenantName: string;
  legalEntityCount: number;
  countriesCovered: number;
  configuredSectionCount: number;
  pendingSectionCount: number;
  percentComplete: number;
  readinessMessage: string;
  createdDate: string;
  lastUpdated?: string | null;
  legalEntities: GlobalPayrollLegalEntityListItem[];
  countries: GlobalPayrollOrganizationCountry[];
  activities: GlobalPayrollOrganizationActivity[];
};

export type SaveGlobalPayrollOrganization = {
  id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  organizationType?: string | null;
  parentOrganizationId?: string | null;
  primaryContact?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  address?: string | null;
  defaultCurrencyCode?: string | null;
  defaultTimeZoneId?: string | null;
  status?: string;
};

export type GlobalPayrollLegalEntityListItem = {
  id: string;
  code: string;
  name: string;
  organizationId: string;
  organizationName: string;
  countryCode: string;
  countryName: string;
  currencyCode: string;
  configurationStatus: string;
  status: string;
  createdDate: string;
  lastUpdated?: string | null;
};

export type GlobalPayrollConfigurationSection = {
  sectionKey: string;
  title: string;
  description: string;
  status: string;
  summary?: string | null;
  isMandatory: boolean;
};

export type GlobalPayrollConfigurationReadiness = {
  legalEntityId: string;
  completedCount: number;
  pendingCount: number;
  mandatoryTotal: number;
  percentComplete: number;
  isReady: boolean;
  message: string;
  sections: GlobalPayrollConfigurationSection[];
};

export type GlobalPayrollLegalEntityDetail = {
  id: string;
  code: string;
  name: string;
  organizationId: string;
  organizationName: string;
  countryCode: string;
  countryName: string;
  stateProvince?: string | null;
  registrationNumber?: string | null;
  currencyCode: string;
  timeZoneId?: string | null;
  financialYear?: string | null;
  payrollFrequency?: string | null;
  address?: string | null;
  configurationStatus: string;
  status: string;
  createdDate: string;
  lastUpdated?: string | null;
  readiness: GlobalPayrollConfigurationReadiness;
};

export type SaveGlobalPayrollLegalEntity = {
  id?: string | null;
  organizationId: string;
  code: string;
  name: string;
  countryCode: string;
  stateProvince?: string | null;
  registrationNumber?: string | null;
  currencyCode: string;
  timeZoneId?: string | null;
  financialYear?: string | null;
  payrollFrequency?: string | null;
  address?: string | null;
  status?: string;
};

export type GlobalPayrollCountryOption = {
  code: string;
  name: string;
  defaultCurrency: string;
  defaultTimeZone: string;
};

export type GlobalPayrollCountryPack = {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  countryName: string;
  region?: string | null;
  currencyCode: string;
  defaultPayrollFrequency?: string | null;
  currentVersionLabel: string;
  /** @deprecated Prefer currentVersionLabel — kept for Overview tab mapping. */
  versionLabel?: string;
  assignedLegalEntityCount: number;
  status: string;
  lastUpdated?: string | null;
};

export type GlobalPayrollCountryPackSummary = {
  totalCountries: number;
  activeCountryPacks: number;
  draftCountryPacks: number;
  publishedVersions: number;
};

export type GlobalPayrollCountryPackConfigSection = {
  sectionKey: string;
  title: string;
  description: string;
  status: string;
  summary?: string | null;
  isMandatory: boolean;
};

export type GlobalPayrollCountryPackVersion = {
  id: string;
  versionLabel: string;
  status: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  isImmutable: boolean;
  createdDate: string;
  createdBy?: number | null;
  approvedDate?: string | null;
  approvedBy?: number | null;
  publishedDate?: string | null;
  publishedBy?: number | null;
  notes?: string | null;
  employeeFieldSchemaJson?: string | null;
  employeeFieldCount?: number;
};

export type GlobalPayrollCountryPackActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollCountryPackDetail = {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  countryName: string;
  region?: string | null;
  currencyCode: string;
  currencyPrecision?: number | null;
  defaultPayrollFrequency?: string | null;
  defaultTimeZoneId?: string | null;
  defaultFinancialYear?: string | null;
  defaultWeekStart?: string | null;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  createdDate: string;
  lastUpdated?: string | null;
  configuredSectionCount: number;
  pendingSectionCount: number;
  mandatorySectionCount: number;
  percentComplete: number;
  readinessMessage: string;
  configurationSections: GlobalPayrollCountryPackConfigSection[];
  legalEntities: GlobalPayrollLegalEntityListItem[];
  versions: GlobalPayrollCountryPackVersion[];
  activities: GlobalPayrollCountryPackActivity[];
};

export type SaveGlobalPayrollCountryPack = {
  id?: string | null;
  countryCode: string;
  code?: string | null;
  name?: string | null;
  region?: string | null;
  currencyCode: string;
  currencyPrecision?: number | null;
  defaultTimeZoneId?: string | null;
  defaultFinancialYear?: string | null;
  defaultPayrollFrequency?: string | null;
  defaultWeekStart?: string | null;
  status?: string;
};

export type CreateCountryPackVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  sourceVersionId?: string | null;
};

export type AssignCountryPack = {
  legalEntityId: string;
  versionId?: string | null;
  notes?: string | null;
  confirmReplaceExisting?: boolean;
};

export type CountryPackLifecycleAction = {
  versionId?: string | null;
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type LegalEntityListParams = {
  search?: string;
  countryCode?: string;
  configurationStatus?: string;
};

export type OrganizationListParams = {
  search?: string;
  status?: string;
  countryCode?: string;
};

export type CountryPackListParams = {
  search?: string;
  region?: string;
  status?: string;
};

export type GlobalPayrollTemplateSummary = {
  totalTemplates: number;
  activeTemplates: number;
  draftTemplates: number;
  publishedVersions: number;
};

export type GlobalPayrollTemplateListItem = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  organizationId: string;
  organizationName: string;
  legalEntityId?: string | null;
  legalEntityName?: string | null;
  countryCode: string;
  countryName: string;
  countryPackVersionLabel: string;
  payrollFrequency?: string | null;
  currencyCode: string;
  assignedEmployeeCount: number;
  status: string;
  lastUpdated?: string | null;
};

export type GlobalPayrollTemplateConfigSection = {
  sectionKey: string;
  title: string;
  description: string;
  status: string;
  summary?: string | null;
  isMandatory: boolean;
};

export type GlobalPayrollTemplateComponent = {
  id: string;
  componentCode: string;
  componentName: string;
  category: string;
  calculationType?: string | null;
  calculationBase?: string | null;
  formulaReference?: string | null;
  taxability?: string | null;
  pensionability?: string | null;
  isProrated: boolean;
  sortOrder: number;
  effectiveFrom?: string | null;
  status: string;
};

export type GlobalPayrollTemplateFormula = {
  id: string;
  formulaName: string;
  formulaVersion: string;
  formulaType: string;
  mappedComponentCode?: string | null;
  summary?: string | null;
  status: string;
};

export type GlobalPayrollTemplateStructure = {
  id: string;
  structureCode: string;
  structureName: string;
  employeeCategory?: string | null;
  salaryBasis?: string | null;
  componentSummary?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status: string;
};

export type GlobalPayrollTemplatePolicy = {
  id: string;
  policyKey: string;
  policyName: string;
  policyValue?: string | null;
  status: string;
};

export type GlobalPayrollTemplateEligibility = {
  id: string;
  ruleKey: string;
  ruleType: string;
  ruleValue?: string | null;
  summary?: string | null;
  effectiveFrom?: string | null;
  status: string;
};

export type GlobalPayrollTemplateVersion = {
  id: string;
  versionLabel: string;
  status: string;
  countryPackVersionId: string;
  countryPackVersionLabel: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  isImmutable: boolean;
  createdDate: string;
  createdBy?: number | null;
  validatedDate?: string | null;
  validatedBy?: number | null;
  approvedDate?: string | null;
  approvedBy?: number | null;
  publishedDate?: string | null;
  publishedBy?: number | null;
  notes?: string | null;
};

export type GlobalPayrollTemplateActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollTemplateValidation = {
  status: string;
  errors: string[];
  warnings: string[];
  pendingSections: string[];
  readinessPercentage: number;
};

export type GlobalPayrollTemplateDetail = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  organizationId: string;
  organizationName: string;
  legalEntityId?: string | null;
  legalEntityName?: string | null;
  countryCode: string;
  countryName: string;
  countryPackId: string;
  countryPackName: string;
  countryPackVersionId?: string | null;
  countryPackVersionLabel: string;
  currencyCode: string;
  defaultPayrollFrequency?: string | null;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  assignedEmployeeCount: number;
  createdDate: string;
  lastUpdated?: string | null;
  configuredSectionCount: number;
  pendingSectionCount: number;
  mandatorySectionCount: number;
  percentComplete: number;
  readinessMessage: string;
  componentCount: number;
  formulaCount: number;
  structureCount: number;
  policyCount: number;
  configurationSections: GlobalPayrollTemplateConfigSection[];
  components: GlobalPayrollTemplateComponent[];
  formulas: GlobalPayrollTemplateFormula[];
  salaryStructures: GlobalPayrollTemplateStructure[];
  policies: GlobalPayrollTemplatePolicy[];
  eligibilityRules: GlobalPayrollTemplateEligibility[];
  legalEntities: GlobalPayrollLegalEntityListItem[];
  versions: GlobalPayrollTemplateVersion[];
  activities: GlobalPayrollTemplateActivity[];
};

export type SaveGlobalPayrollConfigurationTemplate = {
  id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  organizationId: string;
  legalEntityId?: string | null;
  countryCode: string;
  countryPackId: string;
  countryPackVersionId?: string | null;
  currencyCode: string;
  defaultPayrollFrequency?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
};

export type SaveTemplateConfiguration = {
  versionId?: string | null;
  components?: SaveTemplateComponent[];
  formulas?: SaveTemplateFormula[];
  salaryStructures?: SaveTemplateStructure[];
  policies?: SaveTemplatePolicy[];
  eligibilityRules?: SaveTemplateEligibility[];
};

export type SaveTemplateComponent = {
  componentCode: string;
  componentName: string;
  category?: string;
  calculationType?: string | null;
  calculationBase?: string | null;
  formulaReference?: string | null;
  taxability?: string | null;
  pensionability?: string | null;
  isProrated?: boolean;
  sortOrder?: number;
  effectiveFrom?: string | null;
  status?: string;
};

export type SaveTemplateFormula = {
  formulaName: string;
  formulaVersion?: string;
  formulaType?: string;
  mappedComponentCode?: string | null;
  summary?: string | null;
  status?: string;
};

export type SaveTemplateStructure = {
  structureCode: string;
  structureName: string;
  employeeCategory?: string | null;
  salaryBasis?: string | null;
  componentSummary?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
};

export type SaveTemplatePolicy = {
  policyKey: string;
  policyName: string;
  policyValue?: string | null;
  status?: string;
};

export type SaveTemplateEligibility = {
  ruleKey: string;
  ruleType: string;
  ruleValue?: string | null;
  summary?: string | null;
  effectiveFrom?: string | null;
  status?: string;
};

export type CreateTemplateVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  sourceVersionId?: string | null;
};

export type AssignTemplate = {
  legalEntityId: string;
  versionId?: string | null;
  notes?: string | null;
  confirmReplaceExisting?: boolean;
};

export type TemplateLifecycleAction = {
  versionId?: string | null;
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type TemplateListParams = {
  search?: string;
  organizationId?: string;
  legalEntityId?: string;
  countryCode?: string;
  status?: string;
};

export type GlobalPayrollConfigurationProfileSummary = {
  totalProfiles: number;
  draftProfiles: number;
  validatedProfiles: number;
  publishedProfiles: number;
  averageReadinessPercentage: number;
};

export type GlobalPayrollConfigurationProfileListItem = {
  id: string;
  organizationId: string;
  organizationName: string;
  legalEntityId: string;
  legalEntityName: string;
  countryPackId: string;
  countryPackName: string;
  countryCode: string;
  countryPackVersionLabel: string;
  configurationTemplateId: string;
  configurationTemplateName: string;
  configurationTemplateVersionId: string;
  versionLabel: string;
  currencyCode: string;
  status: string;
  readinessPercentage: number;
  lastUpdated?: string | null;
};

export type GlobalPayrollConfigurationProfileModule = {
  moduleKey: string;
  title: string;
  group: string;
  status: string;
  isMandatory: boolean;
  summary?: string | null;
};

export type GlobalPayrollConfigurationProfileActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollConfigurationProfileValidation = {
  status: string;
  errors: string[];
  warnings: string[];
  pendingModules: string[];
  readinessPercentage: number;
  readinessMessage?: string | null;
};

export type GlobalPayrollConfigurationProfileDetail = {
  id: string;
  organizationId: string;
  organizationName: string;
  legalEntityId: string;
  legalEntityName: string;
  legalEntityCode: string;
  countryPackId: string;
  countryPackName: string;
  countryCode: string;
  countryName: string;
  countryPackVersionId: string;
  countryPackVersionLabel: string;
  configurationTemplateId: string;
  configurationTemplateName: string;
  configurationTemplateVersionId: string;
  templateVersionLabel: string;
  calculationSettingsId?: string | null;
  calculationSettingsVersionId?: string | null;
  calculationSettingsVersionLabel?: string | null;
  payslipTemplateId?: string | null;
  payslipTemplateVersionId?: string | null;
  payslipTemplateVersionLabel?: string | null;
  currencyCode: string;
  status: string;
  versionLabel: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  readinessPercentage: number;
  readinessMessage?: string | null;
  configuredModuleCount: number;
  pendingModuleCount: number;
  mandatoryModuleCount: number;
  createdDate: string;
  lastUpdated?: string | null;
  modules: GlobalPayrollConfigurationProfileModule[];
  activities: GlobalPayrollConfigurationProfileActivity[];
};

export type SaveGlobalPayrollConfigurationProfile = {
  id?: string | null;
  organizationId: string;
  legalEntityId: string;
  countryPackId: string;
  countryPackVersionId?: string | null;
  configurationTemplateId: string;
  configurationTemplateVersionId?: string | null;
  currencyCode?: string | null;
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
};

export type ResolveGlobalPayrollConfigurationProfile = {
  organizationId?: string | null;
  legalEntityId?: string | null;
  countryPackId?: string | null;
  configurationTemplateId?: string | null;
  configurationTemplateVersionId?: string | null;
};

export type ConfigurationProfileLifecycleAction = {
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type ConfigurationProfileListParams = {
  organizationId?: string;
  legalEntityId?: string;
  countryPackId?: string;
  configurationTemplateId?: string;
  status?: string;
};

export type FormulaAstNode =
  | { kind: 'literal'; number?: number; boolean?: boolean }
  | { kind: 'variable'; name: string }
  | { kind: 'binary'; operator: string; left: FormulaAstNode; right: FormulaAstNode }
  | { kind: 'unary'; operator: string; operand: FormulaAstNode }
  | { kind: 'conditional'; condition: FormulaAstNode; then: FormulaAstNode; else: FormulaAstNode }
  | { kind: 'function'; name: string; arguments: FormulaAstNode[] };

export type GlobalPayrollFormulaListItem = {
  id: string;
  code: string;
  name: string;
  formulaType: string;
  mappedComponentCode?: string | null;
  status: string;
  countryCode: string;
  currencyCode: string;
  currentVersionId?: string | null;
  versionLabel?: string | null;
  expressionPreview?: string | null;
  createdDate: string;
  modifiedDate?: string | null;
};

export type GlobalPayrollFormulaVersion = {
  id: string;
  versionLabel: string;
  status: string;
  isImmutable: boolean;
  astJson: string;
  expressionPreview?: string | null;
  returnType: string;
  precision: number;
  rounding: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  createdDate: string;
  publishedDate?: string | null;
};

export type GlobalPayrollFormulaDetail = {
  id: string;
  code: string;
  name: string;
  formulaType: string;
  mappedComponentCode?: string | null;
  status: string;
  countryCode: string;
  currencyCode: string;
  currentVersionId?: string | null;
  currentVersion?: GlobalPayrollFormulaVersion | null;
  versions: GlobalPayrollFormulaVersion[];
  testCases: {
    id: string;
    name: string;
    inputsJson: string;
    expectedResult: number;
    lastActualResult?: number | null;
    lastPassed?: boolean | null;
    lastRunDate?: string | null;
  }[];
  dependencies: {
    id: string;
    dependsOnFormulaCode?: string | null;
    dependsOnComponentCode?: string | null;
  }[];
  activities: {
    id: string;
    action: string;
    summary: string;
    createdDate: string;
    actorUserId?: number | null;
  }[];
  createdDate: string;
  modifiedDate?: string | null;
};

export type SaveGlobalPayrollFormula = {
  id?: string | null;
  code: string;
  name: string;
  formulaType: string;
  mappedComponentCode?: string | null;
  countryCode: string;
  currencyCode: string;
  astJson?: string | null;
  expressionPreview?: string | null;
  returnType?: string;
  precision?: number;
  rounding?: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  status?: string;
  dependencies?: {
    dependsOnFormulaCode?: string | null;
    dependsOnComponentCode?: string | null;
  }[];
};

export type CreateFormulaVersion = {
  versionLabel?: string | null;
  notes?: string | null;
  astJson?: string | null;
  expressionPreview?: string | null;
  returnType?: string | null;
  precision?: number | null;
  rounding?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type ValidateFormulaPayload = {
  astJson?: string | null;
  formulaType?: string | null;
  countryCode?: string | null;
  formulaCode?: string | null;
  mappedComponentCode?: string | null;
  dependencies?: {
    dependsOnFormulaCode?: string | null;
    dependsOnComponentCode?: string | null;
  }[];
};

export type GlobalPayrollFormulaValidation = {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  variables: string[];
  depth: number;
  expressionPreview?: string | null;
};

export type FormulaTestRunPayload = {
  astJson?: string | null;
  formulaId?: string | null;
  versionId?: string | null;
  inputs: Record<string, number>;
  precision?: number | null;
  rounding?: string | null;
  expectedResult?: number | null;
};

export type GlobalPayrollTdsSlabBreakdown = {
  min: number;
  max?: number | null;
  ratePercent: number;
  taxableAmount: number;
  taxAmount: number;
  label: string;
};

export type GlobalPayrollTdsRegimeSummary = {
  regime: string;
  ageProfile: string;
  annualGross: number;
  standardDeduction: number;
  eligibleDeductions: number;
  taxableAnnualIncome: number;
  slabTax: number;
  rebate: number;
  marginalRelief: number;
  surcharge: number;
  cess: number;
  totalAnnualTax: number;
  remainingAnnualLiability: number;
  monthlyTds: number;
  slabBreakdown: GlobalPayrollTdsSlabBreakdown[];
};

export type GlobalPayrollTdsRegimeComparison = {
  oldRegime: GlobalPayrollTdsRegimeSummary;
  newRegime: GlobalPayrollTdsRegimeSummary;
  annualTaxDifference: number;
  monthlyTdsDifference: number;
  lowerTaxRegime: string;
  advisoryNote: string;
};

export type GlobalPayrollTdsSimulationBreakdown = {
  financialYear: string;
  selectedRegime: string;
  ageProfile: string;
  monthlyGross: number;
  annualGross: number;
  standardDeduction: number;
  eligibleDeductions: number;
  taxableAnnualIncome: number;
  taxBeforeRebateAndRelief: number;
  rebate: number;
  marginalRelief: number;
  taxAfterRelief: number;
  surcharge: number;
  cessPercent: number;
  cess: number;
  totalAnnualTax: number;
  previousEmployerIncome: number;
  previousTds: number;
  tdsAlreadyDeducted: number;
  remainingAnnualLiability: number;
  remainingMonths: number;
  monthlyTds: number;
  slabBreakdown: GlobalPayrollTdsSlabBreakdown[];
  regimeComparison?: GlobalPayrollTdsRegimeComparison | null;
};

export type GlobalPayrollEsiComponentBreakdown = {
  componentCode: string;
  componentLabel: string;
  amount: number;
  includedInEsi: boolean;
};

export type GlobalPayrollEsiSimulationBreakdown = {
  totalGrossSalary: number;
  esiWageBase: number;
  eligibilityThreshold: number;
  contributionPeriod: string;
  continueContributionPeriodEnabled: boolean;
  coveredInCurrentPeriod: boolean;
  eligibilityStatus: string;
  eligibilityReason: string;
  isEligible: boolean;
  employeeRatePercent: number;
  employeeEsi: number;
  employerRatePercent: number;
  employerEsi: number;
  totalEsiContribution: number;
  roundingMethod: string;
  precision: number;
  employeeFormulaPreview: string;
  employerFormulaPreview: string;
  componentBreakdown: GlobalPayrollEsiComponentBreakdown[];
};

export type GlobalPayrollLeaveEncashmentSimulationBreakdown = {
  encashmentScenario: string;
  wageBasis: string;
  basicSalary: number;
  divisor: number;
  dailyBasicWage: number;
  approvedEligibleLeaveDays: number;
  maxEncashableDaysEnabled: boolean;
  maxEncashableDays?: number | null;
  finalEligibleDays: number;
  maxPayoutEnabled: boolean;
  maxPayoutAmount?: number | null;
  calculatedPayout: number;
  finalPayout: number;
  daysCapApplied: boolean;
  payoutCapApplied: boolean;
  duplicateBlocked: boolean;
  step1Formula: string;
  step2Formula: string;
  step3Formula: string;
  explanation: string;
};

export type GlobalPayrollEosbTierBreakdown = {
  tierOrder: number;
  description: string;
  fromYears: number;
  toYears?: number | null;
  serviceYearsInTier: number;
  daysPerYear: number;
  gratuityDays: number;
  tierAmount: number;
};

export type GlobalPayrollEosbSimulationBreakdown = {
  eligibleServiceYears: number;
  eligibleSalaryBase: number;
  salaryBaseVariable: string;
  dailySalary: number;
  dayDivisor: number;
  serviceThresholdYears: number;
  minEligibleServiceYears: number;
  firstPeriodYears: number;
  firstPeriodDaysPerYear: number;
  firstPeriodAmount: number;
  subsequentPeriodYears: number;
  subsequentPeriodDaysPerYear: number;
  subsequentPeriodAmount: number;
  totalBeforeCap: number;
  maxCapMonths: number;
  maxCapAmount?: number | null;
  capApplied: boolean;
  finalGratuityAmount: number;
  proratePartialYear: boolean;
  isEmployerLiability: boolean;
  reducesNetPay: boolean;
  notes?: string | null;
  isEligible?: boolean;
  eligibilityReason?: string | null;
  duplicateBlocked?: boolean;
  tierBreakdowns?: GlobalPayrollEosbTierBreakdown[] | null;
};

export type GlobalPayrollGpssaSimulationBreakdown = {
  schemeKey: string;
  schemeName: string;
  inputSalary: number;
  minContributionSalary?: number | null;
  maxContributionSalary?: number | null;
  actualContributionSalary: number;
  clampedByMin: boolean;
  clampedByMax: boolean;
  employeeRate: number;
  employeeContribution: number;
  employerRate: number;
  employerContribution: number;
  governmentSupportEligible: boolean;
  governmentSupportRate: number;
  governmentSupportMaxSalary?: number | null;
  governmentSupportAmount: number;
  totalEmployerAndGovtContribution: number;
  employerReducesNetPay: boolean;
  notes?: string | null;
  isEligible?: boolean;
  eligibilityReason?: string | null;
  duplicateBlocked?: boolean;
  includedComponents?: string[] | null;
};

export type GlobalPayrollEmployerPensionSimulationBreakdown = {
  calculationMethod: string;
  salaryBaseVariable: string;
  inputSalary: number;
  minContributionSalary?: number | null;
  maxContributionSalary?: number | null;
  usedContributionSalary: number;
  clampedByMin: boolean;
  clampedByMax: boolean;
  employerRate: number;
  fixedContribution: number;
  employerContribution: number;
  excludeGpssaCovered: boolean;
  employeeCoveredUnderGpssa: boolean;
  excludedByGpssa: boolean;
  isEmployerLiability: boolean;
  employerCostImpact: number;
  employeeNetPayImpact: number;
  notes?: string | null;
};

export type GlobalPayrollDamageRecoverySimulationBreakdown = {
  calculationMethod: string;
  inputRecoveryAmount: number;
  approvedRecoveryAmount: number;
  outstandingBalance: number;
  maxDeductionPerPeriod?: number | null;
  calculatedDeduction: number;
  remainingBalance: number;
  isApproved: boolean;
  duplicateBlocked: boolean;
  reducesNetPay: boolean;
  netPayImpact: number;
  notes?: string | null;
  wageBase?: string;
  wageBaseAmount?: number;
  payrollDivisor?: number;
  dailyWage?: number;
  maximumRecoveryDays?: number;
  maximumRecoveryAmount?: number;
  applyMaxWageLimit?: boolean;
  applyMonthlyCap?: boolean;
  monthlyCapAmount?: number | null;
  wageLimitApplied?: boolean;
  monthlyCapApplied?: boolean;
};

export type GlobalPayrollUaeOvertimeSimulationBreakdown = {
  basicSalary: number;
  dailyDivisor: number;
  normalHoursPerDay: number;
  hourlyBasicWage: number;
  dailyBasicWage: number;
  normalOtHours: number;
  normalOtMaxHours?: number | null;
  normalOtAppliedHours: number;
  normalOtPremiumPct: number;
  normalOtMultiplier: number;
  normalOtEligible: boolean;
  normalOtReason: string;
  normalOtAmount: number;
  normalOtFormulaStep: string;
  nightOtHours: number;
  nightOtMaxHours?: number | null;
  nightOtAppliedHours: number;
  nightOtPremiumPct: number;
  nightOtMultiplier: number;
  nightWindowStart: string;
  nightWindowEnd: string;
  isShiftWorker: boolean;
  excludeShiftWorkers: boolean;
  nightOtEligible: boolean;
  nightOtReason: string;
  nightOtAmount: number;
  nightOtFormulaStep: string;
  restDaysWorked: number;
  substituteRestDays: number;
  restDayCompensationMethod: string;
  restDayPremiumPct: number;
  restDayMultiplier: number;
  restDayEligible: boolean;
  restDayReason: string;
  restDayAmount: number;
  restDayFormulaStep: string;
  totalOvertimeEarnings: number;
  duplicateBlocked: boolean;
  approvalRequired: boolean;
  approved: boolean;
  verificationWarning: string;
  legalProvenance: string;
  summarySteps: string[];
  explanation: string;
};

export type GlobalPayrollUaeDeductionSimulationBreakdown = {
  deductionType: string;
  deductionLabel: string;
  calculationMethod: string;
  salaryBase: number;
  divisor: number;
  dailyWage: number;
  percentage: number;
  occurrenceCount: number;
  amountPerOccurrence: number;
  originalAmount: number;
  alreadyRecovered: number;
  outstandingBalance: number;
  approvedAmount: number;
  configuredMaximum?: number | null;
  noticePeriodRequired: number;
  noticePeriodServed: number;
  unservedNoticeDays: number;
  approvedUnpaidDays: number;
  eligibleMedicalBill: number;
  calculatedDeduction: number;
  finalDeduction: number;
  remainingBalance: number;
  isApproved: boolean;
  duplicateBlocked: boolean;
  isEligible: boolean;
  eligibilityReason: string;
  legalProvenance: string;
  verificationWarning: string;
  aggregateDeductionsInPeriod: number;
  aggregateLimitExceeded: boolean;
  aggregateValidationMessage: string;
  formulaSteps: string[];
  explanation: string;
  minimumRecoveryLimit?: number | null;
  maxRecoverySalaryPct?: number | null;
  recordActive?: boolean;
  startDateReached?: boolean;
  componentCode?: string;
};

export type FormulaTestRunBreakdown = {
  eligibleWage?: number | null;
  eligible?: number | null;
  employeeContribution?: number | null;
  employerContribution?: number | null;
  notes?: string | null;
  halfYearlyAccumulatedWage?: number | null;
  selectedSlabAmount?: number | null;
  halfYearlyLiability?: number | null;
  monthlyDeduction?: number | null;
  remainingLiability?: number | null;
  assessmentPeriodKey?: string | null;
  monthAction?: string | null;
  tdsBreakdown?: GlobalPayrollTdsSimulationBreakdown | null;
  eosbBreakdown?: GlobalPayrollEosbSimulationBreakdown | null;
  gpssaBreakdown?: GlobalPayrollGpssaSimulationBreakdown | null;
  employerPensionBreakdown?: GlobalPayrollEmployerPensionSimulationBreakdown | null;
  damageRecoveryBreakdown?: GlobalPayrollDamageRecoverySimulationBreakdown | null;
  esiBreakdown?: GlobalPayrollEsiSimulationBreakdown | null;
  leaveEncashmentBreakdown?: GlobalPayrollLeaveEncashmentSimulationBreakdown | null;
  uaeOvertimeBreakdown?: GlobalPayrollUaeOvertimeSimulationBreakdown | null;
  uaeDeductionBreakdown?: GlobalPayrollUaeDeductionSimulationBreakdown | null;
  variableEarningBreakdown?: {
    componentCode: string;
    calculationType: string;
    approvedInputAmount: number;
    commissionRatePercent?: number | null;
    minimumThreshold?: number | null;
    maximumCap?: number | null;
    calculatedAmount: number;
    isApproved: boolean;
    duplicateBlocked: boolean;
    increasesGrossPay: boolean;
    validationStatus: string;
    notes?: string | null;
  } | null;
};

export type FormulaTestRunResult = {
  success: boolean;
  result?: number | null;
  error?: string | null;
  steps: number;
  depth: number;
  passed?: boolean | null;
  expressionPreview?: string | null;
  breakdown?: FormulaTestRunBreakdown | null;
};

export type GlobalPayrollFormulaVariable = {
  code: string;
  label: string;
  group: string;
  dataType: string;
  description?: string | null;
};

export type GlobalPayrollFormulaFunction = {
  name: string;
  signature: string;
  description: string;
  group: string;
};

export type FormulaListParams = {
  search?: string;
  countryCode?: string;
  status?: string;
  formulaType?: string;
  mappedComponentCode?: string;
};

export type GlobalPayrollComponentSummary = {
  totalComponents: number;
  activeComponents: number;
  draftComponents: number;
  inactiveComponents: number;
};

export type GlobalPayrollComponentListItem = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category: string;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  calculationType?: string | null;
  formulaReference?: string | null;
  taxability?: string | null;
  countryCodes: string[];
  effectiveFrom?: string | null;
  lastUpdated?: string | null;
  currencyCode?: string | null;
  formulaStatus?: string | null;
};

export type GlobalPayrollComponentVersion = {
  id: string;
  versionLabel: string;
  status: string;
  isImmutable: boolean;
  calculationType?: string | null;
  formulaReference?: string | null;
  calculationBase?: string | null;
  taxability?: string | null;
  pensionability?: string | null;
  socialInsuranceClassification?: string | null;
  employerContributionClassification?: string | null;
  prorationRule?: string | null;
  roundingRule?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  countryCodes: string[];
  currencyCode?: string | null;
  eligibilityJson?: string | null;
  createdDate: string;
  createdBy?: number | null;
  modifiedDate?: string | null;
  modifiedBy?: number | null;
};

export type GlobalPayrollComponentActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollComponentDetail = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  category: string;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  createdDate: string;
  lastUpdated?: string | null;
  currentVersion?: GlobalPayrollComponentVersion | null;
  versions: GlobalPayrollComponentVersion[];
  activities: GlobalPayrollComponentActivity[];
};

export type SaveGlobalPayrollComponent = {
  id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  category: string;
  status?: string;
  calculationType?: string | null;
  formulaReference?: string | null;
  calculationBase?: string | null;
  taxability?: string | null;
  pensionability?: string | null;
  socialInsuranceClassification?: string | null;
  employerContributionClassification?: string | null;
  prorationRule?: string | null;
  roundingRule?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  countryCodes?: string[];
  currencyCode?: string | null;
  eligibilityJson?: string | null;
};

export type CreateComponentVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  sourceVersionId?: string | null;
};

export type ComponentListParams = {
  search?: string;
  category?: string;
  status?: string;
  countryCode?: string;
};

export type EmployeePayrollSetupListParams = {
  legalEntityId?: string;
  organizationId?: string;
  search?: string;
  status?: string;
};

export type GlobalPayrollEmployeePayrollSetupListItem = {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  organizationId: string;
  organizationName: string;
  legalEntityId: string;
  legalEntityName: string;
  countryCode: string;
  jurisdiction?: string | null;
  currencyCode: string;
  payrollGroup?: string | null;
  payFrequency: string;
  salaryStructureId?: string | null;
  baseSalary: number;
  employmentType: string;
  employeeCategory?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status: string;
  configurationProfileId?: string | null;
  configurationProfileVersionLabel?: string | null;
  readinessStatus: string;
  lastUpdated?: string | null;
  hasCategoryMappingWarning?: boolean;
};

export type GlobalPayrollEmployeeFieldDefinition = {
  key: string;
  label: string;
  dataType: string;
  required: boolean;
  options?: string[] | null;
  sensitive: boolean;
  visibleWhen?: string | null;
  accessLevel: string;
  effectiveFromRequired: boolean;
  description?: string | null;
  defaultValue?: string | null;
  validationRegex?: string | null;
  minValue?: number | null;
  maxValue?: number | null;
  jurisdiction?: string | null;
  applicability?: string;
  documentRequired?: boolean;
  displayOrder?: number;
  schemaEffectiveFrom?: string | null;
  schemaEffectiveTo?: string | null;
  schemaVersion?: string;
};

export type SaveCountryPackEmployeeFieldSchema = {
  versionId?: string | null;
  schemaVersion?: string | null;
  fields: GlobalPayrollEmployeeFieldDefinition[];
};

export type GlobalPayrollPaymentReveal = {
  setupId: string;
  accountReference?: string | null;
  routingCode?: string | null;
  iban?: string | null;
  revealedAtUtc: string;
};

export type GlobalPayrollStatutoryAssignment = {
  ruleCode: string;
  eligible: boolean;
  enrolled: boolean;
  exempt: boolean;
  electionJson?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  documentReference?: string | null;
};

export type GlobalPayrollPaymentDetails = {
  paymentMethod?: string | null;
  bankName?: string | null;
  accountReferenceMasked?: string | null;
  routingCodeMasked?: string | null;
  ibanMasked?: string | null;
  countryPaymentId?: string | null;
  currencyCode?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  hasSensitiveValues: boolean;
};

export type GlobalPayrollReadinessIssue = {
  code: string;
  severity: string;
  message: string;
  section?: string | null;
};

export type GlobalPayrollPayrollReadiness = {
  status: string;
  issues: GlobalPayrollReadinessIssue[];
  warnings: string[];
  blockers: string[];
};

export type GlobalPayrollResolvedProfileBindings = {
  configurationProfileId: string;
  configurationProfileVersionLabel: string;
  countryPackId: string;
  countryPackName: string;
  countryCode: string;
  countryPackVersionId: string;
  countryPackVersionLabel: string;
  configurationTemplateId: string;
  configurationTemplateName: string;
  configurationTemplateVersionId: string;
  templateVersionLabel: string;
  currencyCode: string;
  payrollPolicyId?: string | null;
  payrollPolicyCode?: string | null;
  payrollPolicyVersionLabel?: string | null;
  policyJson?: string | null;
  availableSalaryStructureIds: string[];
  componentCodes: string[];
  formulaCodes: string[];
  statutoryRuleCodes: string[];
  payslipTemplateNote?: string | null;
  calculationSettingsNote?: string | null;
};

export type GlobalPayrollEmployeeImportPreviewRow = {
  rowNumber: number;
  employeeCode?: string | null;
  status: string;
  errors: string[];
  warnings: string[];
};

export type GlobalPayrollEmployeeImportBatch = {
  id: string;
  fileName: string;
  countryCode: string;
  configurationProfileId?: string | null;
  status: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  importedRows: number;
  createdDate: string;
  confirmedDate?: string | null;
  rows: GlobalPayrollEmployeeImportPreviewRow[];
};

export type GlobalPayrollEmployeePayrollComponentOverride = {
  id: string;
  componentCode: string;
  componentName?: string | null;
  overrideType: string;
  overrideValue?: number | null;
  formulaExpression?: string | null;
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status: string;
};

export type GlobalPayrollEmployeePayrollSetupActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollEmployeePayrollSetupDetail = {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  organizationId: string;
  organizationName: string;
  legalEntityId: string;
  legalEntityName: string;
  countryCode: string;
  jurisdiction?: string | null;
  currencyCode: string;
  payrollGroup?: string | null;
  payFrequency: string;
  salaryStructureId?: string | null;
  salaryStructureCode?: string | null;
  salaryStructureName?: string | null;
  baseSalary: number;
  salaryRevisionReason?: string | null;
  taxProfileJson?: string | null;
  fieldValuesJson?: string | null;
  statutoryAssignments: GlobalPayrollStatutoryAssignment[];
  paymentDetails?: GlobalPayrollPaymentDetails | null;
  employmentType: string;
  employeeCategory?: string | null;
  categoryStructureOverrideReason?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status: string;
  configurationProfileId?: string | null;
  configurationProfileVersionId?: string | null;
  configurationProfileVersionLabel?: string | null;
  profileEffectiveFrom?: string | null;
  profileEffectiveTo?: string | null;
  readinessStatus: string;
  readiness: GlobalPayrollPayrollReadiness;
  resolvedProfile?: GlobalPayrollResolvedProfileBindings | null;
  fieldSchema: GlobalPayrollEmployeeFieldDefinition[];
  createdDate: string;
  lastUpdated?: string | null;
  componentOverrides: GlobalPayrollEmployeePayrollComponentOverride[];
  activities: GlobalPayrollEmployeePayrollSetupActivity[];
  validationWarnings: string[];
};

export type SaveEmployeePayrollComponentOverride = {
  id?: string | null;
  componentCode: string;
  componentName?: string | null;
  overrideType: string;
  overrideValue?: number | null;
  formulaExpression?: string | null;
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
};

export type SaveGlobalPayrollPaymentDetails = {
  paymentMethod?: string | null;
  bankName?: string | null;
  accountReference?: string | null;
  routingCode?: string | null;
  iban?: string | null;
  countryPaymentId?: string | null;
  currencyCode?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  keepExistingSensitive?: boolean;
};

export type SaveGlobalPayrollStatutoryAssignment = {
  ruleCode: string;
  eligible: boolean;
  enrolled: boolean;
  exempt: boolean;
  electionJson?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  documentReference?: string | null;
};

export type SaveGlobalPayrollEmployeePayrollSetup = {
  id?: string | null;
  employeeId?: string | null;
  organizationId: string;
  legalEntityId: string;
  configurationProfileId?: string | null;
  profileEffectiveFrom?: string | null;
  profileEffectiveTo?: string | null;
  countryCode: string;
  jurisdiction?: string | null;
  currencyCode: string;
  payrollGroup?: string | null;
  payFrequency: string;
  salaryStructureId?: string | null;
  baseSalary: number;
  salaryRevisionReason?: string | null;
  taxProfileJson?: string | null;
  fieldValuesJson?: string | null;
  statutoryAssignments?: SaveGlobalPayrollStatutoryAssignment[];
  paymentDetails?: SaveGlobalPayrollPaymentDetails | null;
  employmentType: string;
  employeeCategory?: string | null;
  categoryStructureOverrideReason?: string | null;
  allowCategoryStructureOverride?: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
  componentOverrides?: SaveEmployeePayrollComponentOverride[];
  /** Optional. Updates the employee department when saving payroll setup. */
  departmentId?: string | null;
  /** Optional. Updates/creates employee display name (used by Other). */
  employeeName?: string | null;
  /** When true with employeeName and no employeeId, creates a minimal employee then assigns salary. */
  createEmployee?: boolean;
};

export type BulkAssignEmployeePayrollSetup = {
  employeeIds: string[];
  organizationId: string;
  legalEntityId: string;
  configurationProfileId?: string | null;
  countryCode: string;
  jurisdiction?: string | null;
  currencyCode: string;
  payrollGroup?: string | null;
  payFrequency: string;
  salaryStructureId?: string | null;
  baseSalary: number;
  taxProfileJson?: string | null;
  employmentType?: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
};

export type BulkAssignEmployeePayrollSetupResult = {
  createdCount: number;
  skippedCount: number;
  createdIds: string[];
  warnings: string[];
  eligibleCount?: number;
  incompatibleEmployees?: string[] | null;
  failures?: string[] | null;
};

export type ReviseEmployeePayrollSetup = {
  effectiveFrom: string;
  effectiveTo?: string | null;
  baseSalary?: number | null;
  salaryRevisionReason?: string | null;
  payrollGroup?: string | null;
  payFrequency?: string | null;
  salaryStructureId?: string | null;
  configurationProfileId?: string | null;
  taxProfileJson?: string | null;
  fieldValuesJson?: string | null;
  statutoryAssignments?: SaveGlobalPayrollStatutoryAssignment[];
  paymentDetails?: SaveGlobalPayrollPaymentDetails | null;
  employmentType?: string | null;
  jurisdiction?: string | null;
  status?: string;
  componentOverrides?: SaveEmployeePayrollComponentOverride[];
};

export type GlobalPayrollEmployeeOption = {
  id: string;
  employeeCode: string;
  fullName: string;
  employmentType: string;
  employmentStatus: string;
  companyName?: string | null;
  departmentName?: string | null;
  departmentId?: string | null;
};

export type TimeMastersFieldMap = {
  workingDays: string;
  presentDays: string;
  paidLeave: string;
  unpaidLeave: string;
  payableDays: string;
  lopDays: string;
  overtimeHours: string;
  holidayHours: string;
};

export type GlobalPayrollTimeMastersMappingActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollTimeMastersMapping = {
  id: string;
  legalEntityId: string;
  legalEntityName: string;
  profileId?: string | null;
  mapping: TimeMastersFieldMap;
  status: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  createdDate: string;
  lastUpdated?: string | null;
  consumptionNote: string;
  activities: GlobalPayrollTimeMastersMappingActivity[];
};

export type SaveGlobalPayrollTimeMastersMapping = {
  id?: string | null;
  legalEntityId: string;
  profileId?: string | null;
  mapping: TimeMastersFieldMap;
  status?: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

// ── Phase 12: Calculation Engine ───────────────────────────────────────────

export type GlobalPayrollAttendanceSnapshot = {
  workingDays?: number | null;
  presentDays?: number | null;
  paidLeave?: number | null;
  unpaidLeave?: number | null;
  payableDays?: number | null;
  lopDays?: number | null;
  overtimeHours?: number | null;
  holidayHours?: number | null;
  extraVariables?: Record<string, number> | null;
};

export type GlobalPayrollInlineComponent = {
  code: string;
  name?: string | null;
  category?: string;
  phase?: string;
  calculationType?: string;
  fixedAmount?: number | null;
  percentOfBase?: number | null;
  formulaAstJson?: string | null;
  precision?: number;
  rounding?: string;
  taxability?: string | null;
  eligibilityJson?: string | null;
  sortOrder?: number;
  dependsOn?: string[] | null;
};

export type GlobalPayrollCalculationEmployeeRequest = {
  employeePublicId?: string | null;
  employeePayrollProfileId?: string | null;
  attendance?: GlobalPayrollAttendanceSnapshot | null;
  inlineComponents?: GlobalPayrollInlineComponent[] | null;
};

export type GlobalPayrollCalculationRequest = {
  legalEntityId: string;
  organizationId?: string | null;
  configurationProfileId?: string | null;
  periodStart: string;
  periodEnd: string;
  countryCode?: string | null;
  defaultAttendance?: GlobalPayrollAttendanceSnapshot | null;
  employees: GlobalPayrollCalculationEmployeeRequest[];
};

export type GlobalPayrollCalculationComponentLine = {
  code: string;
  name: string;
  category: string;
  phase: string;
  amount: number;
  formulaPreview?: string | null;
  note?: string | null;
};

export type GlobalPayrollCalculationTraceStep = {
  phase: string;
  message: string;
  atUtc: string;
};

export type GlobalPayrollCalculationResult = {
  id?: string | null;
  legalEntityId: string;
  employeePublicId: string;
  employeeId: number;
  periodStart: string;
  periodEnd: string;
  countryCode: string;
  currencyCode: string;
  gross: number;
  taxable: number;
  totalDeductions: number;
  netPay: number;
  employerCost: number;
  status: string;
  engineVersion: string;
  profileVersionsJson?: string | null;
  components: GlobalPayrollCalculationComponentLine[];
  trace: GlobalPayrollCalculationTraceStep[];
  warnings: string[];
  errors: string[];
  persisted: boolean;
};

export type GlobalPayrollCalculationBatchResult = {
  engineVersion: string;
  employeeCount: number;
  successCount: number;
  failedCount: number;
  results: GlobalPayrollCalculationResult[];
};

export type GlobalPayrollCalculationEngineInfo = {
  engineVersion: string;
  moneyType: string;
  isolatedFromIndiaV1: boolean;
};

export type GlobalPayrollProrationSettings = {
  basis: string;
  workingDaySource: string;
  partialMonthTreatment: string;
  midPeriodJoiner: string;
  midPeriodExit: string;
  fixedDivisor?: number | null;
  formulaCode?: string | null;
  usePayableDaysInput: boolean;
  useAttendanceDayInputs: boolean;
};

export type GlobalPayrollRoundingSettings = {
  internalPrecision: number;
  currencyPrecision: number;
  method: string;
  stage: string;
  applyFinalTotalRounding: boolean;
  avoidPrematureRounding: boolean;
};

export type GlobalPayrollCalculationOrderGroup = {
  groupKey: string;
  label: string;
  sequence: number;
  isSystem: boolean;
  priority: number;
};

export type GlobalPayrollCalculationValidationSettings = {
  missingRequiredInput: string;
  missingFormula: string;
  missingStatutoryConfiguration: string;
  missingAttendanceSnapshot: string;
  negativeNetPay: string;
  duplicateComponent: string;
  invalidComponentReference: string;
  outOfRangeResult: string;
};

export type GlobalPayrollDependencySettings = {
  autoDetectFormulaDependencies: boolean;
  failOnCircularDependency: boolean;
  failOnUnresolvedReference: boolean;
  allowUserPriorityForIndependentOnly: boolean;
  independentPriorityCodes: string[];
};

export type GlobalPayrollCalculationSettingsBag = {
  schemaVersion: string;
  proration: GlobalPayrollProrationSettings;
  rounding: GlobalPayrollRoundingSettings;
  calculationOrder: GlobalPayrollCalculationOrderGroup[];
  validation: GlobalPayrollCalculationValidationSettings;
  dependency: GlobalPayrollDependencySettings;
};

export type GlobalPayrollPayslipStyle = {
  fontFamily?: string | null;
  fontSize?: number | null;
  fontWeight?: string | null;
  textAlign?: string | null;
  backgroundColor?: string | null;
  textColor?: string | null;
  width?: number | null;
  padding?: number | null;
  margin?: number | null;
  border?: string | null;
};

export type GlobalPayrollPayslipFormat = {
  type: string;
  decimalPrecision?: number | null;
  dateFormat?: string | null;
  showCurrencySymbol?: boolean;
};

export type GlobalPayrollPayslipConditional = {
  bindingKey?: string | null;
  operator: string;
  value?: string | null;
};

export type GlobalPayrollPayslipField = {
  id: string;
  bindingKey: string;
  label: string;
  order: number;
  visible: boolean;
  required: boolean;
  format: GlobalPayrollPayslipFormat;
  style: GlobalPayrollPayslipStyle;
  conditionalDisplay?: GlobalPayrollPayslipConditional | null;
};

export type GlobalPayrollPayslipSection = {
  id: string;
  type: string;
  title: string;
  visible: boolean;
  order: number;
  displayType: string;
  columns: string[];
  showTotal: boolean;
  showCurrency: boolean;
  totalLabel?: string | null;
  dataSource: string;
  pageBreakBefore?: boolean;
  style: GlobalPayrollPayslipStyle;
  fields: GlobalPayrollPayslipField[];
};

export type GlobalPayrollPayslipTemplateLayout = {
  schemaVersion: string;
  pageSize: string;
  orientation: string;
  sections: GlobalPayrollPayslipSection[];
};

export type GlobalPayrollPayslipTemplateListItem = {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  currencyCode?: string | null;
  organizationId?: string | null;
  organizationName?: string | null;
  legalEntityId?: string | null;
  legalEntityName?: string | null;
  configurationProfileId?: string | null;
  configurationProfileLabel?: string | null;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  effectiveFrom?: string | null;
  isActive: boolean;
  lastUpdated: string;
};

export type GlobalPayrollPayslipTemplateVersion = {
  id: string;
  versionLabel: string;
  status: string;
  isImmutable: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  createdDate: string;
  validatedDate?: string | null;
  publishedDate?: string | null;
  layout: GlobalPayrollPayslipTemplateLayout;
};

export type GlobalPayrollPayslipTemplateActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollPayslipTemplateDetail = {
  id: string;
  code: string;
  name: string;
  countryCode: string;
  currencyCode?: string | null;
  organizationId?: string | null;
  organizationName?: string | null;
  legalEntityId?: string | null;
  legalEntityName?: string | null;
  configurationProfileId?: string | null;
  configurationProfileLabel?: string | null;
  profileStatus?: string | null;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  isActive: boolean;
  layout: GlobalPayrollPayslipTemplateLayout;
  versions: GlobalPayrollPayslipTemplateVersion[];
  activities: GlobalPayrollPayslipTemplateActivity[];
  createdDate: string;
  lastUpdated?: string | null;
};

export type SaveGlobalPayrollPayslipTemplate = {
  id?: string | null;
  code: string;
  name: string;
  countryCode?: string | null;
  currencyCode?: string | null;
  organizationId?: string | null;
  legalEntityId?: string | null;
  configurationProfileId?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  layout?: GlobalPayrollPayslipTemplateLayout | null;
};

export type CreatePayslipTemplateVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  sourceVersionId?: string | null;
};

export type PayslipTemplateLifecycleAction = {
  versionId?: string | null;
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  pinToConfigurationProfile?: boolean;
};

export type GlobalPayrollPayslipTemplateValidation = {
  status: string;
  errors: string[];
  warnings: string[];
};

export type PreviewPayslipTemplate = {
  versionId?: string | null;
  scenario: string;
};

export type GlobalPayrollPayslipTemplatePreview = {
  templateId: string;
  versionId?: string | null;
  versionLabel: string;
  scenario: string;
  isSynthetic: boolean;
  currencyCode: string;
  boundValues: Record<string, string>;
  layout: GlobalPayrollPayslipTemplateLayout;
  warnings: string[];
  errors: string[];
};

export type GlobalPayrollPayslipFieldBinding = {
  key: string;
  group: string;
  label: string;
  dataType: string;
  sensitive: boolean;
  maskByDefault: boolean;
  componentCode?: string | null;
  allowedOnPayslip: boolean;
};

export type PayslipTemplateListParams = {
  search?: string;
  countryCode?: string;
  status?: string;
  organizationId?: string;
  legalEntityId?: string;
  configurationProfileId?: string;
};

export type GlobalPayrollCalculationSettingsVersion = {
  id: string;
  versionLabel: string;
  status: string;
  isImmutable: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  createdDate: string;
  validatedDate?: string | null;
  publishedDate?: string | null;
  settings: GlobalPayrollCalculationSettingsBag;
};

export type GlobalPayrollCalculationSettingsActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollCalculationSettingsDetail = {
  id: string;
  organizationId: string;
  organizationName: string;
  legalEntityId: string;
  legalEntityName: string;
  configurationProfileId: string;
  configurationProfileVersionLabel: string;
  profileStatus: string;
  countryCode: string;
  jurisdiction?: string | null;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  settings: GlobalPayrollCalculationSettingsBag;
  versions: GlobalPayrollCalculationSettingsVersion[];
  activities: GlobalPayrollCalculationSettingsActivity[];
  createdDate: string;
  lastUpdated?: string | null;
};

export type SaveGlobalPayrollCalculationSettings = {
  id?: string | null;
  configurationProfileId: string;
  jurisdiction?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  settings?: GlobalPayrollCalculationSettingsBag | null;
};

export type CreateCalculationSettingsVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  sourceVersionId?: string | null;
};

export type CalculationSettingsLifecycleAction = {
  versionId?: string | null;
  notes?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  pinToConfigurationProfile?: boolean;
};

export type GlobalPayrollCalculationSettingsValidation = {
  status: string;
  errors: string[];
  warnings: string[];
};

export type SimulateCalculationSettings = {
  configurationProfileId: string;
  settingsVersionId?: string | null;
  salaryStructureId?: string | null;
  sampleEmployeeCode?: string | null;
  sampleEmployeeId?: string | null;
  baseSalary: number;
  periodStart?: string | null;
  periodEnd?: string | null;
  workingDays?: number | null;
  payableDays?: number | null;
  presentDays?: number | null;
  lopDays?: number | null;
  currencyCode?: string | null;
};

export type GlobalPayrollCalculationSettingsSimulation = {
  settingsVersionId?: string | null;
  settingsVersionLabel: string;
  status: string;
  currencyCode: string;
  gross: number;
  totalDeductions: number;
  netPay: number;
  employerCost: number;
  prorationFactor?: number | null;
  components: GlobalPayrollCalculationComponentLine[];
  trace: GlobalPayrollCalculationTraceStep[];
  calculationOrder: string[];
  warnings: string[];
  errors: string[];
  roundingNotes: string[];
};

// ── Phases 13–15: Run Desk, Payslips, Reports & Audit ──────────────────────

export type PayrollRunListParams = {
  legalEntityId?: string;
  status?: string;
  periodStart?: string;
  periodEnd?: string;
};

export type GlobalPayrollRunListItem = {
  id: string;
  legalEntityId: string;
  legalEntityName: string;
  payrollGroup?: string | null;
  periodStart: string;
  periodEnd: string;
  payDate?: string | null;
  frequency: string;
  status: string;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  totalEmployerCost: number;
  engineVersion: string;
  createdDate: string;
  modifiedDate?: string | null;
  countryCode?: string | null;
  currencyCode?: string | null;
  name?: string | null;
};

export type GlobalPayrollRunLine = {
  id: string;
  employeePublicId: string;
  employeeId: number;
  employeeCode?: string | null;
  employeeName?: string | null;
  gross: number;
  deductions: number;
  net: number;
  employerCost: number;
  status: string;
  calculationResultId?: string | null;
  breakdownJson?: string | null;
  errorsJson?: string | null;
};

export type GlobalPayrollRunActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollRunDetail = {
  id: string;
  legalEntityId: string;
  legalEntityName: string;
  payrollGroup?: string | null;
  periodStart: string;
  periodEnd: string;
  payDate?: string | null;
  frequency: string;
  status: string;
  countryPackVersionId?: string | null;
  templateVersionId?: string | null;
  profileId?: string | null;
  engineVersion: string;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  totalEmployerCost: number;
  attendanceSnapshotJson?: string | null;
  allowControlledAdjustment: boolean;
  createdDate: string;
  modifiedDate?: string | null;
  lines: GlobalPayrollRunLine[];
  activities: GlobalPayrollRunActivity[];
  name?: string | null;
  countryCode?: string | null;
  currencyCode?: string | null;
};

export type GlobalPayrollRunLineDetail = {
  line: GlobalPayrollRunLine;
  breakdown?: unknown | null;
  errors: string[];
  calculationResultId?: string | null;
  runId: string;
  runStatus: string;
};

export type CreateGlobalPayrollRun = {
  legalEntityId: string;
  name?: string | null;
  description?: string | null;
  payrollGroup?: string | null;
  periodStart: string;
  periodEnd: string;
  payDate?: string | null;
  frequency?: string;
  profileId?: string | null;
  countryPackVersionId?: string | null;
  templateVersionId?: string | null;
  employeePublicIds?: string[] | null;
};

export type GlobalPayrollRunSummary = {
  total: number;
  draft: number;
  processing: number;
  processed: number;
  pendingApprovals: number;
  approved: number;
  locked: number;
  released: number;
  recentActivities: Array<{
    runId: string;
    action: string;
    summary: string;
    createdDate: string;
    legalEntityName?: string | null;
    runName?: string | null;
  }>;
};

export type GlobalPayrollEligibleEmployee = {
  employeePublicId: string;
  employeeCode?: string | null;
  employeeName?: string | null;
  department?: string | null;
  profilePublicId?: string | null;
  configurationProfilePublicId?: string | null;
  configurationProfileLabel?: string | null;
  salaryStructureName?: string | null;
  currencyCode?: string | null;
  payrollGroup?: string | null;
  payFrequency?: string | null;
  readinessStatus: string;
  isBlocked: boolean;
  blockedReason?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type GlobalPayrollRunException = {
  employeePublicId?: string | null;
  employeeCode?: string | null;
  category: string;
  severity: string;
  code: string;
  description: string;
  status: string;
  createdDate?: string | null;
};

export type GlobalPayrollRunAttendanceSnapshot = {
  source?: string;
  snapshotVersion?: string;
  periodStart?: string;
  periodEnd?: string;
  note?: string;
  revisionReason?: string | null;
  exceptions?: string[];
  employees?: Array<{
    employeePublicId: string;
    employeeCode?: string | null;
    status: string;
    exception?: string | null;
    snapshot?: Record<string, unknown> | null;
  }>;
};

export type PayslipListParams = {
  runId?: string;
  employeeId?: string;
  status?: string;
};

export type GlobalPayrollPayslipListItem = {
  id: string;
  runId: string;
  runLineId: string;
  employeePublicId: string;
  employeeId: number;
  legalEntityId: string;
  legalEntityName: string;
  periodStart: string;
  periodEnd: string;
  currencyCode: string;
  netPay: number;
  version: number;
  status: string;
  releasedAt?: string | null;
  createdDate: string;
  countryCode?: string | null;
  employeeCode?: string | null;
  employeeName?: string | null;
  grossPay?: number | null;
  totalDeductions?: number | null;
};

export type GlobalPayrollPayslipDetail = GlobalPayrollPayslipListItem & {
  contentJson: string;
  pdfPath?: string | null;
  modifiedDate?: string | null;
};

export type GenerateGlobalPayrollPayslips = {
  runId: string;
  runLineIds?: string[];
};

export type GlobalPayrollRegister = {
  runId: string;
  legalEntityId: string;
  legalEntityName: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  employeeCount: number;
  totalGross: number;
  totalNet: number;
  totalEmployerCost: number;
  rows: Array<{
    runLineId: string;
    employeePublicId: string;
    employeeCode?: string | null;
    employeeName?: string | null;
    gross: number;
    deductions: number;
    net: number;
    employerCost: number;
    status: string;
  }>;
};

export type GlobalPayrollVarianceSummary = {
  runId: string;
  lineCount: number;
  errorCount: number;
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  totalEmployerCost: number;
  averageNet: number;
  maxGross: number;
  minGross: number;
  notes: string[];
};

export type GlobalPayrollAuditTrailItem = {
  id: string;
  source: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
  relatedPublicId?: string | null;
};

export type CalculationTraceParams = {
  runId?: string;
  employeeId?: string;
  periodStart?: string;
  periodEnd?: string;
};

export type GlobalPayrollCalculationTraceItem = {
  resultId: string;
  employeePublicId: string;
  employeeId: number;
  periodStart: string;
  periodEnd: string;
  status: string;
  engineVersion: string;
  gross: number;
  netPay: number;
  traceJson?: string | null;
  createdDate: string;
};

export type GlobalPayrollDemoPackageListItem = {
  packageCode: string;
  packageVersion: string;
  name: string;
  countryCode: string;
  currencyCode: string;
  description: string;
  modules: string[];
  componentCount: number;
  formulaCount: number;
  statutoryRuleCount: number;
  policyCount: number;
  structureCount: number;
};

export type DemoPackagePreviewRequest = {
  packageCode: string;
  organizationId?: string;
  legalEntityId?: string;
  profileId?: string;
  modules?: string[];
};

export type DemoPackagePreviewResult = {
  packageCode: string;
  packageVersion: string;
  countryCode: string;
  modules: string[];
  toCreate: string[];
  existing: string[];
  skip: string[];
  conflicts: string[];
  missingDeps: string[];
};

export type DemoPackageInstallRequest = {
  packageCode: string;
  organizationId?: string;
  legalEntityId?: string;
  profileId?: string;
  modules?: string[];
  installAsDraft?: boolean;
};

export type DemoPackageInstallResult = {
  installationId: string;
  packageCode: string;
  packageVersion: string;
  countryCode: string;
  status: string;
  createdCount: number;
  skippedCount: number;
  conflictCount: number;
  created: string[];
  skipped: string[];
  conflicts: string[];
  missingDeps: string[];
  notes?: string | null;
};

export type DemoPackageInstallationListItem = {
  id: string;
  packageCode: string;
  packageVersion: string;
  countryCode: string;
  status: string;
  createdCount: number;
  skippedCount: number;
  conflictCount: number;
  organizationId?: string | null;
  legalEntityId?: string | null;
  profileId?: string | null;
  createdDate: string;
  notes?: string | null;
};

export type IndiaConfigurationMapRequest = {
  includeWarnings?: boolean;
};

export type IndiaConfigurationMapPreviewResult = {
  componentsFound: number;
  formulasDerivable: number;
  statutoryFound: number;
  structuresFound: number;
  policiesFound: number;
  toCreateCount: number;
  existingCount: number;
  toCreate: string[];
  existing: string[];
  mappedKeys: string[];
  warnings: string[];
};

export type IndiaConfigurationMapResult = {
  createdCount: number;
  skippedCount: number;
  created: string[];
  skipped: string[];
  mappedKeys: string[];
  warnings: string[];
};

export type UaeConfigurationMapRequest = {
  includeWarnings?: boolean;
};

export type UaeConfigurationMapPreviewResult = {
  componentsFound: number;
  formulasDerivable: number;
  statutoryFound: number;
  structuresFound: number;
  policiesFound: number;
  toCreateCount: number;
  existingCount: number;
  toCreate: string[];
  existing: string[];
  mappedKeys: string[];
  warnings: string[];
};

export type UaeConfigurationMapResult = {
  createdCount: number;
  skippedCount: number;
  created: string[];
  skipped: string[];
  mappedKeys: string[];
  warnings: string[];
};

// ── Phase 7: Statutory Rules ───────────────────────────────────────────────

export type StatutoryRuleListParams = {
  search?: string;
  countryCode?: string;
  status?: string;
  ruleType?: string;
};

export type GlobalPayrollStatutoryRuleSummary = {
  totalRules: number;
  draftRules: number;
  publishedRules: number;
  countryCount: number;
};

export type GlobalPayrollStatutoryRuleListItem = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  ruleType: string;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  employeeRate?: number | null;
  employerRate?: number | null;
  wageCeiling?: number | null;
  effectiveFrom?: string | null;
  lastUpdated?: string | null;
};

export type GlobalPayrollStatutoryRuleVersion = {
  id: string;
  versionLabel: string;
  status: string;
  isImmutable: boolean;
  ratesJson?: string | null;
  slabsJson?: string | null;
  employeeRate?: number | null;
  employerRate?: number | null;
  wageCeiling?: number | null;
  contributionCeiling?: number | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  createdDate: string;
  createdBy?: number | null;
  modifiedDate?: string | null;
  modifiedBy?: number | null;
  publishedDate?: string | null;
  publishedBy?: number | null;
};

export type GlobalPayrollStatutoryRuleActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollStatutoryRuleDetail = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  ruleType: string;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  createdDate: string;
  lastUpdated?: string | null;
  disclaimer: string;
  currentVersion?: GlobalPayrollStatutoryRuleVersion | null;
  versions: GlobalPayrollStatutoryRuleVersion[];
  activities: GlobalPayrollStatutoryRuleActivity[];
};

export type SaveGlobalPayrollStatutoryRule = {
  id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  ruleType: string;
  status?: string;
  ratesJson?: string | null;
  slabsJson?: string | null;
  employeeRate?: number | null;
  employerRate?: number | null;
  wageCeiling?: number | null;
  contributionCeiling?: number | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
};

export type CreateStatutoryRuleVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  sourceVersionId?: string | null;
};

export type ValidateStatutoryRulePayload = {
  id?: string | null;
  countryCode?: string | null;
  ruleType?: string | null;
  ratesJson?: string | null;
  slabsJson?: string | null;
  employeeRate?: number | null;
  employerRate?: number | null;
  wageCeiling?: number | null;
  contributionCeiling?: number | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type GlobalPayrollStatutoryRuleValidation = {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  disclaimer: string;
};

export type SimulateStatutoryRulePayload = {
  id?: string | null;
  countryCode?: string | null;
  ruleCode?: string | null;
  grossWage: number;
  employeeRate?: number | null;
  employerRate?: number | null;
  wageCeiling?: number | null;
  contributionCeiling?: number | null;
  ratesJson?: string | null;
  slabsJson?: string | null;
  tdsRegime?: string | null;
  tdsAgeProfile?: string | null;
  tdsExemptionsDeductions?: number | null;
  tdsPreviousEmployerIncome?: number | null;
  tdsPreviousTds?: number | null;
  tdsAlreadyDeducted?: number | null;
  tdsRemainingMonths?: number | null;
  tdsAnnualGrossOverride?: number | null;
};

export type GlobalPayrollStatutoryRuleSimulation = {
  countryCode: string;
  adapterLabel: string;
  grossWage: number;
  wageBase: number;
  employeeContribution: number;
  employerContribution: number;
  totalContribution: number;
  disclaimer: string;
  notes: string[];
  tdsBreakdown?: GlobalPayrollTdsSimulationBreakdown | null;
  esiBreakdown?: GlobalPayrollEsiSimulationBreakdown | null;
};

// ── Phase 8: Payroll Policies ──────────────────────────────────────────────

export type PayrollPolicyListParams = {
  search?: string;
  countryCode?: string;
  status?: string;
};

export type GlobalPayrollPolicySummary = {
  totalPolicies: number;
  draftPolicies: number;
  publishedPolicies: number;
  activePolicies: number;
};

export type GlobalPayrollPolicyListItem = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  payrollFrequency?: string | null;
  prorationRule?: string | null;
  lopRule?: string | null;
  roundingRule?: string | null;
  effectiveFrom?: string | null;
  lastUpdated?: string | null;
};

export type GlobalPayrollPolicyVersion = {
  id: string;
  versionLabel: string;
  status: string;
  isImmutable: boolean;
  policyJson?: string | null;
  payrollFrequency?: string | null;
  prorationRule?: string | null;
  lopRule?: string | null;
  roundingRule?: string | null;
  overtimeRule?: string | null;
  holidayPayRule?: string | null;
  arrearsRule?: string | null;
  negativeNetHandling?: string | null;
  deductionPriority?: string | null;
  cutoffDay?: number | null;
  approvalWorkflow?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  createdDate: string;
  createdBy?: number | null;
  modifiedDate?: string | null;
  modifiedBy?: number | null;
  publishedDate?: string | null;
  publishedBy?: number | null;
};

export type GlobalPayrollPolicyActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollPolicyDetail = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  createdDate: string;
  lastUpdated?: string | null;
  currentVersion?: GlobalPayrollPolicyVersion | null;
  versions: GlobalPayrollPolicyVersion[];
  activities: GlobalPayrollPolicyActivity[];
};

export type SaveGlobalPayrollPolicy = {
  id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  status?: string;
  policyJson?: string | null;
  payrollFrequency?: string | null;
  prorationRule?: string | null;
  lopRule?: string | null;
  roundingRule?: string | null;
  overtimeRule?: string | null;
  holidayPayRule?: string | null;
  arrearsRule?: string | null;
  negativeNetHandling?: string | null;
  deductionPriority?: string | null;
  cutoffDay?: number | null;
  approvalWorkflow?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
};

export type CreatePayrollPolicyVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  sourceVersionId?: string | null;
};

export type ValidatePayrollPolicyPayload = {
  id?: string | null;
  countryCode?: string | null;
  policyJson?: string | null;
  payrollFrequency?: string | null;
  prorationRule?: string | null;
  lopRule?: string | null;
  roundingRule?: string | null;
  negativeNetHandling?: string | null;
  cutoffDay?: number | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
};

export type GlobalPayrollPolicyValidation = {
  isValid: boolean;
  errors: string[];
  warnings: string[];
};

// ── Phase 9: Salary Structures ─────────────────────────────────────────────

export type SalaryStructureListParams = {
  search?: string;
  countryCode?: string;
  status?: string;
  employeeCategory?: string;
  legalEntityId?: string;
};

export type GlobalPayrollSalaryStructureSummary = {
  totalStructures: number;
  draftStructures: number;
  publishedStructures: number;
  activeStructures: number;
};

export type GlobalPayrollSalaryStructureListItem = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  employeeCategory?: string | null;
  eligibleEmployeeCategories?: string[];
  salaryBasis?: string | null;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  lineCount: number;
  effectiveFrom?: string | null;
  lastUpdated?: string | null;
  hasCategoryMappingWarning?: boolean;
  componentNames?: string[];
  employeeCount?: number;
  effectiveTo?: string | null;
  currencyCode?: string | null;
  legalEntityName?: string | null;
};

export type SeedUaeSalaryStructuresResult = {
  totalInCatalog: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  createdCodes: string[];
  updatedCodes: string[];
  skippedCodes: string[];
  legalEntityName?: string | null;
};

export type GlobalPayrollSalaryStructureLine = {
  id: string;
  componentCode: string;
  componentName?: string | null;
  lineType: string;
  formulaReference?: string | null;
  fixedAmount?: number | null;
  percentOfBase?: number | null;
  percentBase?: string | null;
  sortOrder: number;
};

export type GlobalPayrollSalaryStructureVersion = {
  id: string;
  versionLabel: string;
  status: string;
  isImmutable: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  lines: GlobalPayrollSalaryStructureLine[];
  createdDate: string;
  createdBy?: number | null;
  modifiedDate?: string | null;
  modifiedBy?: number | null;
  publishedDate?: string | null;
  publishedBy?: number | null;
};

export type GlobalPayrollSalaryStructureActivity = {
  id: string;
  action: string;
  summary: string;
  createdDate: string;
  actorUserId?: number | null;
};

export type GlobalPayrollSalaryStructureDetail = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  employeeCategory?: string | null;
  eligibleEmployeeCategories?: string[];
  salaryBasis?: string | null;
  status: string;
  currentVersionLabel: string;
  currentVersionId?: string | null;
  createdDate: string;
  lastUpdated?: string | null;
  currentVersion?: GlobalPayrollSalaryStructureVersion | null;
  versions: GlobalPayrollSalaryStructureVersion[];
  activities: GlobalPayrollSalaryStructureActivity[];
  hasCategoryMappingWarning?: boolean;
};

export type SaveSalaryStructureLine = {
  componentCode: string;
  componentName?: string | null;
  lineType: string;
  formulaReference?: string | null;
  fixedAmount?: number | null;
  percentOfBase?: number | null;
  percentBase?: string | null;
  sortOrder: number;
};

export type SaveGlobalPayrollSalaryStructure = {
  id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  countryCode: string;
  employeeCategory?: string | null;
  eligibleEmployeeCategories?: string[];
  salaryBasis?: string | null;
  status?: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  notes?: string | null;
  lines: SaveSalaryStructureLine[];
};

export type CreateSalaryStructureVersion = {
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  sourceVersionId?: string | null;
};

export type ValidateSalaryStructurePayload = {
  id?: string | null;
  lines?: SaveSalaryStructureLine[] | null;
};

export type GlobalPayrollSalaryStructureValidation = {
  isValid: boolean;
  errors: string[];
  warnings: string[];
};

export type SimulateSalaryStructurePayload = {
  id?: string | null;
  grossSalary: number;
  lines?: SaveSalaryStructureLine[] | null;
};

export type GlobalPayrollSalaryStructureSimulationLine = {
  componentCode: string;
  componentName?: string | null;
  lineType: string;
  amount: number;
  note?: string | null;
};

export type GlobalPayrollSalaryStructureSimulation = {
  grossSalary: number;
  computedGross: number;
  totalFixed: number;
  totalPercent: number;
  lines: GlobalPayrollSalaryStructureSimulationLine[];
  warnings: string[];
};

export const globalPayrollKeys = {
  all: ['global-payroll'] as const,
  dashboard: () => [...globalPayrollKeys.all, 'dashboard'] as const,
  organizationSummary: () => [...globalPayrollKeys.all, 'organization-summary'] as const,
  organizations: (params?: OrganizationListParams) =>
    [...globalPayrollKeys.all, 'organizations', params ?? {}] as const,
  organization: (id: string) => [...globalPayrollKeys.all, 'organization', id] as const,
  organizationLegalEntities: (id: string) =>
    [...globalPayrollKeys.all, 'organization-legal-entities', id] as const,
  legalEntities: (params?: LegalEntityListParams) =>
    [...globalPayrollKeys.all, 'legal-entities', params ?? {}] as const,
  legalEntity: (id: string) => [...globalPayrollKeys.all, 'legal-entity', id] as const,
  readiness: (id: string) => [...globalPayrollKeys.all, 'readiness', id] as const,
  countries: () => [...globalPayrollKeys.all, 'countries'] as const,
  countryPackSummary: () => [...globalPayrollKeys.all, 'country-pack-summary'] as const,
  countryPacks: (params?: CountryPackListParams) =>
    [...globalPayrollKeys.all, 'country-packs', params ?? {}] as const,
  countryPack: (id: string) => [...globalPayrollKeys.all, 'country-pack', id] as const,
  templateSummary: () => [...globalPayrollKeys.all, 'template-summary'] as const,
  templates: (params?: TemplateListParams) =>
    [...globalPayrollKeys.all, 'templates', params ?? {}] as const,
  template: (id: string) => [...globalPayrollKeys.all, 'template', id] as const,
  templateVersions: (id: string) => [...globalPayrollKeys.all, 'template-versions', id] as const,
  templateAssignments: (id: string) =>
    [...globalPayrollKeys.all, 'template-assignments', id] as const,
  configurationProfileSummary: () =>
    [...globalPayrollKeys.all, 'configuration-profile-summary'] as const,
  configurationProfiles: (params?: ConfigurationProfileListParams) =>
    [...globalPayrollKeys.all, 'configuration-profiles', params ?? {}] as const,
  configurationProfile: (id: string) =>
    [...globalPayrollKeys.all, 'configuration-profile', id] as const,
  componentSummary: () => [...globalPayrollKeys.all, 'component-summary'] as const,
  components: (params?: ComponentListParams) =>
    [...globalPayrollKeys.all, 'components', params ?? {}] as const,
  component: (id: string) => [...globalPayrollKeys.all, 'component', id] as const,
  componentVersions: (id: string) =>
    [...globalPayrollKeys.all, 'component-versions', id] as const,
  formulas: (params?: FormulaListParams) =>
    [...globalPayrollKeys.all, 'formulas', params ?? {}] as const,
  formula: (id: string) => [...globalPayrollKeys.all, 'formula', id] as const,
  formulaVariables: (countryCode?: string) =>
    [...globalPayrollKeys.all, 'formula-variables', countryCode ?? ''] as const,
  formulaFunctions: () => [...globalPayrollKeys.all, 'formula-functions'] as const,
  employeePayrollSetups: (params?: EmployeePayrollSetupListParams) =>
    [...globalPayrollKeys.all, 'employee-payroll-setup', params ?? {}] as const,
  employeePayrollSetup: (id: string) =>
    [...globalPayrollKeys.all, 'employee-payroll-setup', id] as const,
  employeePayrollSetupEmployees: (params?: {
    search?: string;
    legalEntityId?: string;
    organizationId?: string;
  }) =>
    [...globalPayrollKeys.all, 'employee-payroll-setup-employees', params ?? {}] as const,
  timeMastersMapping: (legalEntityId: string, profileId?: string) =>
    [...globalPayrollKeys.all, 'time-masters-mapping', legalEntityId, profileId ?? ''] as const,
  timeMastersMappingById: (id: string) =>
    [...globalPayrollKeys.all, 'time-masters-mapping-id', id] as const,
  timeMastersMappingDefaults: () =>
    [...globalPayrollKeys.all, 'time-masters-mapping-defaults'] as const,
  statutoryRuleSummary: () => [...globalPayrollKeys.all, 'statutory-rule-summary'] as const,
  statutoryRules: (params?: StatutoryRuleListParams) =>
    [...globalPayrollKeys.all, 'statutory-rules', params ?? {}] as const,
  statutoryRule: (id: string) => [...globalPayrollKeys.all, 'statutory-rule', id] as const,
  payrollPolicySummary: () => [...globalPayrollKeys.all, 'payroll-policy-summary'] as const,
  payrollPolicies: (params?: PayrollPolicyListParams) =>
    [...globalPayrollKeys.all, 'payroll-policies', params ?? {}] as const,
  payrollPolicy: (id: string) => [...globalPayrollKeys.all, 'payroll-policy', id] as const,
  salaryStructureSummary: () => [...globalPayrollKeys.all, 'salary-structure-summary'] as const,
  salaryStructures: (params?: SalaryStructureListParams) =>
    [...globalPayrollKeys.all, 'salary-structures', params ?? {}] as const,
  salaryStructure: (id: string) => [...globalPayrollKeys.all, 'salary-structure', id] as const,
  calculationEngineVersion: () =>
    [...globalPayrollKeys.all, 'calculation-engine-version'] as const,
  calculationResult: (id: string) =>
    [...globalPayrollKeys.all, 'calculation-result', id] as const,
  runs: (params?: PayrollRunListParams) =>
    [...globalPayrollKeys.all, 'runs', params ?? {}] as const,
  run: (id: string) => [...globalPayrollKeys.all, 'run', id] as const,
  payslips: (params?: PayslipListParams) =>
    [...globalPayrollKeys.all, 'payslips', params ?? {}] as const,
  payslip: (id: string) => [...globalPayrollKeys.all, 'payslip', id] as const,
  reportRegister: (runId: string) =>
    [...globalPayrollKeys.all, 'report-register', runId] as const,
  reportVariance: (runId: string) =>
    [...globalPayrollKeys.all, 'report-variance', runId] as const,
  reportAudit: (runId?: string) =>
    [...globalPayrollKeys.all, 'report-audit', runId ?? ''] as const,
  reportTraces: (params?: CalculationTraceParams) =>
    [...globalPayrollKeys.all, 'report-traces', params ?? {}] as const,
  demoPackages: () => [...globalPayrollKeys.all, 'demo-packages'] as const,
  demoPackageInstallations: () =>
    [...globalPayrollKeys.all, 'demo-package-installations'] as const,
  payslipTemplates: (params?: PayslipTemplateListParams) =>
    [...globalPayrollKeys.all, 'payslip-templates', params ?? {}] as const,
  payslipTemplate: (id: string) =>
    [...globalPayrollKeys.all, 'payslip-template', id] as const,
  payslipTemplateVersions: (id: string) =>
    [...globalPayrollKeys.all, 'payslip-template-versions', id] as const,
  payslipTemplateBindings: (configurationProfileId?: string, countryCode?: string) =>
    [
      ...globalPayrollKeys.all,
      'payslip-template-bindings',
      configurationProfileId ?? '',
      countryCode ?? '',
    ] as const,
};

export const globalPayrollApi = {
  getDashboard: () => apiGet<GlobalPayrollDashboard>('/global-payroll/dashboard'),
  getOrganizationSummary: () =>
    apiGet<GlobalPayrollOrganizationSummary>('/global-payroll/organizations/summary'),
  listOrganizations: (params?: OrganizationListParams) =>
    apiGet<GlobalPayrollOrganization[]>('/global-payroll/organizations', { params }),
  getOrganization: (id: string) =>
    apiGet<GlobalPayrollOrganizationDetail>(`/global-payroll/organizations/${id}`),
  createOrganization: (payload: SaveGlobalPayrollOrganization) =>
    apiPost<GlobalPayrollOrganizationDetail>('/global-payroll/organizations', payload),
  updateOrganization: (id: string, payload: SaveGlobalPayrollOrganization) =>
    apiPut<GlobalPayrollOrganizationDetail>(`/global-payroll/organizations/${id}`, {
      ...payload,
      id,
    }),
  listOrganizationLegalEntities: (id: string) =>
    apiGet<GlobalPayrollLegalEntityListItem[]>(
      `/global-payroll/organizations/${id}/legal-entities`,
    ),
  listLegalEntities: (params?: LegalEntityListParams) =>
    apiGet<GlobalPayrollLegalEntityListItem[]>('/global-payroll/legal-entities', { params }),
  getLegalEntity: (id: string) =>
    apiGet<GlobalPayrollLegalEntityDetail>(`/global-payroll/legal-entities/${id}`),
  createLegalEntity: (payload: SaveGlobalPayrollLegalEntity) =>
    apiPost<GlobalPayrollLegalEntityDetail>('/global-payroll/legal-entities', payload),
  updateLegalEntity: (id: string, payload: SaveGlobalPayrollLegalEntity) =>
    apiPut<GlobalPayrollLegalEntityDetail>(`/global-payroll/legal-entities/${id}`, {
      ...payload,
      id,
    }),
  getConfigurationReadiness: (id: string) =>
    apiGet<GlobalPayrollConfigurationReadiness>(
      `/global-payroll/legal-entities/${id}/configuration-readiness`,
    ),
  listCountries: () => apiGet<GlobalPayrollCountryOption[]>('/global-payroll/countries'),
  getCountryPackSummary: () =>
    apiGet<GlobalPayrollCountryPackSummary>('/global-payroll/country-packs/summary'),
  listCountryPacks: (params?: CountryPackListParams) =>
    apiGet<GlobalPayrollCountryPack[]>('/global-payroll/country-packs', { params }),
  getCountryPack: (id: string) =>
    apiGet<GlobalPayrollCountryPackDetail>(`/global-payroll/country-packs/${id}`),
  createCountryPack: (payload: SaveGlobalPayrollCountryPack) =>
    apiPost<GlobalPayrollCountryPackDetail>('/global-payroll/country-packs', payload),
  updateCountryPack: (id: string, payload: SaveGlobalPayrollCountryPack) =>
    apiPut<GlobalPayrollCountryPackDetail>(`/global-payroll/country-packs/${id}`, {
      ...payload,
      id,
    }),
  listCountryPackVersions: (id: string) =>
    apiGet<GlobalPayrollCountryPackVersion[]>(`/global-payroll/country-packs/${id}/versions`),
  createCountryPackVersion: (id: string, payload: CreateCountryPackVersion) =>
    apiPost<GlobalPayrollCountryPackVersion>(
      `/global-payroll/country-packs/${id}/versions`,
      payload,
    ),
  validateCountryPack: (id: string, payload?: CountryPackLifecycleAction) =>
    apiPost<GlobalPayrollCountryPackDetail>(
      `/global-payroll/country-packs/${id}/validate`,
      payload ?? {},
    ),
  approveCountryPack: (id: string, payload?: CountryPackLifecycleAction) =>
    apiPost<GlobalPayrollCountryPackDetail>(
      `/global-payroll/country-packs/${id}/approve`,
      payload ?? {},
    ),
  publishCountryPack: (id: string, payload?: CountryPackLifecycleAction) =>
    apiPost<GlobalPayrollCountryPackDetail>(
      `/global-payroll/country-packs/${id}/publish`,
      payload ?? {},
    ),
  listCountryPackLegalEntities: (id: string) =>
    apiGet<GlobalPayrollLegalEntityListItem[]>(
      `/global-payroll/country-packs/${id}/legal-entities`,
    ),
  assignCountryPack: (id: string, payload: AssignCountryPack) =>
    apiPost<GlobalPayrollCountryPackDetail>(
      `/global-payroll/country-packs/${id}/assign`,
      payload,
    ),
  getCountryPackEmployeeFieldSchema: (id: string, versionId?: string) =>
    apiGet<GlobalPayrollEmployeeFieldDefinition[]>(
      `/global-payroll/country-packs/${id}/employee-field-schema`,
      { params: versionId ? { versionId } : undefined },
    ),
  saveCountryPackEmployeeFieldSchema: (id: string, payload: SaveCountryPackEmployeeFieldSchema) =>
    apiPut<GlobalPayrollCountryPackVersion>(
      `/global-payroll/country-packs/${id}/employee-field-schema`,
      payload,
    ),
  getTemplateSummary: () =>
    apiGet<GlobalPayrollTemplateSummary>('/global-payroll/configuration-templates/summary'),
  listTemplates: (params?: TemplateListParams) =>
    apiGet<GlobalPayrollTemplateListItem[]>('/global-payroll/configuration-templates', { params }),
  getTemplate: (id: string) =>
    apiGet<GlobalPayrollTemplateDetail>(`/global-payroll/configuration-templates/${id}`),
  createTemplate: (payload: SaveGlobalPayrollConfigurationTemplate) =>
    apiPost<GlobalPayrollTemplateDetail>('/global-payroll/configuration-templates', payload),
  updateTemplate: (id: string, payload: SaveGlobalPayrollConfigurationTemplate) =>
    apiPut<GlobalPayrollTemplateDetail>(`/global-payroll/configuration-templates/${id}`, {
      ...payload,
      id,
    }),
  duplicateTemplate: (id: string) =>
    apiPost<GlobalPayrollTemplateDetail>(
      `/global-payroll/configuration-templates/${id}/duplicate`,
      {},
    ),
  listTemplateVersions: (id: string) =>
    apiGet<GlobalPayrollTemplateVersion[]>(
      `/global-payroll/configuration-templates/${id}/versions`,
    ),
  createTemplateVersion: (id: string, payload: CreateTemplateVersion) =>
    apiPost<GlobalPayrollTemplateVersion>(
      `/global-payroll/configuration-templates/${id}/versions`,
      payload,
    ),
  getTemplateConfiguration: (id: string) =>
    apiGet<GlobalPayrollTemplateDetail>(
      `/global-payroll/configuration-templates/${id}/configuration`,
    ),
  saveTemplateConfiguration: (id: string, payload: SaveTemplateConfiguration) =>
    apiPut<GlobalPayrollTemplateDetail>(
      `/global-payroll/configuration-templates/${id}/configuration`,
      payload,
    ),
  validateTemplate: (id: string, payload?: TemplateLifecycleAction) =>
    apiPost<GlobalPayrollTemplateValidation>(
      `/global-payroll/configuration-templates/${id}/validate`,
      payload ?? {},
    ),
  approveTemplate: (id: string, payload?: TemplateLifecycleAction) =>
    apiPost<GlobalPayrollTemplateDetail>(
      `/global-payroll/configuration-templates/${id}/approve`,
      payload ?? {},
    ),
  publishTemplate: (id: string, payload?: TemplateLifecycleAction) =>
    apiPost<GlobalPayrollTemplateDetail>(
      `/global-payroll/configuration-templates/${id}/publish`,
      payload ?? {},
    ),
  archiveTemplate: (id: string, payload?: TemplateLifecycleAction) =>
    apiPost<GlobalPayrollTemplateDetail>(
      `/global-payroll/configuration-templates/${id}/archive`,
      payload ?? {},
    ),
  listTemplateAssignments: (id: string) =>
    apiGet<GlobalPayrollLegalEntityListItem[]>(
      `/global-payroll/configuration-templates/${id}/assignments`,
    ),
  assignTemplate: (id: string, payload: AssignTemplate) =>
    apiPost<GlobalPayrollTemplateDetail>(
      `/global-payroll/configuration-templates/${id}/assign`,
      payload,
    ),
  getConfigurationProfileSummary: () =>
    apiGet<GlobalPayrollConfigurationProfileSummary>(
      '/global-payroll/configuration-profiles/summary',
    ),
  listConfigurationProfiles: (params?: ConfigurationProfileListParams) =>
    apiGet<GlobalPayrollConfigurationProfileListItem[]>(
      '/global-payroll/configuration-profiles',
      { params },
    ),
  getConfigurationProfile: (id: string) =>
    apiGet<GlobalPayrollConfigurationProfileDetail>(
      `/global-payroll/configuration-profiles/${id}`,
    ),
  resolveConfigurationProfile: (payload: ResolveGlobalPayrollConfigurationProfile) =>
    apiPost<GlobalPayrollConfigurationProfileDetail | null>(
      '/global-payroll/configuration-profiles/resolve',
      payload,
    ),
  createConfigurationProfile: (payload: SaveGlobalPayrollConfigurationProfile) =>
    apiPost<GlobalPayrollConfigurationProfileDetail>(
      '/global-payroll/configuration-profiles',
      payload,
    ),
  updateConfigurationProfile: (id: string, payload: SaveGlobalPayrollConfigurationProfile) =>
    apiPut<GlobalPayrollConfigurationProfileDetail>(
      `/global-payroll/configuration-profiles/${id}`,
      { ...payload, id },
    ),
  validateConfigurationProfile: (id: string, payload?: ConfigurationProfileLifecycleAction) =>
    apiPost<GlobalPayrollConfigurationProfileValidation>(
      `/global-payroll/configuration-profiles/${id}/validate`,
      payload ?? {},
    ),
  publishConfigurationProfile: (id: string, payload?: ConfigurationProfileLifecycleAction) =>
    apiPost<GlobalPayrollConfigurationProfileDetail>(
      `/global-payroll/configuration-profiles/${id}/publish`,
      payload ?? {},
    ),
  getComponentSummary: () =>
    apiGet<GlobalPayrollComponentSummary>('/global-payroll/components/summary'),
  listComponents: (params?: ComponentListParams) =>
    apiGet<GlobalPayrollComponentListItem[]>('/global-payroll/components', {
      params,
      // Remote uatHRMS GP lists can exceed the default 30s axios timeout.
      timeout: 90_000,
    }),
  getComponent: (id: string) =>
    apiGet<GlobalPayrollComponentDetail>(`/global-payroll/components/${id}`),
  createComponent: (payload: SaveGlobalPayrollComponent) =>
    apiPost<GlobalPayrollComponentDetail>('/global-payroll/components', payload),
  seedUaeComponents: () =>
    apiPost<{
      createdCount: number;
      skippedCount: number;
      totalInCatalog: number;
      createdCodes: string[];
    }>('/global-payroll/components/seed-uae', {}),
  updateComponent: (id: string, payload: SaveGlobalPayrollComponent) =>
    apiPut<GlobalPayrollComponentDetail>(`/global-payroll/components/${id}`, {
      ...payload,
      id,
    }),
  duplicateComponent: (id: string) =>
    apiPost<GlobalPayrollComponentDetail>(`/global-payroll/components/${id}/duplicate`, {}),
  activateComponent: (id: string) =>
    apiPost<GlobalPayrollComponentDetail>(`/global-payroll/components/${id}/activate`, {}),
  deactivateComponent: (id: string) =>
    apiPost<GlobalPayrollComponentDetail>(`/global-payroll/components/${id}/deactivate`, {}),
  listComponentVersions: (id: string) =>
    apiGet<GlobalPayrollComponentVersion[]>(`/global-payroll/components/${id}/versions`),
  createComponentVersion: (id: string, payload: CreateComponentVersion) =>
    apiPost<GlobalPayrollComponentVersion>(`/global-payroll/components/${id}/versions`, payload),
  listFormulas: (params?: FormulaListParams) =>
    apiGet<GlobalPayrollFormulaListItem[]>('/global-payroll/formulas', { params }),
  getFormula: (id: string) =>
    apiGet<GlobalPayrollFormulaDetail>(`/global-payroll/formulas/${id}`),
  createFormula: (payload: SaveGlobalPayrollFormula) =>
    apiPost<GlobalPayrollFormulaDetail>('/global-payroll/formulas', payload),
  seedUaeFormulas: () =>
    apiPost<{
      formulasCreated: number;
      formulasSkipped: number;
      statutoryCreated: number;
      statutorySkipped: number;
      createdFormulaCodes: string[];
      createdStatutoryCodes: string[];
    }>('/global-payroll/formulas/seed-uae', {}),
  updateFormula: (id: string, payload: SaveGlobalPayrollFormula) =>
    apiPut<GlobalPayrollFormulaDetail>(`/global-payroll/formulas/${id}`, { ...payload, id }),
  listFormulaVersions: (id: string) =>
    apiGet<GlobalPayrollFormulaVersion[]>(`/global-payroll/formulas/${id}/versions`),
  createFormulaVersion: (id: string, payload: CreateFormulaVersion) =>
    apiPost<GlobalPayrollFormulaVersion>(`/global-payroll/formulas/${id}/versions`, payload),
  validateFormula: (payload: ValidateFormulaPayload) =>
    apiPost<GlobalPayrollFormulaValidation>('/global-payroll/formulas/validate', payload),
  publishFormula: (id: string) =>
    apiPost<GlobalPayrollFormulaDetail>(`/global-payroll/formulas/${id}/publish`, {}),
  testRunFormula: (payload: FormulaTestRunPayload) =>
    apiPost<FormulaTestRunResult>('/global-payroll/formulas/test-run', payload),
  listFormulaVariables: (countryCode?: string) =>
    apiGet<GlobalPayrollFormulaVariable[]>('/global-payroll/formulas/variables', {
      params: countryCode ? { countryCode } : undefined,
    }),
  listFormulaFunctions: () =>
    apiGet<GlobalPayrollFormulaFunction[]>('/global-payroll/formulas/functions'),

  getEmployeePayrollSetupSummary: (params?: { legalEntityId?: string; organizationId?: string }) =>
    apiGet<GlobalPayrollEmployeePayrollSetupSummary>(
      '/global-payroll/employee-payroll-setup/summary',
      { params },
    ),
  listEmployeePayrollSetups: (params?: EmployeePayrollSetupListParams) =>
    apiGet<GlobalPayrollEmployeePayrollSetupListItem[]>('/global-payroll/employee-payroll-setup', {
      params,
    }),
  getEmployeePayrollSetup: (id: string) =>
    apiGet<GlobalPayrollEmployeePayrollSetupDetail>(`/global-payroll/employee-payroll-setup/${id}`),
  listEmployeePayrollSetupEmployees: (params?: {
    search?: string;
    legalEntityId?: string;
    organizationId?: string;
  }) =>
    apiGet<GlobalPayrollEmployeeOption[]>('/global-payroll/employee-payroll-setup/employees', {
      params: {
        search: params?.search || undefined,
        legalEntityId: params?.legalEntityId || undefined,
        organizationId: params?.organizationId || undefined,
      },
    }),
  previewEmployeeSalary: (payload: {
    salaryStructureId: string;
    grossSalary: number;
    countryCode?: string;
    overrides?: Record<string, number>;
    employeeId?: string;
  }) =>
    apiPost<{
      currencyCode: string;
      grossSalary: number;
      totalEarnings: number;
      totalDeductions: number;
      netPay: number;
      earningsMatchGross: boolean;
      lines: Array<{
        code: string;
        name: string;
        componentType: string;
        amount: number;
        isManualOverride: boolean;
        note?: string | null;
      }>;
    }>('/global-payroll/employee-payroll-setup/preview', payload),
  createEmployeePayrollSetup: (payload: SaveGlobalPayrollEmployeePayrollSetup) =>
    apiPost<GlobalPayrollEmployeePayrollSetupDetail>(
      '/global-payroll/employee-payroll-setup',
      payload,
    ),
  updateEmployeePayrollSetup: (id: string, payload: SaveGlobalPayrollEmployeePayrollSetup) =>
    apiPut<GlobalPayrollEmployeePayrollSetupDetail>(
      `/global-payroll/employee-payroll-setup/${id}`,
      { ...payload, id },
    ),
  bulkAssignEmployeePayrollSetup: (payload: BulkAssignEmployeePayrollSetup) =>
    apiPost<BulkAssignEmployeePayrollSetupResult>(
      '/global-payroll/employee-payroll-setup/bulk-assign',
      payload,
    ),
  reviseEmployeePayrollSetup: (id: string, payload: ReviseEmployeePayrollSetup) =>
    apiPost<GlobalPayrollEmployeePayrollSetupDetail>(
      `/global-payroll/employee-payroll-setup/${id}/revise`,
      payload,
    ),
  validateEmployeePayrollSetup: (id: string) =>
    apiPost<GlobalPayrollPayrollReadiness>(
      `/global-payroll/employee-payroll-setup/${id}/validate`,
      {},
    ),
  revealEmployeePayrollPayment: (id: string) =>
    apiPost<GlobalPayrollPaymentReveal>(
      `/global-payroll/employee-payroll-setup/${id}/payment/reveal`,
      {},
    ),
  getEmployeePayrollFieldSchema: (countryCode: string, configurationProfileId?: string) =>
    apiGet<GlobalPayrollEmployeeFieldDefinition[]>(
      '/global-payroll/employee-payroll-setup/field-schema',
      {
        params: {
          countryCode,
          configurationProfileId: configurationProfileId || undefined,
        },
      },
    ),
  resolveEmployeePayrollConfigurationProfile: (configurationProfileId: string) =>
    apiGet<GlobalPayrollResolvedProfileBindings>(
      `/global-payroll/employee-payroll-setup/resolve-profile/${configurationProfileId}`,
    ),
  downloadEmployeePayrollImportTemplate: (countryCode: string, configurationProfileId?: string) =>
    apiDownload(
      `/global-payroll/employee-payroll-setup/import/template?countryCode=${encodeURIComponent(countryCode)}${
        configurationProfileId
          ? `&configurationProfileId=${encodeURIComponent(configurationProfileId)}`
          : ''
      }`,
      `employee-payroll-import-${countryCode}.xlsx`,
    ),
  previewEmployeePayrollImport: (payload: {
    file: File;
    organizationId: string;
    legalEntityId: string;
    configurationProfileId?: string;
    countryCode: string;
  }) => {
    const form = new FormData();
    form.append('file', payload.file);
    const qs = new URLSearchParams({
      organizationId: payload.organizationId,
      legalEntityId: payload.legalEntityId,
      countryCode: payload.countryCode,
    });
    if (payload.configurationProfileId) {
      qs.set('configurationProfileId', payload.configurationProfileId);
    }
    return apiPostForm<GlobalPayrollEmployeeImportBatch>(
      `/global-payroll/employee-payroll-setup/import/preview?${qs.toString()}`,
      form,
    );
  },
  confirmEmployeePayrollImport: (batchId: string) =>
    apiPost<GlobalPayrollEmployeeImportBatch>(
      '/global-payroll/employee-payroll-setup/import/confirm',
      { batchId },
    ),
  listEmployeePayrollImportHistory: () =>
    apiGet<GlobalPayrollEmployeeImportBatch[]>(
      '/global-payroll/employee-payroll-setup/import/history',
    ),

  getTimeMastersMappingDefaults: () =>
    apiGet<TimeMastersFieldMap>('/global-payroll/time-masters-mapping/defaults'),
  getTimeMastersMappingForLegalEntity: (legalEntityId: string, profileId?: string) =>
    apiGet<GlobalPayrollTimeMastersMapping | null>('/global-payroll/time-masters-mapping', {
      params: { legalEntityId, profileId },
    }),
  getTimeMastersMapping: (id: string) =>
    apiGet<GlobalPayrollTimeMastersMapping>(`/global-payroll/time-masters-mapping/${id}`),
  saveTimeMastersMapping: (payload: SaveGlobalPayrollTimeMastersMapping) =>
    payload.id
      ? apiPut<GlobalPayrollTimeMastersMapping>(
          `/global-payroll/time-masters-mapping/${payload.id}`,
          payload,
        )
      : apiPost<GlobalPayrollTimeMastersMapping>('/global-payroll/time-masters-mapping', payload),

  getStatutoryRuleSummary: () =>
    apiGet<GlobalPayrollStatutoryRuleSummary>('/global-payroll/statutory-rules/summary'),
  listStatutoryRules: (params?: StatutoryRuleListParams) =>
    apiGet<GlobalPayrollStatutoryRuleListItem[]>('/global-payroll/statutory-rules', {
      params,
      timeout: 90_000,
    }),
  getStatutoryRule: (id: string) =>
    apiGet<GlobalPayrollStatutoryRuleDetail>(`/global-payroll/statutory-rules/${id}`),
  createStatutoryRule: (payload: SaveGlobalPayrollStatutoryRule) =>
    apiPost<GlobalPayrollStatutoryRuleDetail>('/global-payroll/statutory-rules', payload),
  updateStatutoryRule: (id: string, payload: SaveGlobalPayrollStatutoryRule) =>
    apiPut<GlobalPayrollStatutoryRuleDetail>(`/global-payroll/statutory-rules/${id}`, {
      ...payload,
      id,
    }),
  listStatutoryRuleVersions: (id: string) =>
    apiGet<GlobalPayrollStatutoryRuleVersion[]>(`/global-payroll/statutory-rules/${id}/versions`),
  createStatutoryRuleVersion: (id: string, payload: CreateStatutoryRuleVersion) =>
    apiPost<GlobalPayrollStatutoryRuleVersion>(
      `/global-payroll/statutory-rules/${id}/versions`,
      payload,
    ),
  validateStatutoryRule: (payload: ValidateStatutoryRulePayload) =>
    apiPost<GlobalPayrollStatutoryRuleValidation>('/global-payroll/statutory-rules/validate', payload),
  publishStatutoryRule: (id: string) =>
    apiPost<GlobalPayrollStatutoryRuleDetail>(`/global-payroll/statutory-rules/${id}/publish`, {}),
  simulateStatutoryRule: (payload: SimulateStatutoryRulePayload) =>
    apiPost<GlobalPayrollStatutoryRuleSimulation>(
      '/global-payroll/statutory-rules/simulate',
      payload,
    ),

  getPayrollPolicySummary: () =>
    apiGet<GlobalPayrollPolicySummary>('/global-payroll/payroll-policies/summary'),
  listPayrollPolicies: (params?: PayrollPolicyListParams) =>
    apiGet<GlobalPayrollPolicyListItem[]>('/global-payroll/payroll-policies', { params }),
  getPayrollPolicy: (id: string) =>
    apiGet<GlobalPayrollPolicyDetail>(`/global-payroll/payroll-policies/${id}`),
  createPayrollPolicy: (payload: SaveGlobalPayrollPolicy) =>
    apiPost<GlobalPayrollPolicyDetail>('/global-payroll/payroll-policies', payload),
  updatePayrollPolicy: (id: string, payload: SaveGlobalPayrollPolicy) =>
    apiPut<GlobalPayrollPolicyDetail>(`/global-payroll/payroll-policies/${id}`, {
      ...payload,
      id,
    }),
  listPayrollPolicyVersions: (id: string) =>
    apiGet<GlobalPayrollPolicyVersion[]>(`/global-payroll/payroll-policies/${id}/versions`),
  createPayrollPolicyVersion: (id: string, payload: CreatePayrollPolicyVersion) =>
    apiPost<GlobalPayrollPolicyVersion>(`/global-payroll/payroll-policies/${id}/versions`, payload),
  validatePayrollPolicy: (payload: ValidatePayrollPolicyPayload) =>
    apiPost<GlobalPayrollPolicyValidation>('/global-payroll/payroll-policies/validate', payload),
  publishPayrollPolicy: (id: string) =>
    apiPost<GlobalPayrollPolicyDetail>(`/global-payroll/payroll-policies/${id}/publish`, {}),

  getSalaryStructureSummary: () =>
    apiGet<GlobalPayrollSalaryStructureSummary>('/global-payroll/salary-structures/summary'),
  listSalaryStructures: (params?: SalaryStructureListParams) =>
    apiGet<GlobalPayrollSalaryStructureListItem[]>('/global-payroll/salary-structures', {
      params,
      timeout: 90_000,
    }),
  getSalaryStructure: (id: string) =>
    apiGet<GlobalPayrollSalaryStructureDetail>(`/global-payroll/salary-structures/${id}`, {
      timeout: 120_000,
    }),
  createSalaryStructure: (payload: SaveGlobalPayrollSalaryStructure) =>
    apiPost<GlobalPayrollSalaryStructureDetail>('/global-payroll/salary-structures', payload, {
      timeout: 120_000,
    }),
  updateSalaryStructure: (id: string, payload: SaveGlobalPayrollSalaryStructure) =>
    apiPut<GlobalPayrollSalaryStructureDetail>(
      `/global-payroll/salary-structures/${id}`,
      {
        ...payload,
        id,
      },
      { timeout: 120_000 },
    ),
  listSalaryStructureVersions: (id: string) =>
    apiGet<GlobalPayrollSalaryStructureVersion[]>(
      `/global-payroll/salary-structures/${id}/versions`,
    ),
  createSalaryStructureVersion: (id: string, payload: CreateSalaryStructureVersion) =>
    apiPost<GlobalPayrollSalaryStructureVersion>(
      `/global-payroll/salary-structures/${id}/versions`,
      payload,
    ),
  validateSalaryStructure: (payload: ValidateSalaryStructurePayload) =>
    apiPost<GlobalPayrollSalaryStructureValidation>(
      '/global-payroll/salary-structures/validate',
      payload,
    ),
  publishSalaryStructure: (id: string) =>
    apiPost<GlobalPayrollSalaryStructureDetail>(
      `/global-payroll/salary-structures/${id}/publish`,
      {},
      { timeout: 120_000 },
    ),
  simulateSalaryStructure: (payload: SimulateSalaryStructurePayload) =>
    apiPost<GlobalPayrollSalaryStructureSimulation>(
      '/global-payroll/salary-structures/simulate',
      payload,
      { timeout: 90_000 },
    ),
  retireSalaryStructure: (id: string) =>
    apiPost<GlobalPayrollSalaryStructureDetail>(
      `/global-payroll/salary-structures/${id}/retire`,
      {},
      { timeout: 90_000 },
    ),
  seedUaeSalaryStructures: () =>
    apiPost<SeedUaeSalaryStructuresResult>(
      '/global-payroll/salary-structures/seed-uae',
      {},
    ),

  getCalculationSettingsByProfile: (configurationProfileId: string) =>
    apiGet<GlobalPayrollCalculationSettingsDetail>(
      `/global-payroll/calculation-settings/by-profile/${configurationProfileId}`,
    ),
  getCalculationSettings: (id: string) =>
    apiGet<GlobalPayrollCalculationSettingsDetail>(`/global-payroll/calculation-settings/${id}`),
  saveCalculationSettings: (payload: SaveGlobalPayrollCalculationSettings) =>
    apiPut<GlobalPayrollCalculationSettingsDetail>('/global-payroll/calculation-settings', payload),
  createCalculationSettingsVersion: (id: string, payload: CreateCalculationSettingsVersion) =>
    apiPost<GlobalPayrollCalculationSettingsVersion>(
      `/global-payroll/calculation-settings/${id}/versions`,
      payload,
    ),
  listCalculationSettingsVersions: (id: string) =>
    apiGet<GlobalPayrollCalculationSettingsVersion[]>(
      `/global-payroll/calculation-settings/${id}/versions`,
    ),
  validateCalculationSettings: (id: string, payload?: CalculationSettingsLifecycleAction) =>
    apiPost<GlobalPayrollCalculationSettingsValidation>(
      `/global-payroll/calculation-settings/${id}/validate`,
      payload ?? {},
    ),
  publishCalculationSettings: (id: string, payload?: CalculationSettingsLifecycleAction) =>
    apiPost<GlobalPayrollCalculationSettingsDetail>(
      `/global-payroll/calculation-settings/${id}/publish`,
      payload ?? {},
    ),
  simulateCalculationSettings: (payload: SimulateCalculationSettings) =>
    apiPost<GlobalPayrollCalculationSettingsSimulation>(
      '/global-payroll/calculation-settings/simulate',
      payload,
    ),

  listPayslipTemplates: (params?: PayslipTemplateListParams) =>
    apiGet<GlobalPayrollPayslipTemplateListItem[]>('/global-payroll/payslip-templates', {
      params,
    }),
  getPayslipTemplate: (id: string) =>
    apiGet<GlobalPayrollPayslipTemplateDetail>(`/global-payroll/payslip-templates/${id}`),
  createPayslipTemplate: (payload: SaveGlobalPayrollPayslipTemplate) =>
    apiPost<GlobalPayrollPayslipTemplateDetail>('/global-payroll/payslip-templates', payload),
  savePayslipTemplate: (id: string, payload: SaveGlobalPayrollPayslipTemplate) =>
    apiPut<GlobalPayrollPayslipTemplateDetail>(`/global-payroll/payslip-templates/${id}`, payload),
  duplicatePayslipTemplate: (id: string) =>
    apiPost<GlobalPayrollPayslipTemplateDetail>(
      `/global-payroll/payslip-templates/${id}/duplicate`,
      {},
    ),
  listPayslipTemplateVersions: (id: string) =>
    apiGet<GlobalPayrollPayslipTemplateVersion[]>(
      `/global-payroll/payslip-templates/${id}/versions`,
    ),
  createPayslipTemplateVersion: (id: string, payload: CreatePayslipTemplateVersion) =>
    apiPost<GlobalPayrollPayslipTemplateVersion>(
      `/global-payroll/payslip-templates/${id}/versions`,
      payload,
    ),
  validatePayslipTemplate: (id: string, payload?: PayslipTemplateLifecycleAction) =>
    apiPost<GlobalPayrollPayslipTemplateValidation>(
      `/global-payroll/payslip-templates/${id}/validate`,
      payload ?? {},
    ),
  publishPayslipTemplate: (id: string, payload?: PayslipTemplateLifecycleAction) =>
    apiPost<GlobalPayrollPayslipTemplateDetail>(
      `/global-payroll/payslip-templates/${id}/publish`,
      payload ?? {},
    ),
  deactivatePayslipTemplate: (id: string, payload?: PayslipTemplateLifecycleAction) =>
    apiPost<GlobalPayrollPayslipTemplateDetail>(
      `/global-payroll/payslip-templates/${id}/deactivate`,
      payload ?? {},
    ),
  getPayslipTemplateBindings: (configurationProfileId?: string, countryCode?: string) =>
    apiGet<GlobalPayrollPayslipFieldBinding[]>('/global-payroll/payslip-templates/bindings', {
      params: { configurationProfileId, countryCode },
    }),
  previewPayslipTemplate: (id: string, payload: PreviewPayslipTemplate) =>
    apiPost<GlobalPayrollPayslipTemplatePreview>(
      `/global-payroll/payslip-templates/${id}/preview`,
      payload,
    ),
  previewPayslipTemplatePdf: async (id: string, payload: PreviewPayslipTemplate) => {
    const response = await http.post<Blob>(
      `/v1/global-payroll/payslip-templates/${id}/preview-pdf`,
      payload,
      { responseType: 'blob', timeout: 60_000 },
    );
    const blob = response.data;
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },
  resolvePayslipTemplate: (configurationProfileId: string) =>
    apiGet<GlobalPayrollPayslipTemplateDetail | null>(
      `/global-payroll/payslip-templates/resolve/${configurationProfileId}`,
    ),

  getCalculationEngineVersion: () =>
    apiGet<GlobalPayrollCalculationEngineInfo>('/global-payroll/calculations/engine-version'),
  previewCalculation: (payload: GlobalPayrollCalculationRequest) =>
    apiPost<GlobalPayrollCalculationBatchResult>(
      '/global-payroll/calculations/preview',
      payload,
    ),
  executeCalculation: (payload: GlobalPayrollCalculationRequest) =>
    apiPost<GlobalPayrollCalculationBatchResult>(
      '/global-payroll/calculations/execute',
      payload,
    ),
  getCalculationResult: (id: string) =>
    apiGet<GlobalPayrollCalculationResult>(`/global-payroll/calculations/${id}`),

  listPayrollRuns: (params?: PayrollRunListParams) =>
    apiGet<GlobalPayrollRunListItem[]>('/global-payroll/runs', { params }),
  getPayrollRunSummary: (legalEntityId?: string) =>
    apiGet<GlobalPayrollRunSummary>('/global-payroll/runs/summary', {
      params: { legalEntityId },
    }),
  listEligibleRunEmployees: (params: {
    legalEntityId: string;
    profileId?: string;
    payrollGroup?: string;
    search?: string;
  }) =>
    apiGet<GlobalPayrollEligibleEmployee[]>('/global-payroll/runs/eligible-employees', {
      params,
    }),
  getPayrollRun: (id: string) =>
    apiGet<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}`),
  createPayrollRun: (payload: CreateGlobalPayrollRun) =>
    apiPost<GlobalPayrollRunDetail>('/global-payroll/runs', payload),
  fetchRunAttendance: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/fetch-attendance`, {}),
  refreshRunAttendance: (id: string, revisionReason?: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/refresh-attendance`, {
      revisionReason,
    }),
  approveRunAttendance: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/approve-attendance`, {}),
  calculatePayrollRun: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/calculate`, {}),
  verifyPayrollRunHr: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/verify-hr`, {}),
  approvePayrollRunFinance: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/approve-finance`, {}),
  lockPayrollRun: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/lock`, {}),
  releasePayrollRun: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/release`, {}),
  reprocessPayrollRun: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/reprocess`, {}),
  updatePayrollRun: (
    id: string,
    payload: {
      name?: string;
      payrollGroup?: string;
      periodStart?: string;
      periodEnd?: string;
      payDate?: string;
      frequency?: string;
    },
  ) => apiPut<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}`, payload),
  deletePayrollRun: (id: string) =>
    apiDelete<{ deleted: boolean }>(`/global-payroll/runs/${id}`),
  sendBackPayrollRun: (id: string) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/send-back`, {}),
  updatePayrollRunLine: (
    runId: string,
    lineId: string,
    payload: {
      gross?: number;
      deductions?: number;
      net?: number;
      status?: string;
      remarks?: string | null;
    },
  ) => apiPut<GlobalPayrollRunDetail>(`/global-payroll/runs/${runId}/lines/${lineId}`, payload),
  exportPayrollRunSummary: async (id: string) => {
    const res = await apiClient.get(`/global-payroll/runs/${id}/export`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(res.data as Blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `global-payroll-run-${id.slice(0, 8)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  },
  setPayrollRunControlledAdjustment: (id: string, allowControlledAdjustment: boolean) =>
    apiPost<GlobalPayrollRunDetail>(`/global-payroll/runs/${id}/controlled-adjustment`, {
      allowControlledAdjustment,
    }),
  getPayrollRunExceptions: (id: string) =>
    apiGet<GlobalPayrollRunException[]>(`/global-payroll/runs/${id}/exceptions`),
  getPayrollRunPreChecklist: (id: string) =>
    apiGet<GlobalPayrollPrePayrollChecklist>(`/global-payroll/runs/${id}/pre-payroll-checklist`),
  getPayrollRunLineDetail: (runId: string, lineId: string) =>
    apiGet<GlobalPayrollRunLineDetail>(`/global-payroll/runs/${runId}/lines/${lineId}`),

  listPayslips: (params?: PayslipListParams) =>
    apiGet<GlobalPayrollPayslipListItem[]>('/global-payroll/payslips', { params }),
  getPayslip: (id: string) =>
    apiGet<GlobalPayrollPayslipDetail>(`/global-payroll/payslips/${id}`),
  generatePayslips: (payload: GenerateGlobalPayrollPayslips) =>
    apiPost<GlobalPayrollPayslipListItem[]>('/global-payroll/payslips/generate', payload),
  releaseRunPayslips: (runId: string) =>
    apiPost<GlobalPayrollPayslipListItem[]>(`/global-payroll/payslips/release-run/${runId}`, {}),
  releasePayslip: (id: string) =>
    apiPost<GlobalPayrollPayslipDetail>(`/global-payroll/payslips/${id}/release`, {}),
  downloadPayslipPdf: (id: string) =>
    apiDownload(`/global-payroll/payslips/${id}/pdf`, `payslip-${id}.pdf`),

  getPayrollRegister: (runId: string) =>
    apiGet<GlobalPayrollRegister>('/global-payroll/reports/register', { params: { runId } }),
  exportPayrollRegister: (runId: string, format: 'xlsx' | 'csv' = 'xlsx') =>
    apiDownload(
      `/global-payroll/reports/register?runId=${encodeURIComponent(runId)}&format=${format}`,
      `payroll-register.${format}`,
    ),
  getPayrollVariance: (runId: string) =>
    apiGet<GlobalPayrollVarianceSummary>('/global-payroll/reports/variance', {
      params: { runId },
    }),
  getPayrollAuditTrail: (runId?: string, take = 100) =>
    apiGet<GlobalPayrollAuditTrailItem[]>('/global-payroll/reports/audit', {
      params: { runId, take },
    }),
  getCalculationTraces: (params?: CalculationTraceParams) =>
    apiGet<GlobalPayrollCalculationTraceItem[]>('/global-payroll/reports/traces', { params }),

  listDemoPackages: () =>
    apiGet<GlobalPayrollDemoPackageListItem[]>('/global-payroll/demo-packages'),
  previewDemoPackage: (payload: DemoPackagePreviewRequest) =>
    apiPost<DemoPackagePreviewResult>('/global-payroll/demo-packages/preview', payload),
  installDemoPackage: (payload: DemoPackageInstallRequest) =>
    apiPost<DemoPackageInstallResult>('/global-payroll/demo-packages/install', payload),
  listDemoPackageInstallations: () =>
    apiGet<DemoPackageInstallationListItem[]>('/global-payroll/demo-packages/installations'),
  previewIndiaConfigurationMapping: () =>
    apiGet<IndiaConfigurationMapPreviewResult>('/global-payroll/india-mapping/preview'),
  applyIndiaConfigurationMapping: (payload?: IndiaConfigurationMapRequest) =>
    apiPost<IndiaConfigurationMapResult>('/global-payroll/india-mapping/apply', payload ?? {}),
  previewUaeConfigurationMapping: () =>
    apiGet<UaeConfigurationMapPreviewResult>('/global-payroll/uae-mapping/preview'),
  applyUaeConfigurationMapping: (payload?: UaeConfigurationMapRequest) =>
    apiPost<UaeConfigurationMapResult>('/global-payroll/uae-mapping/apply', payload ?? {}),
};

export type GlobalPayrollEmployeePayrollSetupSummary = {
  totalEmployees: number;
  configuredCount: number;
  pendingCount: number;
  invalidCount: number;
  missingSalaryCount: number;
  missingStatutoryCount: number;
  attendanceIssuesCount: number;
};

export type GlobalPayrollPrePayrollChecklistItem = {
  key: string;
  label: string;
  status: 'pass' | 'warning' | 'fail';
  blocking: boolean;
  detail: string;
  navigateTo?: string | null;
};

export type GlobalPayrollPrePayrollChecklist = {
  runId: string;
  readyToProcess: boolean;
  blockingFailures: number;
  warnings: number;
  checks: GlobalPayrollPrePayrollChecklistItem[];
};
