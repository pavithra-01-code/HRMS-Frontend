import { apiGet, apiPost, apiPut } from '@/services/hrms/client';

export type GlobalTaxRoute = {
  engineVersion: string;
  countryCode: string;
  legalFrameworkVersion: string;
  taxPeriodCode: string;
  ruleSetRevision: string;
  activationStatus: string;
  usesLegacyIndiaTds: boolean;
  reason: string;
};

export type TaxProgram = {
  publicId?: string;
  countryCode: string;
  programCode: string;
  name: string;
  programKind: string;
  strategyCode: string;
  isImplemented: boolean;
  isActive: boolean;
  sourceUrl?: string | null;
  legalReference?: string | null;
};

export type TaxCountry = { publicId: string; countryCode: string; name: string; isActive: boolean };
export type TaxJurisdiction = {
  publicId: string;
  countryCode: string;
  jurisdictionCode: string;
  name: string;
  levelCode: string;
  isSupported: boolean;
  supportNotes?: string | null;
};
export type TaxPeriod = {
  publicId: string;
  countryCode: string;
  periodCode: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
};
export type TaxFramework = {
  publicId: string;
  countryCode: string;
  frameworkCode: string;
  versionCode: string;
  legalReference?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  approvalStatus: string;
};
export type TaxBracket = {
  publicId?: string;
  sortOrder: number;
  fromInclusive: number;
  toInclusive?: number | null;
  ratePercent: number;
};
export type EarningTreatment = {
  publicId?: string;
  componentCode: string;
  treatmentCode: string;
  taxablePercent?: number | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
};
export type RuleSetSummary = {
  publicId: string;
  countryCode: string;
  programCode: string;
  ruleSetCode: string;
  name: string;
  versionCount: number;
  latestStatus?: string | null;
};
export type RuleSetVersion = {
  publicId: string;
  ruleSetPublicId: string;
  revisionCode: string;
  approvalStatus: string;
  isImmutable: boolean;
  effectiveFrom: string;
  effectiveTo?: string | null;
  currencyCode: string;
  sourceUrl?: string | null;
  legalReference?: string | null;
  notes?: string | null;
  periodPublicId?: string | null;
  periodCode?: string | null;
  frameworkPublicId?: string | null;
  frameworkLabel?: string | null;
  jurisdictionPublicId?: string | null;
  jurisdictionCode?: string | null;
  submittedBy?: number | null;
  approvedBy?: number | null;
  activatedBy?: number | null;
  brackets: TaxBracket[];
};
export type CompanyRegistration = {
  publicId: string;
  countryCode: string;
  programCode: string;
  registrationNumber: string;
  authorityName?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
};
export type CompanyTaxConfig = {
  publicId: string;
  countryCode: string;
  programCode: string;
  featureEnabled: boolean;
  configJson?: string | null;
};
export type ApprovalHistory = {
  publicId: string;
  subjectType: string;
  subjectPublicId: string;
  action: string;
  actorUserId?: number | null;
  notes?: string | null;
  createdDate: string;
};
export type SourceReference = {
  publicId: string;
  countryCode: string;
  programCode: string;
  title: string;
  sourceUrl: string;
  authorityName?: string | null;
  publicationDate?: string | null;
  legalReference?: string | null;
};
export type VersionCompare = {
  left: RuleSetVersion;
  right: RuleSetVersion;
  differences: string[];
};
export type SandboxResult = {
  taxableBase: number;
  annualTax: number;
  currencyCode: string;
  trace: string[];
  validationErrors: string[];
  usedDraftBracketsOnly: boolean;
  payrollImpact?: string;
  note?: string;
};

export const globalTaxKeys = {
  all: ['global-tax'] as const,
  route: ['global-tax', 'route'] as const,
  programs: ['global-tax', 'programs'] as const,
  countries: ['global-tax', 'countries'] as const,
  jurisdictions: (country?: string) => ['global-tax', 'jurisdictions', country ?? ''] as const,
  periods: (country?: string) => ['global-tax', 'periods', country ?? ''] as const,
  frameworks: (country?: string) => ['global-tax', 'frameworks', country ?? ''] as const,
  rulesets: ['global-tax', 'rulesets'] as const,
  versions: (ruleSetId: string) => ['global-tax', 'versions', ruleSetId] as const,
  version: (id: string) => ['global-tax', 'version', id] as const,
  treatments: (country: string, program: string) =>
    ['global-tax', 'treatments', country, program] as const,
  registrations: ['global-tax', 'registrations'] as const,
  configs: ['global-tax', 'company-configs'] as const,
  audit: (subject?: string) => ['global-tax', 'audit', subject ?? ''] as const,
  sources: (country?: string) => ['global-tax', 'sources', country ?? ''] as const,
};

