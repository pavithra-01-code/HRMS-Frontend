import { apiGet, apiPost, apiPut } from './client';
import type { Paged, PayrollLookup } from "./payrollAdmin";

export type CompensationCategoryOption = {
  code: string;
  name: string;
};

export type CompensationLookups = {
  employees: PayrollLookup[];
  departments: PayrollLookup[];
  structures: PayrollLookup[];
  components: PayrollLookup[];
  salaryStatuses: string[];
  bonusStatuses: string[];
  loanStatuses: string[];
  adjustmentStatuses: string[];
  adjustmentTypes: string[];
  currencies: string[];
  employeeCategories?: CompensationCategoryOption[];
  companyCurrency?: string | null;
};

export type EmployeeSalaryRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  basicSalary?: number | null;
  grossSalary?: number | null;
  netSalary?: number | null;
  effectiveFrom: string;
  salaryStatus: string;
};

export type StructureRow = {
  id: string;
  code: string;
  name: string;
  currencyCode: string;
  grossSalary?: number | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isActive: boolean;
  createdDate: string;
  componentIds: string[];
  departmentId?: string | null;
  departmentName?: string | null;
  /** DB-stored label — edit in UI; do not infer from code in the client. */
  payStyle?: string | null;
};

export type SaveStructure = {
  code: string;
  name: string;
  currencyCode: string;
  grossSalary: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isActive: boolean;
  componentIds: string[];
  departmentId?: string | null;
  setDepartment?: boolean;
  payStyle?: string | null;
};

export type TaxSlabRow = {
  id: string;
  financialYear: string;
  regimeType: string;
  slabFrom: number;
  slabTo?: number | null;
  taxRate: number;
  isActive: boolean;
};

export type EmployeeSetupStructure = {
  id: string;
  code: string;
  name: string;
  departmentId?: string | null;
  departmentName?: string | null;
  isActive: boolean;
  grossSalary?: number | null;
  effectiveFrom: string;
  componentIds: string[];
  componentNames: string[];
  employeeCount: number;
  companyId?: string | null;
  companyName?: string | null;
};

export type EmployeeSetupPerson = {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId?: string | null;
  departmentName?: string | null;
  salaryId?: string | null;
  structureId?: string | null;
  structureCode?: string | null;
  structureName?: string | null;
  grossSalary?: number | null;
  basicSalary?: number | null;
  salaryStatus: string;
  mapped: boolean;
  companyId?: string | null;
  companyName?: string | null;
};

export type EmployeeSetup = {
  structureCount: number;
  employeeCount: number;
  mappedCount: number;
  withSalaryCount: number;
  structures: EmployeeSetupStructure[];
  people: EmployeeSetupPerson[];
};

export type MappingRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  salaryStructureId?: string | null;
  salaryStructureName?: string | null;
  basicSalary: number;
  effectiveDate: string;
  isActive: boolean;
  revisionNotes?: string | null;
  createdDate: string;
};

export type SaveMapping = {
  employeeId: string;
  salaryStructureId: string;
  basicSalary: number;
  effectiveDate: string;
  revisionNotes?: string;
  isActive: boolean;
};

export type BonusRow = {
  id: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  bonusType: string;
  amount: number;
  status: string;
  paidDate?: string | null;
  createdDate: string;
};

export type LoanRow = {
  id: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  loanType: string;
  principalAmount: number;
  monthlyInstallment: number;
  outstandingBalance: number;
  status: string;
  startDate: string;
};

export type AdjustmentRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName?: string | null;
  componentName?: string | null;
  adjustmentType: string;
  description: string;
  amount: number;
  targetMonth: number;
  targetYear: number;
  status: string;
};

export type PayrollComponentRow = {
  id: string;
  code: string;
  name: string;
  componentType: string;
  formulaType: string;
  percentage?: number | null;
  percentageOf?: string | null;
  defaultAmount?: number | null;
  capAmount?: number | null;
  isTaxable: boolean;
  isPfEligible: boolean;
  isEsiEligible: boolean;
  isPtEligible?: boolean;
  isLwfEligible?: boolean;
  isProratable: boolean;
  isActive: boolean;
  displayOrder: number;
  includeInGross: boolean;
  applicability: string;
  targetIds: string[];
  categoryKeys: string[];
};

export type EmployeeGroupRow = {
  id: string;
  name: string;
  employeeIds: string[];
};

export type SaveEmployeeGroup = {
  name: string;
  employeeIds: string[];
};

export type SavePayrollComponent = {
  code: string;
  name: string;
  componentType: string;
  formulaType: string;
  percentage?: number | null;
  percentageOf?: string | null;
  defaultAmount?: number | null;
  capAmount?: number | null;
  isTaxable: boolean;
  isPfEligible: boolean;
  isEsiEligible: boolean;
  isPtEligible?: boolean;
  isLwfEligible?: boolean;
  isProratable: boolean;
  isActive: boolean;
  displayOrder: number;
  includeInGross: boolean;
  applicability: string;
  targetIds: string[];
  categoryKeys: string[];
};

