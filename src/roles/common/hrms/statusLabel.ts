export function prettyRequestStatus(status: string): 'Pending' | 'Approved' | 'Rejected' | 'Verified' {
  const value = status.toLowerCase();
  if (value.includes('verif')) return 'Verified';
  if (value.includes('approv') || value.includes('complete')) return 'Approved';
  if (value.includes('reject') || value.includes('declin')) return 'Rejected';
  return 'Pending';
}

export function formatInrCompact(value: number) {
  if (!Number.isFinite(value) || value === 0) return '₹ 0';
  if (Math.abs(value) >= 100_000) return `₹ ${(value / 100_000).toFixed(1)} L`;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDay(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function isWfhType(name: string) {
  return /wfh|work from home|work-from-home/i.test(name);
}
