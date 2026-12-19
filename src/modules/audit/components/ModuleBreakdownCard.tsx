import { ScrollText } from 'lucide-react';

import { ProgressBar } from '@/components/common/ProgressBar';
import { TONE_STYLES, toneFor } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { AUDIT_MODULE_LABELS } from '../constants/audit.constants';
import type { AuditSummary } from '../types/audit.types';

/** Share of events per module for the current filters. */
export function ModuleBreakdownCard({ summary }: { summary: AuditSummary }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Events by module</CardTitle>
        <CardDescription className="text-[13px]">
          Where activity happened in this period
        </CardDescription>
      </CardHeader>
      <CardContent>
        {summary.byModule.length === 0 ? (
          <EmptyState icon={ScrollText} title="No activity" />
        ) : (
          <ul className="space-y-3.5">
            {summary.byModule.map(({ module, count }) => {
              const share = summary.total ? Math.round((count / summary.total) * 100) : 0;
              return (
                <li key={module} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium">{AUDIT_MODULE_LABELS[module]}</span>
                    <span className="shrink-0 tabular-nums">
                      <span className="text-xs text-muted-foreground">{share}% · </span>
                      <span className="font-semibold">{count}</span>
                    </span>
                  </div>
                  <ProgressBar
                    value={share}
                    label={`${AUDIT_MODULE_LABELS[module]} share of events`}
                    barClassName={TONE_STYLES[toneFor(module)].solid}
                    minVisible={2}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
