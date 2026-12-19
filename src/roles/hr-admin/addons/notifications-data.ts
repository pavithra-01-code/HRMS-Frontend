import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Clock,
  DoorOpen,
  Headset,
  Mail,
  MessageCircle,
  MessageSquareText,
  Rocket,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

import type { AccentTone } from '@/components/common/tones';

import type { AddonRow } from './kit';

export interface Kind {
  icon: LucideIcon;
  tone: AccentTone;
}

/** Areas a template or rule belongs to. */
export const MODULES: Record<string, Kind> = {
  Onboarding: { icon: Rocket, tone: 'success' },
  Recruitment: { icon: BriefcaseBusiness, tone: 'violet' },
  Leave: { icon: CalendarDays, tone: 'info' },
  Attendance: { icon: Clock, tone: 'primary' },
  Payroll: { icon: Wallet, tone: 'success' },
  Performance: { icon: Target, tone: 'violet' },
  Exit: { icon: DoorOpen, tone: 'info' },
  Helpdesk: { icon: Headset, tone: 'primary' },
};

export const CHANNELS: Record<string, Kind> = {
  Email: { icon: Mail, tone: 'primary' },
  'In-app': { icon: Bell, tone: 'violet' },
  SMS: { icon: MessageSquareText, tone: 'info' },
  WhatsApp: { icon: MessageCircle, tone: 'success' },
};

export const CHANNEL_NAMES = Object.keys(CHANNELS);

/** Events a template or rule can fire on, by module. */
export const EVENTS: Record<string, string> = {
  'Candidate invited': 'Recruitment',
  'Offer released': 'Recruitment',
  'Employee joined': 'Onboarding',
  'Leave submitted': 'Leave',
  'Leave approved': 'Leave',
  'Punch missing': 'Attendance',
  'Regularisation requested': 'Attendance',
  'Payroll approved': 'Payroll',
  'Payslip released': 'Payroll',
  'Review cycle opened': 'Performance',
  'Review due in 3 days': 'Performance',
  'Resignation submitted': 'Exit',
  'Full and final settled': 'Exit',
  'Ticket breached SLA': 'Helpdesk',
};

export const EVENT_NAMES = Object.keys(EVENTS);

/** Events listed under their module, for a grouped picker. */
export const EVENT_GROUPS: Record<string, string[]> = EVENT_NAMES.reduce<Record<string, string[]>>(
  (groups, event) => {
    const module = EVENTS[event] ?? 'Other';
    groups[module] = [...(groups[module] ?? []), event];
    return groups;
  },
  {},
);

/** Merge fields and the sample values the preview fills in. */
export const VARIABLES: Record<string, string> = {
  first_name: '{{first_name}}',
  employee_name: '{{employee_name}}',
  manager_name: '{{manager_name}}',
  company_name: '{{company_name}}',
  pay_period: '{{pay_period}}',
  leave_type: '{{leave_type}}',
  leave_days: '{{leave_days}}',
  date: '{{date}}',
  joining_date: '{{joining_date}}',
  role: '{{role}}',
  link: '{{link}}',
};

export const VARIABLE_NAMES = Object.keys(VARIABLES);

export type Segment = { text: string; variable?: string; known?: boolean };

/** Splits text into plain runs and {{variables}}, for highlighting in a preview. */
export function segmentsOf(text: string): Segment[] {
  return text
    .split(/(\{\{\s*\w+\s*\}\})/g)
    .filter(Boolean)
    .map((part) => {
      const match = /^\{\{\s*(\w+)\s*\}\}$/.exec(part);
      const name = match?.[1];
      if (!name) return { text: part };
      const sample = VARIABLES[name];
      return { text: sample ?? part, variable: name, known: sample !== undefined };
    });
}

export function variablesIn(text: string): string[] {
  return [
    ...new Set([...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((match) => match[1] ?? '')),
  ].filter(Boolean);
}

export function channelsOf(value: string | undefined): string[] {
  return (value ?? '')
    .split('·')
    .map((part) => part.trim())
    .filter((part) => CHANNELS[part]);
}

export const TEMPLATE_STATUSES = ['Active', 'Draft', 'Paused'];

export const TEMPLATES: AddonRow[] = [];

export const TEMPLATE_NAMES = TEMPLATES.map((row) => row.name ?? '').filter(Boolean);

/** Who a rule notifies, and the choices for each kind. */
export const RECIPIENT_TYPES: Record<string, readonly string[]> = {
  'Reporting manager': ['Reporting manager', 'Skip-level manager'],
  Designation: ['Team Lead', 'Manager', 'HR Admin', 'Payroll Admin'],
  Organization: ['All employees', 'Aetram Infotech', 'Aetram Trades', 'Aetram Business Solutions'],
  Person: ['Employee', 'Candidate'],
};

export const TIMINGS = [
  'Immediately',
  'After 1 hour',
  'Daily at 10:00 AM',
  'Daily digest · 9:00 AM',
  'Weekly digest · Monday',
];

export const ESCALATIONS = [
  'None',
  'Reporting manager after 24h',
  'HR Admin after 48h',
  'HR Admin after 72h',
  'Manager after 4h',
];

export const RULES: AddonRow[] = [];

/** "2 h ago", "Yesterday" or a date, from an ISO time. */
export function sinceLabel(value: string | undefined): string {
  if (!value || value === '—') return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

/** Deterministic delivery counts per day for the last week, from a total. */
export function weekOf(total: number, seed: number): number[] {
  const shape = [0.11, 0.16, 0.13, 0.18, 0.2, 0.09, 0.13];
  return shape.map((share, index) =>
    Math.max(0, Math.round(total * share * (1 + (((seed + index) % 3) - 1) * 0.15))),
  );
}