const base = '/api/v1/global-tax';

export const globalTaxApi = {
  route: () => apiGet<GlobalTaxRoute>(`${base}/route`),
  programs: (countryCode?: string) =>
    apiGet<TaxProgram[]>(`${base}/programs`, { params: { countryCode } }),
  countries: () => apiGet<TaxCountry[]>(`${base}/countries`),
  jurisdictions: (countryCode?: string) =>
    apiGet<TaxJurisdiction[]>(`${base}/jurisdictions`, { params: { countryCode } }),
  upsertJurisdiction: (body: Record<string, unknown>) =>
    apiPost<TaxJurisdiction>(`${base}/jurisdictions`, body),
  periods: (countryCode?: string) =>
    apiGet<TaxPeriod[]>(`${base}/periods`, { params: { countryCode } }),
  upsertPeriod: (body: Record<string, unknown>) => apiPost<TaxPeriod>(`${base}/periods`, body),
  frameworks: (countryCode?: string) =>
    apiGet<TaxFramework[]>(`${base}/frameworks`, { params: { countryCode } }),
  upsertFramework: (body: Record<string, unknown>) =>
    apiPost<TaxFramework>(`${base}/frameworks`, body),
  sources: (countryCode?: string) =>
    apiGet<SourceReference[]>(`${base}/sources`, { params: { countryCode } }),
  upsertSource: (body: Record<string, unknown>) =>
    apiPost<SourceReference>(`${base}/sources`, body),
  rulesets: () => apiGet<RuleSetSummary[]>(`${base}/rulesets`),
  createRuleSet: (body: Record<string, unknown>) =>
    apiPost<RuleSetVersion>(`${base}/rulesets`, body),
  versions: (ruleSetPublicId: string) =>
    apiGet<RuleSetVersion[]>(`${base}/rulesets/${ruleSetPublicId}/versions`),
  version: (versionPublicId: string) =>
    apiGet<RuleSetVersion>(`${base}/versions/${versionPublicId}`),
  replaceBrackets: (versionPublicId: string, brackets: TaxBracket[]) =>
    apiPut<RuleSetVersion>(`${base}/versions/${versionPublicId}/brackets`, { brackets }),
  cloneVersion: (versionPublicId: string) =>
    apiPost<RuleSetVersion>(`${base}/versions/${versionPublicId}/clone`),
  validateVersion: (versionPublicId: string) =>
    apiPost<string[]>(`${base}/versions/${versionPublicId}/validate`),
  submit: (versionPublicId: string, notes?: string) =>
    apiPost<RuleSetVersion>(`${base}/versions/${versionPublicId}/submit`, { notes }),
  approve: (versionPublicId: string, notes?: string) =>
    apiPost<RuleSetVersion>(`${base}/versions/${versionPublicId}/approve`, { notes }),
  reject: (versionPublicId: string, notes?: string) =>
    apiPost<RuleSetVersion>(`${base}/versions/${versionPublicId}/reject`, { notes }),
  activate: (versionPublicId: string, notes?: string) =>
    apiPost<RuleSetVersion>(`${base}/versions/${versionPublicId}/activate`, { notes }),
  compare: (left: string, right: string) =>
    apiGet<VersionCompare>(`${base}/versions/compare`, { params: { left, right } }),
  earningTreatments: (countryCode: string, programCode: string) =>
    apiGet<EarningTreatment[]>(`${base}/earning-treatments`, { params: { countryCode, programCode } }),
  replaceEarningTreatments: (body: {
    countryCode: string;
    programCode: string;
    treatments: EarningTreatment[];
  }) => apiPut<EarningTreatment[]>(`${base}/earning-treatments`, body),
  registrations: () => apiGet<CompanyRegistration[]>(`${base}/registrations`),
  upsertRegistration: (body: Record<string, unknown>) =>
    apiPost<CompanyRegistration>(`${base}/registrations`, body),
  companyConfigs: () => apiGet<CompanyTaxConfig[]>(`${base}/company-configs`),
  adoptConfig: (body: Record<string, unknown>) =>
    apiPost<CompanyTaxConfig>(`${base}/company-configs/adopt`, body),
  audit: (subjectPublicId?: string) =>
    apiGet<ApprovalHistory[]>(`${base}/audit`, { params: { subjectPublicId } }),
  configSandbox: (body: Record<string, unknown>) =>
    apiPost<SandboxResult>(`${base}/config-sandbox`, body),

  // India V2 (Stage 2) — preview/shadow only; never posts payroll
  indiaLegalPeriod: (asOf?: string) =>
    apiGet<{
      paymentDate: string;
      taxPeriodCode: string;
      legalFrameworkCode: string;
      withholdingSection?: string | null;
      act2025InForceFrom: string;
      note: string;
    }>(`${base}/india/legal-period`, { params: { asOf } }),
  indiaPreview: (body: Record<string, unknown>) =>
    apiPost<IndiaTaxPreviewResult>(`${base}/india/preview`, body),
  indiaShadowCompare: (body: Record<string, unknown>) =>
    apiPost<IndiaShadowResult>(`${base}/india/shadow-compare`, body),
  indiaShadowList: (employeeId?: number) =>
    apiGet<IndiaShadowResult[]>(`${base}/india/shadow`, { params: { employeeId } }),
  indiaUpsertStatutory: (versionPublicId: string, regimes: Record<string, unknown>[]) =>
    apiPut<{ saved: number }>(`${base}/india/rulesets/${versionPublicId}/statutory-parameters`, regimes),
  indiaUpsertCategories: (versionPublicId: string, categories: Record<string, unknown>[]) =>
    apiPut<{ saved: number }>(`${base}/india/rulesets/${versionPublicId}/deduction-categories`, categories),
  indiaElection: (body: Record<string, unknown>) =>
    apiPost<Record<string, unknown>>(`${base}/india/elections`, body),
  indiaDeclaration: (body: Record<string, unknown>) =>
    apiPost<Record<string, unknown>>(`${base}/india/declarations`, body),
  indiaReviewDeclaration: (declarationPublicId: string, approve: boolean, notes?: string) =>
    apiPost<Record<string, unknown>>(`${base}/india/declarations/${declarationPublicId}/review`, {
      approve,
      notes,
    }),
  indiaPreviousEmployer: (body: Record<string, unknown>) =>
    apiPost<Record<string, unknown>>(`${base}/india/previous-employer`, body),

  // US FIT (Stage 3) — preview/W-4 only; never posts payroll; FICA/FUTA/state not included
  usSource: () =>
    apiGet<{
      publicationCode: string;
      publicationVersion: string;
      sourceUrl: string;
      pdfUrl: string;
      formW4Url: string;
      pub15Url: string;
      retrievedNote: string;
      adapterIsActive: boolean;
      adapterIsImplemented: boolean;
      scopeNote: string;
    }>(`${base}/us/source`),
  usSeed2026: () => apiPost<UsFitTableConfig>(`${base}/us/tables/seed-2026`, {}),
  usTables: (taxYear?: number) =>
    apiGet<UsFitTableConfig[]>(`${base}/us/tables`, { params: { taxYear } }),
  usApproveTableUat: (publicId: string) =>
    apiPost<{ approvedForUat: boolean; publicId: string }>(`${base}/us/tables/${publicId}/approve-uat`, {}),
  usUpsertW4: (body: Record<string, unknown>) => apiPost<UsFormW4Dto>(`${base}/us/w4`, body),
  usSubmitW4: (publicId: string, body: Record<string, unknown>) =>
    apiPost<UsFormW4Dto>(`${base}/us/w4/${publicId}/submit`, body),
  usListW4: (employeeId: number, taxYear?: number) =>
    apiGet<UsFormW4Dto[]>(`${base}/us/w4`, { params: { employeeId, taxYear } }),
  usPreview: (body: Record<string, unknown>) =>
    apiPost<UsFitCalculationResult>(`${base}/us/preview`, body),

  // Mauritius PAYE (Stage 4) — preview/EDF only; never posts payroll; CSG/NSF/HRDC not included
  muSource: () =>
    apiGet<{
      incomeYearCode: string;
      payeSourceUrl: string;
      edfFormUrl: string;
      fairShareUrl: string;
      payeGuideUrl: string;
      retrievedNote: string;
      adapterIsActive: boolean;
      adapterIsImplemented: boolean;
      scopeNote: string;
    }>(`${base}/mauritius/source`),
  muSeed202627: () => apiPost<MauritiusRuleConfig>(`${base}/mauritius/rules/seed-2026-27`, {}),
  muRules: (incomeYearCode?: string) =>
    apiGet<MauritiusRuleConfig[]>(`${base}/mauritius/rules`, { params: { incomeYearCode } }),
  muApproveRuleUat: (publicId: string) =>
    apiPost<{ approvedForUat: boolean; publicId: string }>(
      `${base}/mauritius/rules/${publicId}/approve-uat`,
      {},
    ),
  muUpsertEdf: (body: Record<string, unknown>) => apiPost<MauritiusEdfDto>(`${base}/mauritius/edf`, body),
  muSubmitEdf: (publicId: string, employeeCertified: boolean) =>
    apiPost<MauritiusEdfDto>(`${base}/mauritius/edf/${publicId}/submit`, { employeeCertified }),
  muListEdf: (employeeId: number, incomeYearCode?: string) =>
    apiGet<MauritiusEdfDto[]>(`${base}/mauritius/edf`, { params: { employeeId, incomeYearCode } }),
  muPreview: (body: Record<string, unknown>) =>
    apiPost<MauritiusPayeResult>(`${base}/mauritius/preview`, body),
  muReturnPreview: (body: Record<string, unknown>) =>
    apiPost<{
      publicId: string;
      incomeYearCode: string;
      returnYear: number;
      returnMonth: number;
      rowCount: number;
      csvPreview: string;
      validationNotes: string[];
      disclaimer: string;
    }>(`${base}/mauritius/return-preview`, body),

  // UAE statutory (Stage 5) — preview only; no PIT; adapters inactive
  uaeSource: () =>
    apiGet<{
      retrievedNote: string;
      taxationUrl: string;
      gpssaLaw57Url: string;
      gccOverviewUrl: string;
      eosBenefitsUrl: string;
      cabinet96Url: string;
      adapterIsActive: boolean;
      scopeNote: string;
    }>(`${base}/uae/source`),
  uaeSeedRules: () => apiPost<UaeRuleConfig[]>(`${base}/uae/rules/seed`, {}),
  uaeRules: () => apiGet<UaeRuleConfig[]>(`${base}/uae/rules`),
  uaeUpsertProfile: (body: Record<string, unknown>) =>
    apiPost<UaeEmployeeProfile>(`${base}/uae/profiles`, body),
  uaeApproveProfile: (publicId: string) =>
    apiPost<UaeEmployeeProfile>(`${base}/uae/profiles/${publicId}/approve`, {}),
  uaeListProfiles: (employeeId: number) =>
    apiGet<UaeEmployeeProfile[]>(`${base}/uae/profiles`, { params: { employeeId } }),
  uaePreview: (body: Record<string, unknown>) =>
    apiPost<UaeStatutoryResult>(`${base}/uae/preview`, body),
};

