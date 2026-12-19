import type { StatusTone } from '@/components/common/StatusBadge';

const TONE_BY_STATUS: Record<string, StatusTone> = {
  Present: 'success',
  Late: 'warning',
  Absent: 'danger',
  OnLeave: 'neutral',
  Holiday: 'info',
  Weekend: 'neutral',
  'Not Marked': 'warning',
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Verified: 'info',
};

const LABEL_BY_STATUS: Record<string, string> = {
  OnLeave: 'On Leave',
  'Not Marked': 'Not Marked',
};

export function teamAttendanceTone(status?: string | null): StatusTone {
  if (!status) return 'neutral';
  return TONE_BY_STATUS[status] ?? 'neutral';
}

export function teamAttendanceStatusLabel(status?: string | null): string {
  if (!status) return '—';
  return LABEL_BY_STATUS[status] ?? status;
}

export function isClockedInRow(status: string, clockIn?: string | null): boolean {
  return Boolean(clockIn) && (status === 'Present' || status === 'Late');
}
