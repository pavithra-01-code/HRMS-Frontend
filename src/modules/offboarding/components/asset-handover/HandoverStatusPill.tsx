import { AlertTriangle, CheckCircle2, CircleDashed, Clock3, ShieldAlert } from 'lucide-react';

import { HANDOVER_STATUS } from '@/modules/offboarding/utils/assetHandoverStatus';
import { cn } from '@/utils/cn';

const STYLES: Record<
  string,
  { icon: typeof Clock3; className: string }
> = {
  [HANDOVER_STATUS.notStarted]: {
    icon: CircleDashed,
    className: 'border-muted-foreground/30 bg-muted text-muted-foreground',
  },
  [HANDOVER_STATUS.inProgress]: {
    icon: Clock3,
    className: 'border-info/40 bg-info/15 text-info',
  },
  [HANDOVER_STATUS.pendingVerification]: {
    icon: ShieldAlert,
    className: 'border-warning/40 bg-warning/15 text-warning',
  },
  [HANDOVER_STATUS.cleared]: {
    icon: CheckCircle2,
    className: 'border-success/40 bg-success/15 text-success',
  },
  Exceptions: {
    icon: AlertTriangle,
    className: 'border-destructive/40 bg-destructive/15 text-destructive',
  },
};

export function resolveBoardHandoverStatus(row: {
  handoverStatus: string;
  exceptionCount: number;
}): string {
  if (row.exceptionCount > 0 && row.handoverStatus !== HANDOVER_STATUS.cleared) {
    // Keep pending verification visible; otherwise surface exceptions.
    if (row.handoverStatus === HANDOVER_STATUS.pendingVerification) return row.handoverStatus;
    return 'Exceptions';
  }
  return row.handoverStatus || HANDOVER_STATUS.notStarted;
}

/** Mockup-style handover status chip (icon + full label, no truncation). */
export function HandoverStatusPill({ status, className }: { status: string; className?: string }) {
  const style = STYLES[status] ??
    STYLES[HANDOVER_STATUS.notStarted] ?? {
      icon: CircleDashed,
      className: 'border-muted-foreground/30 bg-muted text-muted-foreground',
    };
  const Icon = style.icon;
  return (
    <span
      className={cn(
        'inline-flex max-w-none items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium',
        style.className,
        className,
      )}
      title={status}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {status}
    </span>
  );
}
