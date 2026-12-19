import type { LucideIcon } from 'lucide-react';

import { Sparkline } from '@/components/charts/Sparkline';
import { Skeleton } from '@/components/ui/skeleton';
import { useT } from '@/i18n/useTranslate';
import { cn } from '@/utils/cn';

import { MetricCard } from './MetricCard';
import { toneStyle, type AccentTone } from './tones';
import { TrendBadge } from './TrendBadge';

interface KpiCardProps {
  label: string;
  value: string;
  /** Shown after the value in a lighter weight, e.g. "/ 138". */
  suffix?: string;
  icon?: LucideIcon;
  /** Colour of the border / labels and the sparkline. */
  tone?: AccentTone;
  /** Percentage change against the previous period. */
  change?: number;
  /** Rising is bad news for this figure (e.g. absences). */
  invertChange?: boolean;
  trend?: readonly number[];
  /** The previous period's trend; draws a comparison line and a legend. */
  previousTrend?: readonly number[];
  /** Legend and tooltip names for `trend` and `previousTrend`. */
  trendLabels?: { current: string; previous: string };
  /** Tooltip heading for a trend point, from its 1-based position. */
  trendPointLabel?: (position: number) => string;
  footnote?: string;
  className?: string;
}

const MONTH_TREND_LABELS = { current: 'This month', previous: 'Last month' };

export function KpiCardSkeleton() {
  return (
    <div className="h-full rounded-xl border border-border/60 bg-muted/30 px-4 py-3" role="status" aria-label="Loading…">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-2 h-8 w-20" />
      <Skeleton className="mt-2 h-3 w-28" />
    </div>
  );
}

/** Headline figure — shared MetricCard shell (label · value · note). */
export function KpiCard({
  label,
  value,
  suffix,
  icon,
  tone = 'primary',
  change,
  invertChange,
  trend,
  previousTrend,
  trendLabels = MONTH_TREND_LABELS,
  trendPointLabel = (day) => `Day ${day}`,
  footnote,
  className,
}: KpiCardProps) {
  const style = toneStyle(tone);
  const compare = previousTrend !== undefined && previousTrend.length > 0;
  const t = useT();

  return (
    <MetricCard
      label={label}
      value={
        <>
          {value}
          {suffix ? (
            <span className="ml-1 text-sm font-normal tracking-normal text-muted-foreground">{suffix}</span>
          ) : null}
        </>
      }
      note={footnote}
      tone={tone}
      icon={icon}
      className={cn(className)}
      action={change !== undefined ? <TrendBadge change={change} invert={invertChange} /> : undefined}
    >
      {trend && trend.length > 1 ? (
        <Sparkline
          values={trend}
          previous={previousTrend}
          labels={{ current: t(trendLabels.current), previous: t(trendLabels.previous) }}
          pointLabel={trendPointLabel}
          color={style.color}
          height={40}
          className="mt-2"
        />
      ) : null}
      {trend && compare ? (
        <div className="mt-1.5 flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: style.color }} aria-hidden />
            {t(trendLabels.current)}
          </span>
          <span className="flex items-center gap-1">
            <span
              className="w-3 border-t-2 border-dashed opacity-60"
              style={{ borderColor: style.color }}
              aria-hidden
            />
            {t(trendLabels.previous)}
          </span>
        </div>
      ) : null}
    </MetricCard>
  );
}
