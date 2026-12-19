import type { StatusTone } from '@/components/common/StatusBadge';

export function configurationStatusTone(status: string): StatusTone {
  const normalized = status.replace(/\s+/g, '').toLowerCase();
  if (normalized === 'configured' || normalized === 'applied') return 'success';
  if (normalized === 'inprogress') return 'warning';
  if (normalized === 'inactive') return 'neutral';
  return 'neutral';
}

export function configurationStatusLabel(status: string): string {
  const normalized = status.replace(/\s+/g, '').toLowerCase();
  if (normalized === 'inprogress') return 'In Progress';
  if (normalized === 'notconfigured') return 'Not Configured';
  if (normalized === 'configured') return 'Configured';
  if (normalized === 'applied') return 'Applied';
  if (normalized === 'inactive') return 'Inactive';
  return status;
}

export function countryFlagEmoji(countryCode: string): string {
  const code = countryCode.trim().toUpperCase();
  if (code.length !== 2) return '🌐';
  const chars = [...code].map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...chars);
}

export function formatShortDate(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function templateStatusTone(status: string): StatusTone {
  const normalized = status.replace(/\s+/g, '').toLowerCase();
  if (normalized === 'published' || normalized === 'active') return 'success';
  if (normalized === 'draft') return 'warning';
  if (normalized === 'approved' || normalized === 'validated') return 'info';
  if (normalized === 'review') return 'info';
  if (normalized === 'archived' || normalized === 'superseded') return 'neutral';
  return 'neutral';
}

export function countryPackStatusTone(status: string): StatusTone {
  const normalized = status.replace(/\s+/g, '').toLowerCase();
  if (normalized === 'published' || normalized === 'active') return 'success';
  if (normalized === 'draft') return 'warning';
  if (normalized === 'approved' || normalized === 'validation' || normalized === 'review')
    return 'info';
  if (normalized === 'superseded' || normalized === 'inactive') return 'neutral';
  return 'info';
}

export function frequencyLabel(value?: string | null): string {
  if (!value) return '—';
  const map: Record<string, string> = {
    Monthly: 'Monthly',
    BiWeekly: 'Bi-Weekly',
    Weekly: 'Weekly',
    SemiMonthly: 'Semi-Monthly',
  };
  return map[value] ?? value;
}
