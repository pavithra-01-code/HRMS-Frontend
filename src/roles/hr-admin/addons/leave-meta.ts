import {
  Ban,
  Baby,
  CalendarClock,
  Coffee,
  Flower2,
  HeartPulse,
  PartyPopper,
  TreePalm,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';

import type { AccentTone } from '@/components/common/tones';

export interface LeaveKind {
  label: string;
  /** Short label for chips and column headers, e.g. "Casual". */
  short: string;
  code: string;
  icon: LucideIcon;
  tone: AccentTone;
}

export const LEAVE_KINDS = {
  casual: { label: 'Casual Leave', short: 'Casual', code: 'CL', icon: Coffee, tone: 'primary' },
  sick: { label: 'Sick Leave', short: 'Sick', code: 'SL', icon: HeartPulse, tone: 'info' },
  earned: { label: 'Earned Leave', short: 'Earned', code: 'EL', icon: TreePalm, tone: 'success' },
  optional: {
    label: 'Optional Holiday',
    short: 'Optional',
    code: 'OH',
    icon: PartyPopper,
    tone: 'violet',
  },
  maternity: {
    label: 'Maternity Leave',
    short: 'Maternity',
    code: 'ML',
    icon: Baby,
    tone: 'violet',
  },
  paternity: {
    label: 'Paternity Leave',
    short: 'Paternity',
    code: 'PL',
    icon: UsersRound,
    tone: 'info',
  },
  compOff: {
    label: 'Comp Off',
    short: 'Comp off',
    code: 'CO',
    icon: CalendarClock,
    tone: 'primary',
  },
  bereavement: {
    label: 'Bereavement Leave',
    short: 'Bereavement',
    code: 'BL',
    icon: Flower2,
    tone: 'success',
  },
  lossOfPay: { label: 'Loss of Pay', short: 'LOP', code: 'LOP', icon: Ban, tone: 'warning' },
} satisfies Record<string, LeaveKind>;

export type LeaveKey = keyof typeof LEAVE_KINDS;

/** Finds a leave type by short label or code, e.g. "Casual" or "CL". */
export function leaveKindOf(name: string): LeaveKind | undefined {
  const needle = name.trim().toLowerCase();
  return Object.values(LEAVE_KINDS).find(
    (kind) =>
      kind.short.toLowerCase() === needle ||
      kind.code.toLowerCase() === needle ||
      kind.label.toLowerCase() === needle,
  );
}

/** "Casual 8 · Sick 8 · Earned 18" → each type with its days. */
export function parseQuota(quota: string) {
  return quota
    .split('·')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const match = /^(.*?)\s+(\d+(?:\.\d+)?)$/.exec(part);
      const name = match?.[1] ?? part;
      const days = Number(match?.[2] ?? 0);
      return { name, days, kind: leaveKindOf(name) };
    });
}
