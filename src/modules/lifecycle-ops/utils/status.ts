import type { StatusTone } from '@/components/common/StatusBadge';

export function lifecycleTone(status?: string | null): StatusTone {
  const value = (status ?? '').toLowerCase();
  if (value.includes('approv') || value.includes('complet') || value.includes('convert') || value.includes('releas')) {
    return 'success';
  }
  if (value.includes('reject') || value.includes('cancel') || value.includes('fail')) {
    return 'danger';
  }
  if (value.includes('pend') || value.includes('progress') || value.includes('sent') || value.includes('draft') || value.includes('submit')) {
    return 'warning';
  }
  return 'neutral';
}

export function dayLabel(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value.slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
