import { Globe2 } from 'lucide-react';

import { cn } from '@/utils/cn';

export function PackStatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const styles =
    normalized === 'published'
      ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
      : normalized === 'archived'
        ? 'border-[var(--gob-border-strong)] bg-[var(--gob-bg-secondary)] text-[var(--gob-text-muted)]'
        : 'border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold-light)]';

  return (
    <span
      className={cn(
        'inline-flex min-w-[74px] items-center justify-center rounded-md border px-2 py-0.5 text-[11px] font-medium',
        styles,
      )}
    >
      {status}
    </span>
  );
}

/** Normalize aliases (INDIA/UAE) to ISO-ish codes used across GOB UI. */
export function normalizeCountryCode(raw?: string | null): string {
  const upper = (raw ?? '').trim().toUpperCase();
  if (!upper) return '';
  if (upper === 'INDIA' || upper === 'IND' || upper === 'IN') return 'IN';
  if (upper === 'UAE' || upper === 'ARE' || upper === 'UNITED ARAB EMIRATES' || upper === 'AE')
    return 'AE';
  return upper;
}

export function CountryFlagIcon({
  countryCode,
  size = 'sm',
  className,
}: {
  countryCode: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const cc = normalizeCountryCode(countryCode);
  const dim = size === 'md' ? 'h-5 w-7 rounded' : 'h-3.5 w-5 rounded-[3px]';

  if (cc === 'IN') {
    return (
      <span
        aria-hidden
        className={cn(
          'inline-flex shrink-0 flex-col overflow-hidden border border-white/15',
          dim,
          className,
        )}
      >
        <span className="h-1/3 w-full bg-[#FF9933]" />
        <span className="flex h-1/3 w-full items-center justify-center bg-white">
          <span className="size-1 rounded-full bg-[#000080]" />
        </span>
        <span className="h-1/3 w-full bg-[#138808]" />
      </span>
    );
  }

  if (cc === 'AE') {
    return (
      <span
        aria-hidden
        className={cn(
          'inline-flex shrink-0 overflow-hidden border border-white/15',
          dim,
          className,
        )}
      >
        <span className="h-full w-1/4 bg-[#FF0000]" />
        <span className="flex h-full w-3/4 flex-col">
          <span className="h-1/3 w-full bg-[#00732F]" />
          <span className="h-1/3 w-full bg-white" />
          <span className="h-1/3 w-full bg-[var(--gob-bg-secondary)]" />
        </span>
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center border border-[var(--gob-gold-soft-border)] bg-[var(--gob-gold-soft)] text-[var(--gob-gold)]',
        size === 'md' ? 'size-6 rounded-md' : 'size-4 rounded',
        className,
      )}
    >
      <Globe2 className={size === 'md' ? 'size-3.5' : 'size-2.5'} />
    </span>
  );
}