export type UaeRuleConfig = {
  publicId: string;
  configCode: string;
  authorityCode: string;
  approvalStatus: string;
  requiresLegalReview: boolean;
  sourceUrl: string;
  notes?: string | null;
};

export type UaeEmployeeProfile = {
  publicId: string;
  employeeId: number;
  emirateCode: string;
  jurisdictionCode: string;
  nationalityCode: string;
  employerSector: string;
  authorityCode: string;
  pensionCohort: string;
  firstInsuredDate?: string | null;
  registrationMasked?: string | null;
  gccHomeCountryCode?: string | null;
  endOfServiceRegime: string;
  isEmployerEnrolledInSavings: boolean;
  isEmployeeInSavingsScheme: boolean;
  employmentPattern: string;
  workingHoursFraction?: number | null;
  status: string;
};

export type UaeStatutoryResult = {
  programCode: string;
  methodCode: string;
  eligible: boolean;
  contributionSalaryOrBasicWage: number;
  employeeAmount: number;
  employerGrossAmount: number;
  governmentSupportAmount: number;
  employerNetCost: number;
  gratuityOrOtherAmount?: number | null;
  trace: string[];
  warnings: string[];
  validationErrors: string[];
  isBlocked: boolean;
  sourceUrl?: string | null;
};

export type MauritiusRuleConfig = {
  publicId: string;
  incomeYearCode: string;
  incomeYearStart: string;
  incomeYearEnd: string;
  sourceUrl: string;
  approvalStatus: string;
  requiresMraReview: boolean;
  monthlyExemptionThreshold: number;
  fairShareMonthlyEmolumentThreshold: number;
  bracketCount: number;
  notes?: string | null;
};

