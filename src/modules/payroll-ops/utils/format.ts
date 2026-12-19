import type { StatusTone } from '@/components/common/StatusBadge';

export function money(value?: number | null, show = true): string {
  if (!show) return '•••';
  if (value == null || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function dayLabel(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value.slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function monthStartIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
}

export function monthEndIso(date = new Date()): string {
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const year = end.getFullYear();
  const month = String(end.getMonth() + 1).padStart(2, '0');
  const day = String(end.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function payrollStatusTone(status?: string | null): StatusTone {
  const value = (status ?? '').toLowerCase();
  if (value.includes('releas') || value.includes('approv') || value === 'active' || value.includes('success')) {
    return 'success';
  }
  if (value.includes('cancel') || value.includes('fail') || value.includes('reject')) {
    return 'danger';
  }
  if (
    value.includes('draft') ||
    value.includes('pend') ||
    value.includes('process') ||
    value.includes('verif') ||
    value.includes('lock')
  ) {
    return 'warning';
  }
  return 'neutral';
}
