import { RefreshCw, ServerCog, Sparkles } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { INSIGHT_KIND_META } from '../constants/analytics.constants';
import { useInsights } from '../hooks/useAnalytics';

/** Narrative insights written by the backend's AI service; the browser never calls the model. */
export function InsightsCard() {
  const format = useFormatters();
  const insights = useInsights();

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="size-4 text-violet" aria-hidden />
            AI insights
          </CardTitle>
          <CardDescription className="text-[13px]">
            {insights.data
              ? `Updated ${format.dateTime(insights.data.generatedAt)}`
              : 'What stands out in the workforce data'}
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Regenerate insights"
          disabled={insights.isFetching}
          onClick={() => void insights.refetch()}
        >
          <RefreshCw className={cn(insights.isFetching && 'animate-spin')} aria-hidden />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <QueryState query={insights} loading={<LoadingState rows={4} />}>
          {(loaded) => (
            <ul className="space-y-4">
              {loaded.insights.map((insight) => {
                const meta = INSIGHT_KIND_META[insight.kind];
                return (
                  <li key={insight.id} className="flex gap-3">
                    <span
                      aria-hidden
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        TONE_STYLES[meta.tone].solid,
                      )}
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[13px] font-semibold">{insight.title}</p>
                      <p className="text-[13px] text-muted-foreground">{insight.detail}</p>
                      <StatusBadge
                        tone={meta.tone}
                        label={meta.label}
                        dot={false}
                        className="h-5 px-2 text-[11px]"
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </QueryState>
        <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <ServerCog className="mt-px size-4 shrink-0" aria-hidden />
          Generated on the server from aggregated, de-identified figures. Model access and keys are
          managed on the server and never reach this page.
        </p>
      </CardContent>
    </Card>
  );
}
