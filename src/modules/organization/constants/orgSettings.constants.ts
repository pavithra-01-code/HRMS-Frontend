import type { StatusTone } from '@/components/common/StatusBadge';
import type { Option } from '@/types/common/common.types';

export const ORG_SETTINGS_TABS = ['PROFILE', 'DEPARTMENTS', 'GRADES'] as const;
export type OrgSettingsTab = (typeof ORG_SETTINGS_TABS)[number];

export const ORG_SETTINGS_TAB_LABELS: Record<OrgSettingsTab, string> = {
  PROFILE: 'Company profile',
  DEPARTMENTS: 'Departments',
  GRADES: 'Designations & grades',
};

export const INDUSTRIES = [
  'IT_SERVICES',
  'SAAS',
  'BFSI',
  'MANUFACTURING',
  'HEALTHCARE',
  'RETAIL',
  'EDUCATION',
  'CONSULTING',
] as const;
export type Industry = (typeof INDUSTRIES)[number];

export const INDUSTRY_LABELS: Record<Industry, string> = {
  IT_SERVICES: 'IT services',
  SAAS: 'Software / SaaS',
  BFSI: 'Banking, financial services & insurance',
  MANUFACTURING: 'Manufacturing',
  HEALTHCARE: 'Healthcare & pharma',
  RETAIL: 'Retail & e-commerce',
  EDUCATION: 'Education',
  CONSULTING: 'Consulting & professional services',
};

export const INDUSTRY_OPTIONS: Option[] = INDUSTRIES.map((industry) => ({
  value: industry,
  label: INDUSTRY_LABELS[industry],
}));

export const COMPANY_SIZES = ['MICRO', 'SMALL', 'MEDIUM', 'LARGE', 'ENTERPRISE'] as const;
export type CompanySize = (typeof COMPANY_SIZES)[number];

export const COMPANY_SIZE_LABELS: Record<CompanySize, string> = {
  MICRO: '1–50 employees',
  SMALL: '51–200 employees',
  MEDIUM: '201–1,000 employees',
  LARGE: '1,001–5,000 employees',
  ENTERPRISE: '5,000+ employees',
};

export const COMPANY_SIZE_OPTIONS: Option[] = COMPANY_SIZES.map((size) => ({
  value: size,
  label: COMPANY_SIZE_LABELS[size],
}));

export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'SGD', 'AED'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const CURRENCY_LABELS: Record<Currency, string> = {
  INR: 'INR · Indian rupee (₹)',
  USD: 'USD · US dollar ($)',
  EUR: 'EUR · Euro (€)',
  GBP: 'GBP · Pound sterling (£)',
  SGD: 'SGD · Singapore dollar',
  AED: 'AED · UAE dirham',
};

export const CURRENCY_OPTIONS: Option[] = CURRENCIES.map((currency) => ({
  value: currency,
  label: CURRENCY_LABELS[currency],
}));

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** Values are 1-based month numbers, as in the client locale config. */
export const MONTH_OPTIONS: Option[] = MONTH_NAMES.map((month, index) => ({
  value: String(index + 1),
  label: month,
}));

export const DEPARTMENT_STATUSES = ['ACTIVE', 'ARCHIVED'] as const;
export type DepartmentStatus = (typeof DEPARTMENT_STATUSES)[number];

export const DEPARTMENT_STATUS_META: Record<DepartmentStatus, { label: string; tone: StatusTone }> =
  {
    ACTIVE: { label: 'Active', tone: 'success' },
    ARCHIVED: { label: 'Archived', tone: 'neutral' },
  };

export const DEPARTMENT_STATUS_OPTIONS: Option[] = DEPARTMENT_STATUSES.map((status) => ({
  value: status,
  label: DEPARTMENT_STATUS_META[status].label,
}));

/** Sentinel for "no parent" / "no head" in selects, which cannot hold an empty value. */
export const NONE = 'NONE';

export const GRADE_LIMITS = {
  maxCtc: 50_000_000,
  designationsMax: 12,
  designationMaxLength: 60,
} as const;

export const COST_CENTRE_PATTERN = /^CC-[0-9]{4}$/;
