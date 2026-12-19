import { Eye, Loader2, Square } from 'lucide-react';

import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { useNow } from '@/hooks/common/useNow';

import type { ImpersonationSession } from '../../types/impersonation.types';
import { formatCountdown, remainingSeconds } from '../../utils/impersonation';

interface ActiveSessionBannerProps {
  session: ImpersonationSession;
  ending: boolean;
  onEnd: () => void;
}

/** The admin's running session with a live countdown; disappears when it expires. */
export function ActiveSessionBanner({ session, ending, onEnd }: ActiveSessionBannerProps) {
  const now = useNow();
  const remaining = remainingSeconds(session, now);
  if (remaining <= 0) return null;

  return (
    <section
      aria-label="Active impersonation session"
      className="flex flex-col gap-4 rounded-xl border border-warning/40 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="relative shrink-0">
          <PreviewableEmployeeAvatar
            name={session.target.fullName}
            src={session.target.avatarUrl}
            designation={session.target.roleName}
          />
          <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-warning text-warning-foreground ring-2 ring-card">
            <Eye className="size-3" aria-hidden />
          </span>
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-semibold">Viewing as {session.target.fullName} · read-only</p>
          <p className="truncate text-xs text-muted-foreground" title={session.reason}>
            {session.ticketRef ? `${session.ticketRef} · ` : ''}
            {session.reason}
          </p>
          <p className="text-xs text-muted-foreground">
            Recorded and {session.target.fullName} notified. A real backend opens their workspace
            read-only in a separate tab; here you stay signed in as yourself.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <div className="text-right">
          <p
            className="font-mono text-xl font-semibold tabular-nums"
            aria-live="off"
            aria-label="Time left"
          >
            {formatCountdown(remaining)}
          </p>
          <p className="text-[11px] text-muted-foreground">left of {session.durationMinutes} min</p>
        </div>
        <Button variant="destructive" onClick={onEnd} disabled={ending}>
          {ending ? <Loader2 className="animate-spin" aria-hidden /> : <Square aria-hidden />}
          End session
        </Button>
      </div>
    </section>
  );
}
