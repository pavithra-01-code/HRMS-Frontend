import type { StatusTone } from '@/components/common/StatusBadge';

export function toISODate(value?: string | null) {
  if (!value) return '';
  return value.slice(0, 10);
}

export function displayDate(value?: string | null) {
  if (!value) return '';
  const iso = toISODate(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return value;
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function displayDateTime(value?: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ageFrom(value?: string | null) {
  const iso = toISODate(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  const birth = new Date(year, month - 1, day);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  ) {
    age -= 1;
  }
  return age >= 0 && age < 130 ? String(age) : '';
}

export function formatAddress(parts: Array<string | null | undefined>) {
  return parts.map((part) => part?.trim()).filter(Boolean).join(', ');
}

export function hasValue(value?: string | null) {
  return Boolean(value?.trim());
}

export function show(value?: string | null) {
  return value?.trim() || '—';
}

/** Turns API enums like FullTime into "Full Time". */
export function displayText(value?: string | null) {
  const text = value?.trim();
  if (!text) return '';
  return text.replace(/([a-z])([A-Z])/g, '$1 $2');
}

export function statusToneOf(status?: string | null): StatusTone {
  const value = (status ?? '').toLowerCase();
  if (value.includes('active') || value.includes('confirm')) return 'success';
  if (value.includes('probation')) return 'warning';
  if (value.includes('inactive') || value.includes('terminat') || value.includes('resign')) {
    return 'danger';
  }
  return 'neutral';
}

export function cellValue(value: unknown, kind?: 'date' | 'bool' | 'file' | 'end') {
  if (kind === 'bool') return value === true ? 'Yes' : 'No';
  if (kind === 'date') return displayDate(typeof value === 'string' ? value : null) || '—';
  if (kind === 'end') return value ? displayDate(String(value)) : 'Present';
  if (kind === 'file') return value ? 'Attached' : '—';
  if (value == null) return '—';
  return show(String(value));
}

export const nativeFieldClass =
  'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none [color-scheme:light] dark:[color-scheme:dark] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30';

export function emptyToNull(value: unknown) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}
