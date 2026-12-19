import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/utils/cn';

import type { GlobalPayrollConfigurationReadiness } from '@/services/hrms/globalPayroll';

interface ConfigurationReadinessProps {
  readiness?: GlobalPayrollConfigurationReadiness | null;
}

export function ConfigurationReadiness({ readiness }: ConfigurationReadinessProps) {
  if (!readiness) return null;

  const percent = Math.max(0, Math.min(100, readiness.percentComplete));
  const ready = readiness.isReady;

  return (
    <div className="space-y-2.5 rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-foreground">Configuration Readiness</p>
          <p className="text-xs text-muted-foreground">
            {readiness.completedCount}/{readiness.mandatoryTotal} mandatory complete ·{' '}
            {readiness.pendingCount} pending
          </p>
        </div>
        <StatusBadge
          label={`${percent}%`}
          tone={ready ? 'success' : percent > 0 ? 'warning' : 'neutral'}
          dot={false}
        />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            ready ? 'bg-emerald-500' : percent > 0 ? 'bg-amber-500' : 'bg-muted-foreground/40',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p
        className={cn(
          'rounded-lg px-2.5 py-2 text-xs leading-snug',
          ready
            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'bg-muted text-muted-foreground',
        )}
      >
        {readiness.message}
      </p>
    </div>
  );
}