export type SaveAdjustment = {
  employeeId: string;
  payrollComponentId?: string | null;
  adjustmentType: string;
  description: string;
  amount: number;
  targetMonth: number;
  targetYear: number;
  remarks?: string;
};

const qs = (params: Record<string, string | number | boolean | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

const page = { pageNumber: 1, pageSize: 1000 };

export const payrollSetupApi = {
  lookups: () => apiGet<CompensationLookups>("/api/v1/payroll-setup/lookups"),
  createEmployeeCategory: (body: { code: string; name: string }) =>
    apiPost<CompensationCategoryOption>('/api/v1/payroll-setup/employee-categories', body),
  salaries: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<EmployeeSalaryRow>>(`/api/v1/payroll-setup/salaries/filter${qs({ ...page, ...filters })}`),
  employeeSetup: () => apiGet<EmployeeSetup>('/api/v1/payroll-setup/employee-setup'),
  employeeSalary: (employeeId: string) => apiGet<EmployeeSalarySheet>(`/api/v1/payroll-setup/employee-salaries/${employeeId}`),
  previewEmployeeSalary: (body: PreviewEmployeeSalary) => apiPost<EmployeeSalarySheet>('/api/v1/payroll-setup/employee-salaries/preview', body),
  saveEmployeeSalary: (body: SaveEmployeeSalary) => apiPut<EmployeeSalarySheet>('/api/v1/payroll-setup/employee-salaries', body),
  structureKpis: () => apiGet<{ total: number; active: number }>("/api/v1/payroll-setup/structures/kpis"),
  structures: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<StructureRow>>(`/api/v1/payroll-setup/structures/filter${qs({ ...page, ...filters })}`),
  structure: (id: string) => apiGet<StructureRow>(`/api/v1/payroll-setup/structures/${id}`),
  createStructure: (body: SaveStructure) => apiPost<StructureRow>("/api/v1/payroll-setup/structures", body),
  updateStructure: (id: string, body: SaveStructure) => apiPut<StructureRow>(`/api/v1/payroll-setup/structures/${id}`, body),
  mappings: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<MappingRow>>(`/api/v1/payroll-setup/mappings/filter${qs({ ...page, ...filters })}`),
  mapping: (id: string) => apiGet<MappingRow>(`/api/v1/payroll-setup/mappings/${id}`),
  createMapping: (body: SaveMapping) => apiPost<MappingRow>("/api/v1/payroll-setup/mappings", body),
  updateMapping: (id: string, body: SaveMapping) => apiPut<MappingRow>(`/api/v1/payroll-setup/mappings/${id}`, body),
  bonuses: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<BonusRow>>(`/api/v1/payroll-setup/bonuses/filter${qs({ ...page, ...filters })}`),
  loans: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<LoanRow>>(`/api/v1/payroll-setup/loans/filter${qs({ ...page, ...filters })}`),
  adjustments: (filters: Record<string, string | undefined>) =>
    apiGet<Paged<AdjustmentRow>>(`/api/v1/payroll-setup/adjustments/filter${qs({ ...page, ...filters })}`),
  createAdjustment: (body: SaveAdjustment) => apiPost<AdjustmentRow>("/api/v1/payroll-setup/adjustments", body),
  approveAdjustment: (id: string) => apiPost<AdjustmentRow>(`/api/v1/payroll-setup/adjustments/${id}/approve`),
  components: () => apiGet<PayrollComponentRow[]>('/api/v1/payroll-setup/components'),
  createComponent: (body: SavePayrollComponent) => apiPost<PayrollComponentRow>('/api/v1/payroll-setup/components', body),
  updateComponent: (id: string, body: SavePayrollComponent) =>
    apiPut<PayrollComponentRow>(`/api/v1/payroll-setup/components/${id}`, body),
  employeeGroups: () => apiGet<EmployeeGroupRow[]>('/api/v1/payroll-setup/employee-groups'),
  createEmployeeGroup: (body: SaveEmployeeGroup) =>
    apiPost<EmployeeGroupRow>('/api/v1/payroll-setup/employee-groups', body),
  payslipTemplate: () => apiGet<PayslipTemplate>('/api/v1/payroll-setup/payslip-template'),
  payslipTemplates: () => apiGet<PayslipTemplateCard[]>('/api/v1/payroll-setup/payslip-templates'),
  payslipTemplateById: (id: string) =>
    apiGet<PayslipTemplate>(`/api/v1/payroll-setup/payslip-templates/${id}`),
  setDefaultPayslipTemplate: (id: string) =>
    apiPost<PayslipTemplateCard[]>(`/api/v1/payroll-setup/payslip-templates/${id}/default`),
  setPayslipTemplateActive: (id: string, isActive: boolean) =>
    apiPost<PayslipTemplateCard[]>(
      `/api/v1/payroll-setup/payslip-templates/${id}/active`,
      undefined,
      { params: { isActive } },
    ),
  previewPayslipTemplatePdfUrl: (id: string) =>
    `/v1/payroll-setup/payslip-templates/${id}/preview.pdf`,
  savePayslipTemplate: (body: SavePayslipTemplate) =>
    apiPut<PayslipTemplate>('/api/v1/payroll-setup/payslip-template', body),
  statutoryRules: () => apiGet<StatutorySetupRow[]>('/api/v1/payroll-setup/statutory-rules'),
  createStatutoryRule: (body: SaveStatutorySetup) =>
    apiPost<StatutorySetupRow>('/api/v1/payroll-setup/statutory-rules', body),
  updateStatutoryRule: (id: string, body: SaveStatutorySetup) =>
    apiPut<StatutorySetupRow>(`/api/v1/payroll-setup/statutory-rules/${id}`, body),
  taxSlabs: () => apiGet<TaxSlabRow[]>('/api/v1/payroll-setup/tax-slabs'),
  employeeTdsSummary: (employeeId: string, financialYear?: string) =>
    apiGet<EmployeeTdsSummary | null>(
      `/api/v1/payroll-setup/tds/employees/${employeeId}${financialYear ? `?financialYear=${encodeURIComponent(financialYear)}` : ''}`,
    ),
  employeeTdsHistory: (employeeId: string, financialYear?: string) =>
    apiGet<EmployeeTdsHistoryRow[]>(
      `/api/v1/payroll-setup/tds/employees/${employeeId}/history${financialYear ? `?financialYear=${encodeURIComponent(financialYear)}` : ''}`,
    ),
  holdEmployeeTds: (employeeId: string, body: { reason: string; effectiveFrom?: string | null; expectedRejoinDate?: string | null }) =>
    apiPost<EmployeeTdsSummary>(`/api/v1/payroll-setup/tds/employees/${employeeId}/hold`, body),
  resumeEmployeeTds: (employeeId: string, body: { actualRejoinDate?: string | null; remarks?: string | null }) =>
    apiPost<EmployeeTdsSummary>(`/api/v1/payroll-setup/tds/employees/${employeeId}/resume`, body),
  recalculateEmployeeTds: (employeeId: string, financialYear?: string) =>
    apiPost<EmployeeTdsSummary>(
      `/api/v1/payroll-setup/tds/employees/${employeeId}/recalculate${financialYear ? `?financialYear=${encodeURIComponent(financialYear)}` : ''}`,
      {},
    ),
};

export type PayslipDetail = {
  label: string;
  value: string;
};

export type PayslipIdentityField = {
  key: string;
  label: string;
  enabled: boolean;
  value?: string | null;
};

export type PayslipSectionFlags = {
  showMasterSalaryColumn: boolean;
  showAttendanceBlock: boolean;
  showLopRow: boolean;
  showEmployerContributions: boolean;
  showRuleVersions: boolean;
  showAmountInWords: boolean;
  showBankDetails: boolean;
  showSignatureBlock: boolean;
};

export type PayslipTemplate = {
  id: string;
  brand: string;
  address: string;
  phone: string;
  footer: string;
  passwordType: string;
  logoBase64?: string | null;
  details?: PayslipDetail[];
  countryCode?: string;
  currencyCode?: string;
  locale?: string;
  documentTitle?: string;
  identityFields?: PayslipIdentityField[];
  sections?: PayslipSectionFlags;
  code?: string;
  name?: string;
  description?: string | null;
  layoutStyle?: string;
  isDefault?: boolean;
  isActive?: boolean;
};

export type PayslipTemplateCard = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  layoutStyle: string;
  isDefault: boolean;
  isActive: boolean;
};

