import {
  BadgeIndianRupee,
  CalendarDays,
  ClipboardPen,
  FileSignature,
  HandCoins,
  House,
  Receipt,
  UserPlus,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import type { StatusTone } from '@/components/common/StatusBadge';
import type { AccentTone } from '@/components/common/tones';
import { PERMISSIONS } from '@/permissions/permissions';
import type { ID } from '@/types/common/common.types';

export const APPROVAL_ENDPOINTS = {
  inbox: '/approvals/inbox',
  decision: (id: ID) => `/approvals/${id}/decision`,
} as const;

export const APPROVAL_ROUTES = { inbox: '/inbox' } as const;

/** HR sees every request; managers and team leads see the ones routed to them. */
export const APPROVAL_VIEW_PERMISSIONS = [
  PERMISSIONS.APPROVAL.VIEW_ALL,
  PERMISSIONS.APPROVAL.ACT,
] as const;

export const APPROVAL_TYPES = [
  'LEAVE',
  'WFH',
  'REGULARIZATION',
  'EXPENSE',
  'DOCUMENT',
  'ONBOARDING',
  'OFFER',
  'PAYROLL',
  'LOAN',
] as const;
export type ApprovalType = (typeof APPROVAL_TYPES)[number];

export const APPROVAL_TYPE_META: Record<
  ApprovalType,
  { label: string; icon: LucideIcon; tone: AccentTone }
> = {
  LEAVE: { label: 'Leave', icon: CalendarDays, tone: 'primary' },
  WFH: { label: 'Work from home', icon: House, tone: 'info' },
  REGULARIZATION: { label: 'Regularization', icon: ClipboardPen, tone: 'violet' },
  EXPENSE: { label: 'Expense', icon: Receipt, tone: 'success' },
  DOCUMENT: { label: 'Document', icon: FileSignature, tone: 'info' },
  ONBOARDING: { label: 'Onboarding', icon: UserPlus, tone: 'primary' },
  OFFER: { label: 'Offer approval', icon: BadgeIndianRupee, tone: 'violet' },
  PAYROLL: { label: 'Payroll', icon: Wallet, tone: 'warning' },
  LOAN: { label: 'Loan & Advance', icon: HandCoins, tone: 'success' },
};

export const APPROVAL_DECISIONS = ['APPROVED', 'REJECTED'] as const;
export type ApprovalDecision = (typeof APPROVAL_DECISIONS)[number];

/** Due-date buckets the inbox is grouped by, in display order. */
export const DUE_BUCKETS = ['OVERDUE', 'TODAY', 'THIS_WEEK', 'LATER'] as const;
export type DueBucket = (typeof DUE_BUCKETS)[number];

export const DUE_BUCKET_META: Record<DueBucket, { label: string; tone: StatusTone }> = {
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  TODAY: { label: 'Due today', tone: 'warning' },
  THIS_WEEK: { label: 'This week', tone: 'info' },
  LATER: { label: 'Later', tone: 'neutral' },
};

/** Days ahead that still count as "this week". */
export const THIS_WEEK_DAYS = 6;
