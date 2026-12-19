import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import type { Option } from '@/types/common/common.types';

export const BILLING_ENDPOINTS = {
  overview: '/billing/overview',
  seats: '/billing/seats',
} as const;

export const BILLING_ROUTES = { home: '/admin/billing' } as const;

export const SEAT_PRODUCTS = ['CORE', 'PAYROLL', 'RECRUITMENT', 'LEARNING'] as const;
export type SeatProduct = (typeof SEAT_PRODUCTS)[number];

export const SEAT_PRODUCT_META: Record<
  SeatProduct,
  { label: string; unit: string; description: string; tone: AccentTone }
> = {
  CORE: {
    label: 'Core HR',
    unit: 'per employee',
    description: 'Directory, attendance, leave, documents and self-service for every employee.',
    tone: 'primary',
  },
  PAYROLL: {
    label: 'Payroll',
    unit: 'per employee',
    description: 'Salary processing, PF, ESI, PT, TDS and payslips.',
    tone: 'success',
  },
  RECRUITMENT: {
    label: 'Recruitment',
    unit: 'per hiring user',
    description: 'Job openings, candidate pipeline and offers for recruiters and hiring managers.',
    tone: 'violet',
  },
  LEARNING: {
    label: 'Learning',
    unit: 'per learner',
    description: 'Courses, certifications and compliance training.',
    tone: 'info',
  },
};

export const SEAT_PRODUCT_OPTIONS: Option[] = SEAT_PRODUCTS.map((product) => ({
  value: product,
  label: SEAT_PRODUCT_META[product].label,
}));

/** Every add-on is licensed on top of Core HR and cannot exceed its seats. */
export const BASE_PRODUCT: SeatProduct = 'CORE';

export const BILLING_CYCLES = ['ANNUAL', 'QUARTERLY', 'MONTHLY'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

export const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
  ANNUAL: 'Annual, billed upfront',
  QUARTERLY: 'Quarterly',
  MONTHLY: 'Monthly',
};

export const PAYMENT_METHOD_TYPES = ['CARD', 'NACH'] as const;
export type PaymentMethodType = (typeof PAYMENT_METHOD_TYPES)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  CARD: 'Corporate card',
  NACH: 'e-NACH mandate',
};

export const INVOICE_STATUSES = ['PAID', 'DUE', 'OVERDUE'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const INVOICE_STATUS_META: Record<InvoiceStatus, { label: string; tone: StatusTone }> = {
  PAID: { label: 'Paid', tone: 'success' },
  DUE: { label: 'Due', tone: 'warning' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
};

export const INVOICE_STATUS_OPTIONS: Option[] = INVOICE_STATUSES.map((status) => ({
  value: status,
  label: INVOICE_STATUS_META[status].label,
}));

/** GST on SaaS subscriptions (SAC 997331). */
export const GST_RATE = 0.18;

/** Payment terms on every invoice, in days. */
export const INVOICE_NET_DAYS = 15;

export const MONTHS_PER_YEAR = 12;

/** Usage at or above this share of licensed seats is flagged (%). */
export const SEAT_WARNING_PERCENT = 90;

export const USAGE_MONTHS = 12;

export const SEAT_PURCHASE_LIMITS = { min: 1, max: 500 } as const;