export type SavePayslipTemplate = {
  templateId?: string | null;
  brand: string;
  address: string;
  phone: string;
  footer: string;
  passwordType: string;
  logoBase64?: string | null;
  details?: PayslipDetail[];
  countryCode?: string;
  currencyCode?: string;
  locale?: string;
  documentTitle?: string;
  identityFields?: PayslipIdentityField[];
  sections?: PayslipSectionFlags;
};

export type StatutorySetupRow = {
  id: string;
  ruleCode: string;
  name: string;
  ruleType: string;
  employeeRate?: number | null;
  employerRate?: number | null;
  minSalary?: number | null;
  maxSalary?: number | null;
  fixedAmount?: number | null;
  state?: string | null;
  notes?: string | null;
  deductionMonths?: string | null;
  bandsCsv?: string | null;
  sourceReference?: string | null;
  configStatus?: string | null;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo?: string | null;
  applicability?: string;
  targetIds?: string[];
  categoryKeys?: string[];
  structureIds?: string[];
  wageBaseType?: string;
  wageComponentCodes?: string[];
  contributionType?: string | null;
  employerFixedAmount?: number | null;
  taxRegime?: string | null;
  financialYear?: string | null;
  conditionsJson?: string | null;
  createdDate?: string;
  modifiedDate?: string | null;
  createdBy?: number | null;
  modifiedBy?: number | null;
};

