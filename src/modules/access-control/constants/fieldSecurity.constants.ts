import type { AccentTone } from '@/components/common/tones';
import { ROLES } from '@/constants/role.constants';
import type { Option } from '@/types/common/common.types';

export const FIELD_ENTITIES = ['EMPLOYEE', 'PAYROLL', 'BANK', 'DOCUMENTS', 'PERFORMANCE'] as const;
export type FieldEntity = (typeof FIELD_ENTITIES)[number];

export const FIELD_ENTITY_LABELS: Record<FieldEntity, string> = {
  EMPLOYEE: 'Employee',
  PAYROLL: 'Payroll',
  BANK: 'Bank details',
  DOCUMENTS: 'Documents',
  PERFORMANCE: 'Performance',
};

export const FIELD_ACCESS_LEVELS = ['HIDDEN', 'MASKED', 'READ', 'EDIT'] as const;
export type FieldAccess = (typeof FIELD_ACCESS_LEVELS)[number];

export const FIELD_ACCESS_META: Record<
  FieldAccess,
  { label: string; tone: AccentTone; description: string }
> = {
  HIDDEN: { label: 'Hidden', tone: 'danger', description: 'The field is not shown at all.' },
  MASKED: {
    label: 'Masked',
    tone: 'warning',
    description: 'Shown partially, e.g. XXXX-XXXX-1234.',
  },
  READ: { label: 'Read', tone: 'info', description: 'Full value, read only.' },
  EDIT: { label: 'Edit', tone: 'success', description: 'Full value and can change it.' },
};

export const FIELD_ACCESS_OPTIONS: Option[] = FIELD_ACCESS_LEVELS.map((level) => ({
  value: level,
  label: FIELD_ACCESS_META[level].label,
}));

export const FIELD_SENSITIVITIES = ['PII', 'SPII', 'FINANCIAL'] as const;
export type FieldSensitivity = (typeof FIELD_SENSITIVITIES)[number];

export const FIELD_SENSITIVITY_META: Record<
  FieldSensitivity,
  { label: string; tone: AccentTone; description: string }
> = {
  PII: { label: 'PII', tone: 'info', description: 'Personal data that identifies a person.' },
  SPII: {
    label: 'SPII',
    tone: 'violet',
    description: 'Sensitive personal data: health, government IDs, disciplinary records.',
  },
  FINANCIAL: { label: 'Financial', tone: 'warning', description: 'Pay, tax and bank data.' },
};

/** How a field is masked when a role has MASKED access. */
export const MASK_FORMATS = [
  'AADHAAR',
  'PAN',
  'LAST4',
  'PHONE',
  'EMAIL',
  'AMOUNT',
  'REDACT',
] as const;
export type MaskFormat = (typeof MASK_FORMATS)[number];

export const MASK_CHAR = 'X';
export const REDACT_CHAR = '•';
export const REDACTED_TEXT = REDACT_CHAR.repeat(8);

/** Super Admin always keeps full access, so its column is shown but cannot be changed. */
export const FIELD_SECURITY_LOCKED_ROLE: string = ROLES.SUPER_ADMIN;

/** Roles without a rule for a field (e.g. a new custom role) see it as this: secure by default. */
export const DEFAULT_FIELD_ACCESS: FieldAccess = 'HIDDEN';

/** The field the "roles with salary access" figure is measured on. */
export const SALARY_FIELD_KEY = 'payroll.ctc';
