import type { ID } from '@/types/common/common.types';

import type {
  BillingCycle,
  InvoiceStatus,
  PaymentMethodType,
  SeatProduct,
} from '../constants/billing.constants';

export interface PaymentMethod {
  type: PaymentMethodType;
  /** e.g. "HDFC Bank" or "Visa". */
  provider: string;
  /** Last four digits only. */
  last4: string;
  /** Mandate reference or card expiry, never the full number. */
  reference: string;
}

export interface BillingContact {
  name: string;
  email: string;
}

export interface BillingPlan {
  name: string;
  cycle: BillingCycle;
  /** First day of the current term (yyyy-MM-dd). */
  termStart: string;
  /** First day of the next term, when the renewal invoice is raised. */
  renewalDate: string;
  paymentMethod: PaymentMethod;
  billingContact: BillingContact;
  gstin: string;
  accountManager: string;
}

export interface SeatLine {
  product: SeatProduct;
  licensed: number;
  active: number;
  /** Price per seat per month, excluding GST. */
  monthlyPrice: number;
}

export interface UsageMonth {
  /** yyyy-MM */
  month: string;
  active: number;
  licensed: number;
}

export interface InvoiceLine {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  id: ID;
  number: string;
  periodStart: string;
  periodEnd: string;
  issuedOn: string;
  dueOn: string;
  paidOn?: string;
  status: InvoiceStatus;
  lines: InvoiceLine[];
  subtotal: number;
  gst: number;
  total: number;
}

export interface BillingOverview {
  plan: BillingPlan;
  seats: SeatLine[];
  usage: UsageMonth[];
  /** Newest first. */
  invoices: Invoice[];
}

export interface BuySeatsPayload {
  product: SeatProduct;
  quantity: number;
}