export type SaveStatutorySetup = {
  ruleCode: string;
  name: string;
  ruleType: string;
  employeeRate?: number | null;
  employerRate?: number | null;
  minSalary?: number | null;
  maxSalary?: number | null;
  fixedAmount?: number | null;
  state?: string | null;
  notes?: string | null;
  deductionMonths?: string | null;
  bandsCsv?: string | null;
  sourceReference?: string | null;
  configStatus?: string;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  isActive: boolean;
  applicability: string;
  targetIds: string[];
  categoryKeys: string[];
  structureIds?: string[];
  wageBaseType?: string | null;
  wageComponentCodes?: string[];
  contributionType?: string | null;
  employerFixedAmount?: number | null;
  taxRegime?: string | null;
  financialYear?: string | null;
  conditionsJson?: string | null;
};

export type EmployeeTdsSummary = {
  id: string;
  employeeId: string;
  financialYear: string;
  taxRegime?: string | null;
  calculationMode: string;
  estimatedAnnualTaxableIncome: number;
  ytdTaxableIncome: number;
  annualTaxLiability: number;
  ytdTdsDeducted: number;
  remainingTax: number;
  remainingSalaryPayments: number;
  tdsStatus: string;
  holdReason?: string | null;
  holdEffectiveFrom?: string | null;
  applicableRulePublicId?: string | null;
  applicableRuleCode?: string | null;
  lastCalculatedAt?: string | null;
  warning?: string | null;
};

export type EmployeeTdsHistoryRow = {
  id: string;
  payrollRunId?: string | null;
  financialYear: string;
  calculationMode: string;
  monthlyTaxableIncome: number;
  estimatedAnnualTaxableIncome: number;
  annualTaxLiability: number;
  previousTdsDeducted: number;
  currentTds: number;
  remainingTax: number;
  remainingSalaryPayments: number;
  calculationVersion?: string | null;
  createdDate: string;
};

export type EmployeeSalaryLine = {
  componentId: string;
  code: string;
  name: string;
  componentType: string;
  formulaType: string;
  amount: number;
  calculatedAmount: number;
  isManualOverride: boolean;
  includeInGross: boolean;
};

export type EmployeeSalarySheet = {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId?: string | null;
  departmentName?: string | null;
  designationName?: string | null;
  salaryId?: string | null;
  salaryStructureId?: string | null;
  grossSalary?: number | null;
  effectiveFrom?: string | null;
  earningsMatchGross: boolean;
  totalEarnings: number;
  totalDeductions: number;
  netPay: number;
  lines: EmployeeSalaryLine[];
  warning?: string | null;
};

export type EmployeeSalaryOverride = {
  componentId: string;
  amount: number;
};

export type PreviewEmployeeSalary = {
  employeeId: string;
  salaryStructureId: string;
  grossSalary: number;
  effectiveDate: string;
  overrides: EmployeeSalaryOverride[];
};

export type SaveEmployeeSalary = PreviewEmployeeSalary;

export const payrollSetupKeys = {
  all: ["payroll-setup"] as const,
  lookups: ["payroll-setup", "lookups"] as const,
  salaries: (filters: object) => ["payroll-setup", "salaries", filters] as const,
  structures: (filters: object) => ["payroll-setup", "structures", filters] as const,
  employeeSetup: ["payroll-setup", "employee-setup"] as const,
  kpis: ["payroll-setup", "structure-kpis"] as const,
  mappings: (filters: object) => ["payroll-setup", "mappings", filters] as const,
  bonuses: (filters: object) => ["payroll-setup", "bonuses", filters] as const,
  loans: (filters: object) => ["payroll-setup", "loans", filters] as const,
  adjustments: (filters: object) => ["payroll-setup", "adjustments", filters] as const,
  components: ["payroll-setup", "components"] as const,
  groups: ["payroll-setup", "employee-groups"] as const,
  template: ["payroll-setup", "payslip-template"] as const,
  templates: ["payroll-setup", "payslip-templates"] as const,
  statutory: ["payroll-setup", "statutory-rules"] as const,
  taxSlabs: ["payroll-setup", "tax-slabs"] as const,
};