export type MauritiusEdfDto = {
  publicId: string;
  employeeId: number;
  incomeYearCode: string;
  isResident: boolean;
  isDesignatedEdfEmployer: boolean;
  nidMasked?: string | null;
  ncidMasked?: string | null;
  dependentCount: number;
  dependentDeductionAmount: number;
  totalReliefsClaimed: number;
  hasAnyClaim: boolean;
  status: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
};

export type MauritiusPayeResult = {
  incomeYearCode: string;
  ruleConfigPublicId: string;
  methodCode: string;
  isResident: boolean;
  edfValid: boolean;
  periodTaxableEmoluments: number;
  periodPrescribedBonus: number;
  periodDirectorFees: number;
  cumulativeEmoluments: number;
  monthsFromJulyInclusive: number;
  countsAsThirteenthMonth: boolean;
  monthlyReliefEntitlement: number;
  cumulativeReliefs: number;
  cumulativeChargeableIncome: number;
  cumulativeTaxLiability: number;
  priorCommittedPaye: number;
  periodPaye: number;
  periodFairShareWithholding: number;
  fairShareBaseEmoluments: number;
  trace: string[];
  warnings: string[];
  validationErrors: string[];
  isBlocked: boolean;
  isExemptPeriod: boolean;
};

export type UsFitTableConfig = {
  publicId: string;
  taxYear: number;
  publicationCode: string;
  publicationVersion: string;
  sourceUrl: string;
  approvalStatus: string;
  requiresIrsReview: boolean;
  standardDeductionMfj: number;
  standardDeductionOther: number;
  optionalFlatSupplementalRatePercent: number;
  mandatoryFlatSupplementalRatePercent: number;
  mandatoryFlatThresholdYtd?: number | null;
  scheduleCount: number;
  notes?: string | null;
};

