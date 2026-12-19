import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES, toneFor, type AccentTone } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import { AddonPerson } from './kit';
import { PAY_STATUS_TONES, formatDay, num, personDetail, rupees } from './payroll-meta';

export function Muted() {
  return <span className="text-muted-foreground">—</span>;
}

export function PayStatus({ status }: { status: string | undefined }) {
  if (!status || status === '—') return <Muted />;
  return <StatusBadge label={status} tone={PAY_STATUS_TONES[status] ?? 'neutral'} />;
}

/** Icon tile with a title and a muted second line. */
export function TitleCell({
  icon: Icon,
  tone,
  title,
  detail,
}: {
  icon: LucideIcon;
  tone?: AccentTone;
  title: string | undefined;
  detail?: string;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-lg',
          TONE_STYLES[tone ?? toneFor(title ?? '')].soft,
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium">{title || '—'}</p>
        {detail && <p className="truncate text-xs text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}

/** Soft coloured chip for a category, e.g. a department or component kind. */
export function Chip({
  label,
  tone,
  icon: Icon,
}: {
  label: string | undefined;
  tone?: AccentTone;
  icon?: LucideIcon;
}) {
  if (!label || label === '—') return <Muted />;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_STYLES[tone ?? toneFor(label)].soft,
      )}
    >
      {Icon && <Icon className="size-3" aria-hidden />}
      {label}
    </span>
  );
}

/** Amount in rupees with an optional muted line under it. */
export function Money({
  value,
  detail,
  sign,
  strong,
}: {
  value: string | undefined;
  detail?: string;
  sign?: '+' | '−';
  strong?: boolean;
}) {
  if (!value || value === '—') return <Muted />;
  return (
    <div className="whitespace-nowrap">
      <p
        className={cn(
          'text-sm tabular-nums',
          strong && 'font-semibold',
          sign === '+' && 'text-success',
        )}
      >
        {sign && `${sign} `}
        {rupees(num(value))}
      </p>
      {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}

/** Month-on-month change; up in the info tone, down muted. */
export function Change({ current, previous }: { current: number; previous: number }) {
  if (!previous) return <Muted />;
  const change = ((current - previous) / previous) * 100;
  const up = change >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums',
        up ? TONE_STYLES.info.soft : 'bg-muted text-muted-foreground',
      )}
    >
      <Icon className="size-3" aria-hidden />
      {Math.abs(change).toFixed(1)}%
    </span>
  );
}

export function PersonCell({ name, detail }: { name: string | undefined; detail?: string }) {
  if (!name || name === '—') return <Muted />;
  return <AddonPerson name={name} detail={detail ?? personDetail(name)} />;
}

export function DateCell({ value, detail }: { value: string | undefined; detail?: string }) {
  if (!value || value === '—') return <Muted />;
  return (
    <div className="whitespace-nowrap">
      <p className="text-sm tabular-nums">{formatDay(value)}</p>
      {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}
