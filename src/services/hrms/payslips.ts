import { apiDownload, apiGet } from './client';
import type { PayslipIdentityField, PayslipSectionFlags } from './payrollSetup';

export type MyPayslip = {
  id: string;
  year: number;
  month: number;
  period: string;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  status: string;
  employeeCode: string;
  employeeName: string;
  currencyCode?: string;
  locale?: string;
};

export type PayslipLineView = {
  code: string;
  name: string;
  componentType: string;
  amount: number;
};

export type PayslipView = {
  id: string;
  year: number;
  month: number;
  period: string;
  brand: string;
  companyName: string;
  companyAddress: string;
  companyPhone: string;
  footer: string;
  employeeCode: string;
  employeeName: string;
  designation: string;
  location: string;
  pan: string;
  uan: string;
  esi: string;
  joinDate: string;
  workingDays: number;
  daysWorked: number;
  leaveDays: number;
  lateDays: number;
  paidLeaveDays: number;
  nightShiftDays: number;
  lopDays?: number;
  lopDeductionAmount?: number;
  otherApprovedPaidDays?: number;
  payableDays?: number;
  masterSalary: number;
  lines: PayslipLineView[];
  employerLines?: PayslipLineView[];
  ruleVersions?: string | null;
  calculationTrace?: string | null;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  passwordHint: string;
  details?: { label: string; value: string }[];
  logoBase64?: string | null;
  currencyCode?: string;
  locale?: string;
  countryCode?: string;
  documentTitle?: string;
  department?: string | null;
  payDate?: string | null;
  bankName?: string | null;
  bankAccountMasked?: string | null;
  amountInWords?: string | null;
  identityFields?: PayslipIdentityField[];
  sections?: PayslipSectionFlags;
  /** Present for Global Payroll slips — enables Release Payslip UAE preview. */
  contentJson?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  source?: string | null;
};

export const payslipApi = {
  list: (year: number) => apiGet<MyPayslip[]>("/api/v1/me/payslips", { params: { year } }),
  detail: (id: string) => apiGet<PayslipView>(`/api/v1/me/payslips/${id}`),
};

export const payslipKeys = {
  list: (year: number) => ["my-payslips", year] as const
};

export async function downloadPayslip(id: string) {
  await apiDownload(`/api/v1/me/payslips/${id}/file`, 'Payslip.pdf');
}
