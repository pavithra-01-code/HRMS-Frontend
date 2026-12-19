import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Send,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import type { AccentTone } from '@/components/common/tones';

export type SummaryFilter =
  | 'All'
  | 'Under Review'
  | 'Interview'
  | 'Offer'
  | 'Selected'
  | 'Closed';

export const SUMMARY_FILTERS: SummaryFilter[] = [
  'All',
  'Under Review',
  'Interview',
  'Offer',
  'Selected',
  'Closed',
];

export function categoryTone(category: string): AccentTone {
  switch (category) {
    case 'Under Review':
      return 'warning';
    case 'Interview':
      return 'info';
    case 'Offer':
      return 'violet';
    case 'Selected':
      return 'success';
    case 'Closed':
      return 'neutral';
    default:
      return 'primary';
  }
}

export function summaryCardMeta(filter: SummaryFilter): {
  label: string;
  icon: LucideIcon;
  tone: AccentTone;
  iconClass: string;
} {
  switch (filter) {
    case 'All':
      return {
        label: 'Total Applications',
        icon: Send,
        tone: 'primary',
        iconClass: 'text-primary',
      };
    case 'Under Review':
      return {
        label: 'Under Review',
        icon: CalendarClock,
        tone: 'warning',
        iconClass: 'text-amber-400',
      };
    case 'Interview':
      return {
        label: 'Interview',
        icon: ClipboardList,
        tone: 'info',
        iconClass: 'text-sky-400',
      };
    case 'Offer':
      return {
        label: 'Offer',
        icon: FileText,
        tone: 'violet',
        iconClass: 'text-violet-400',
      };
    case 'Selected':
      return {
        label: 'Selected',
        icon: CheckCircle2,
        tone: 'success',
        iconClass: 'text-emerald-400',
      };
    case 'Closed':
      return {
        label: 'Closed',
        icon: XCircle,
        tone: 'neutral',
        iconClass: 'text-muted-foreground',
      };
  }
}

export function formatAppliedOn(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