export type UsFormW4Dto = {
  publicId: string;
  employeeId: number;
  taxYear: number;
  formVersion: string;
  filingStatus: string;
  multipleJobsStep2: boolean;
  step3CreditsAnnual: number;
  step4aOtherIncomeAnnual: number;
  step4bDeductionsAnnual: number;
  step4cExtraWithholdingPerPeriod: number;
  claimExemption: boolean;
  exemptionTaxYear?: number | null;
  isNonresidentAlien: boolean;
  ssnLast4Masked?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  status: string;
  employeeCertified: boolean;
  perjuryDeclarationAccepted: boolean;
  supersedesPublicId?: string | null;
  electronicProcessReviewFlag?: string;
};

export type UsFitCalculationResult = {
  taxYear: number;
  publicationVersion: string;
  tableSetPublicId: string;
  filingStatus: string;
  payFrequency: string;
  payPeriodsPerYear: number;
  periodFitTaxableWages: number;
  nraFitOnlyAddOn: number;
  annualizedWages: number;
  adjustedAnnualWage: number;
  tentativeAnnualWithholding: number;
  tentativePeriodWithholding: number;
  step3CreditPeriod: number;
  extraWithholding: number;
  periodWithholding: number;
  methodCode: string;
  trace: string[];
  warnings: string[];
  validationErrors: string[];
  isBlocked: boolean;
  isExempt: boolean;
};

export type IndiaTaxPreviewResult = {
  taxPeriodCode: string;
  legalFrameworkCode: string;
  withholdingSection?: string | null;
  taxRegimeCode: string;
  ruleSetVersionPublicId: string;
  ruleSetRevision: string;
  ruleSetApprovalStatus: string;
  periodTaxableEarnings: number;
  estimatedAnnualGrossTaxable: number;
  standardDeductionApplied: number;
  approvedDeductionsApplied: number;
  estimatedAnnualTaxableIncome: number;
  taxOnSlabs: number;
  rebateApplied: number;
  marginalReliefApplied: number;
  surchargeApplied: number;
  cessApplied: number;
  annualLiability: number;
  priorCommittedTds: number;
  remainingLiability: number;
  remainingPaymentsAfterCurrent: number;
  paymentsIncludingCurrent: number;
  periodWithholding: number;
  trace: string[];
  warnings: string[];
  validationErrors: string[];
  isBlocked: boolean;
};

export type IndiaShadowResult = {
  publicId?: string | null;
  employeeId: number;
  taxPeriodCode: string;
  periodStart: string;
  periodEnd: string;
  v1PeriodWithholding: number;
  v2PeriodWithholding: number;
  differenceAmount: number;
  differencePercent?: number | null;
  explanation: string;
  ruleSetVersionPublicId?: string | null;
  validationStatus: string;
  v2Detail?: IndiaTaxPreviewResult | null;
};
