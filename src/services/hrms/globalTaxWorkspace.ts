import { apiDelete, apiGet, apiPost, apiPut } from '@/services/hrms/client';

export type TaxWorkspaceModule = 'Configuration' | 'Setup';

export type TaxConfigRecord = {
  publicId: string;
  module: TaxWorkspaceModule | string;
  screenKey: string;
  countryCode: string | null;
  taxSystemCode: string | null;
  templateCode: string | null;
  name: string;
  code: string | null;
  status: string;
  versionLabel: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  isSystem: boolean;
  payload: Record<string, unknown> | null;
  createdDate: string;
  modifiedDate: string | null;
};

export type TaxConfigPage = {
  items: TaxConfigRecord[];
  total: number;
  page: number;
  pageSize: number;
  summary: Record<string, number>;
};

export type TaxConfigWrite = {
  screenKey: string;
  name: string;
  code?: string | null;
  countryCode?: string | null;
  taxSystemCode?: string | null;
  templateCode?: string | null;
  status: string;
  versionLabel?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  isSystem?: boolean;
  payload?: Record<string, unknown> | null;
};

export const CONFIGURATION_SCREENS = [
  { key: 'CountryRules', label: 'Country Rules', description: 'Master list of country tax systems' },
  { key: 'TaxTemplates', label: 'Tax Templates', description: 'Reusable country tax templates' },
  { key: 'GovernmentUpdates', label: 'Government Updates', description: 'Legislation and notifications' },
  { key: 'TaxMapping', label: 'Tax Mapping', description: 'Payroll component → tax category' },
  { key: 'Assignments', label: 'Assignments', description: 'Assign templates to companies' },
  { key: 'AuditTrail', label: 'Audit Trail', description: 'Configuration change history' },
] as const;

export const SETUP_SCREENS = [
  { key: 'CountryTaxIdentity', label: 'Country & Tax Identity', description: 'Define country tax identity, authority, currency, fiscal year and legal details for each tax rule.' },
  { key: 'Applicability', label: 'Applicability', description: 'Define the scope and eligibility conditions for the selected country tax configuration.' },
  {
    key: 'TaxableEarnings',
    label: 'Taxable Earnings',
    description:
      'Configure taxable, exempt and partially taxable earnings and deduction components for the selected tax rule.',
  },
  { key: 'CalculationMethod', label: 'Calculation Method', description: 'Supported calculation strategies' },
  { key: 'TaxBandsRates', label: 'Tax Bands & Rates', description: 'Slabs, surcharge and cess' },
  { key: 'ReliefsDeclaration', label: 'Reliefs & Declaration', description: 'Reliefs and declaration definitions' },
  { key: 'PayrollFrequency', label: 'Payroll Frequency', description: 'Pay cycles and tax periods' },
  { key: 'ComplianceReporting', label: 'Compliance & Reporting', description: 'Filing and statutory reports' },
  { key: 'VersionAudit', label: 'Version & Audit', description: 'Immutable tax rule versions' },
] as const;

export const globalTaxWorkspaceKeys = {
  all: ['global-tax-workspace'] as const,
  page: (screenKey: string, params: object) =>
    [...globalTaxWorkspaceKeys.all, 'page', screenKey, params] as const,
};

const root = '/api/v1/payroll/global-tax/workspace';

export const globalTaxWorkspaceApi = {
  screens: () => apiGet<{ configuration: string[]; setup: string[] }>(`${root}/screens`),
  list: (params: Record<string, string | number | undefined>) =>
    apiGet<TaxConfigPage>(`${root}/records`, { params }),
  get: (id: string) => apiGet<TaxConfigRecord>(`${root}/records/${id}`),
  create: (body: TaxConfigWrite) => apiPost<TaxConfigRecord>(`${root}/records`, body),
  update: (id: string, body: TaxConfigWrite) => apiPut<TaxConfigRecord>(`${root}/records/${id}`, body),
  duplicate: (id: string) => apiPost<TaxConfigRecord>(`${root}/records/${id}/duplicate`, {}),
  deactivate: (id: string) => apiPost<boolean>(`${root}/records/${id}/deactivate`, {}),
  remove: (id: string) => apiDelete(`${root}/records/${id}`),
  versions: (params?: Record<string, string | undefined>) =>
    apiGet<TaxRuleVersion[]>(`${root}/versions`, { params }),
  getVersion: (id: string) => apiGet<TaxRuleVersion>(`${root}/versions/${id}`),
  versionHistory: (id: string) => apiGet<TaxVersionHistoryItem[]>(`${root}/versions/${id}/history`),
  createVersion: (body: {
    countryCode: string;
    templateCode: string;
    versionNumber: string;
    taxYear?: string | null;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    changeSummary?: string | null;
    parentVersionPublicId?: string | null;
  }) => apiPost<TaxRuleVersion>(`${root}/versions`, body),
  revisePublished: (id: string, versionNumber?: string) =>
    apiPost<TaxRuleVersion>(`${root}/versions/${id}/revise`, { versionNumber: versionNumber ?? null }),
  transitionVersion: (id: string, action: string, reason?: string | null) =>
    apiPost<TaxRuleVersion>(`${root}/versions/${id}/${action}`, { reason: reason ?? null }),
  publishedSnapshot: (id: string) =>
    apiGet<TaxPublishedConfigurationSnapshot>(`${root}/versions/${id}/snapshot`),
  mappingCoverage: (params?: { countryCode?: string; templateCode?: string }) =>
    apiGet<TaxMappingCoverage>(`${root}/tax-mapping/coverage`, { params }),
};

export type TaxPublishedConfigurationSnapshot = {
  publicId: string;
  ruleVersionPublicId: string;
  countryCode: string;
  templateCode: string;
  taxYear: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  bundleHash: string;
  publishedDate: string;
  publishedBy: number | null;
  bundle: Record<string, unknown> | null;
};

export type TaxMappingCoverage = {
  totalComponents: number;
  mappedCount: number;
  unmappedCount: number;
  mapped: { publicId: string; code: string; name: string; componentType: string; isMapped: boolean }[];
  unmapped: { publicId: string; code: string; name: string; componentType: string; isMapped: boolean }[];
};

export type TaxRuleVersion = {
  publicId: string;
  countryCode: string;
  templateCode: string;
  taxYear: string | null;
  versionNumber: string;
  status: string;
  createdDate: string;
  createdBy: number | null;
  submittedBy: number | null;
  submittedDate: string | null;
  reviewedBy: number | null;
  reviewedDate: string | null;
  approvedBy: number | null;
  approvedDate: string | null;
  publishedBy: number | null;
  publishedDate: string | null;
  rejectedBy: number | null;
  rejectedDate: string | null;
  rejectionReason: string | null;
  parentVersionPublicId: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  changeSummary: string | null;
};

export type TaxVersionHistoryItem = {
  publicId: string;
  action: string;
  previousStatus: string | null;
  newStatus: string | null;
  changedBy: number | null;
  changedDate: string;
  notes: string | null;
  approvalStatus: string | null;
};
