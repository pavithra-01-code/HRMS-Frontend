import type { StatusTone } from '@/components/common/StatusBadge';

export function statusTone(status?: string | null): StatusTone {
  const value = (status ?? '').toLowerCase();
  if (
    value.includes('approv') ||
    value.includes('return') ||
    value.includes('clear') ||
    value === 'present' ||
    value === 'completed' ||
    value === 'paid'
  ) {
    return 'success';
  }
  if (value.includes('reject') || value.includes('cancel') || value === 'absent') {
    return 'danger';
  }
  if (value.includes('pend') || value.includes('draft') || value.includes('clarif') || value === 'late') {
    return 'warning';
  }
  return 'neutral';
}
