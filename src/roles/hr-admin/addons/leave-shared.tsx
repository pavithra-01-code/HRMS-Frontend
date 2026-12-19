import { ProgressCell } from '@/components/common/ProgressCell';
import { TONE_STYLES } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import type { LeaveKind } from './leave-meta';

export function LeaveTile({ kind, className }: { kind: LeaveKind; className?: string }) {
  const Icon = kind.icon;
  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-lg',
        TONE_STYLES[kind.tone].soft,
        className,
      )}
    >
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

/** Column header with the leave type's icon. */
export function LeaveHeader({ kind }: { kind: LeaveKind }) {
  const Icon = kind.icon;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          'flex size-5 items-center justify-center rounded',
          TONE_STYLES[kind.tone].soft,
        )}
      >
        <Icon className="size-3" aria-hidden />
      </span>
      {kind.short}
    </span>
  );
}

/** A coloured chip such as "CL 8". */
export function LeaveChip({ kind, name, days }: { kind?: LeaveKind; name: string; days: number }) {
  const Icon = kind?.icon;
  return (
    <span
      title={kind?.label ?? name}
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap',
        kind ? TONE_STYLES[kind.tone].soft : 'bg-muted text-muted-foreground',
      )}
    >
      {Icon && <Icon className="size-3" aria-hidden />}
      {kind?.code ?? name}
      <span className="font-semibold tabular-nums">{days}</span>
    </span>
  );
}

/** Days left of a leave type as a ring in the type's colour; the number turns red when low. */
export function BalanceRing({
  kind,
  available,
  used,
  quota,
  owner,
  watched = true,
}: {
  kind: LeaveKind;
  available: number;
  used: number;
  quota: number;
  owner: string;
  /** Whether a low balance is flagged in red. */
  watched?: boolean;
}) {
  const low = watched && available <= Math.max(1, quota * 0.2);
  return (
    <ProgressCell
      value={quota ? (available / quota) * 100 : 0}
      label={`${owner} ${kind.label}: ${available} of ${quota} days left`}
      fillClassName={TONE_STYLES[kind.tone].solid}
      center={<span className={cn(low && 'text-destructive')}>{available}</span>}
    >
      <span className="block whitespace-nowrap">of {quota} days</span>
      <span className="block whitespace-nowrap">
        <span className="font-medium text-foreground tabular-nums">{used}</span> used
      </span>
    </ProgressCell>
  );
}
