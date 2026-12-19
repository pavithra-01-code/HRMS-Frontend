import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

import { Sparkline } from '@/components/charts/Sparkline';
import { MetricCard } from '@/components/common/MetricCard';
import { TrendBadge } from '@/components/common/TrendBadge';
import { toneStyle, type AccentTone } from '@/components/common/tones';
import { useT } from '@/i18n/useTranslate';
import { cn } from '@/utils/cn';

const MONTH_TREND_LABELS = { current: 'This month', previous: 'Last month' };

interface DashboardStatProps {
  label: string;
  value: string;
  footnote?: string;
  icon: LucideIcon;
  tone?: AccentTone;
  /** Percentage change, shown with the shared trend badge. */
  change?: number;
  invertChange?: boolean;
  /** Daily values so far this month. */
  trend?: readonly number[];
  /** The same days last month, drawn as a dashed comparison line. */
  previousTrend?: readonly number[];
  /** Navigate when the card is activated. */
  href?: string;
  /** Open a drawer / run a custom action instead of navigating. */
  onClick?: () => void;
  /** Compact keeps the same MetricCard shell (API compat). */
  compact?: boolean;
}

/** Home KPI tile — shared MetricCard template. */
export function DashboardStat({
  label,
  value,
  footnote,
  icon,
  tone = 'primary',
  change,
  invertChange,
  trend,
  previousTrend,
  href,
  onClick,
  compact = false,
}: DashboardStatProps) {
  void compact;
  const style = toneStyle(tone);
  const compare = previousTrend !== undefined && previousTrend.length > 0;
  const t = useT();

  const card = (
    <MetricCard
      label={label}
      value={value}
      note={footnote}
      tone={tone}
      icon={icon}
      onClick={onClick}
      className={cn('w-full')}
      action={change !== undefined ? <TrendBadge change={change} invert={invertChange} /> : undefined}
    >
      {trend && trend.length > 1 ? (
        <Sparkline
          values={trend}
          previous={previousTrend}
          labels={{
            current: t(MONTH_TREND_LABELS.current),
            previous: t(MONTH_TREND_LABELS.previous),
          }}
          pointLabel={(day) => `Day ${day}`}
          color={style.color}
          height={44}
          className="mt-2 min-h-[44px] w-full"
        />
      ) : null}
      {trend && compare ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] leading-4 text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: style.color }} />
            {t(MONTH_TREND_LABELS.current)}
          </span>
          <span className="flex items-center gap-1">
            <span
              className="w-3 shrink-0 border-t-2 border-dashed opacity-60"
              style={{ borderColor: style.color }}
            />
            {t(MONTH_TREND_LABELS.previous)}
          </span>
        </div>
      ) : null}
    </MetricCard>
  );

  if (onClick || !href) return card;

  return (
    <Link
      to={href}
      className="block h-full min-w-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`${label}: ${value}`}
    >
      {card}
    </Link>
  );
}
