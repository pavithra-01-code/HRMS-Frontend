import type { LucideIcon } from 'lucide-react';

import { KpiCard, KpiCardSkeleton } from '@/components/common/KpiCard';
import type { AccentTone } from '@/components/common/tones';
import { QueryState } from '@/components/feedback/QueryState';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { useOrganisationOverview } from '../hooks/useDashboardData';
import type { OrganisationOverview } from '../types/dashboard.types';

type KpiKey = 'presentToday' | 'onLeaveAbsent' | 'openPositions';

interface OrganisationKpiProps {
  metric: KpiKey;
  label: string;
  icon: LucideIcon;
  tone: AccentTone;
  /** A rise is bad news (e.g. absences). */
  invertChange?: boolean;
}

export function OrganisationKpi({ metric, label, icon, tone, invertChange }: OrganisationKpiProps) {
  const overview = useOrganisationOverview();
  const format = useFormatters();

  return (
    <QueryState query={overview} loading={<KpiCardSkeleton />}>
      {(data: OrganisationOverview) => {
        const kpi = data[metric];
        return (
          <KpiCard
            icon={icon}
            tone={tone}
            label={label}
            value={format.number(kpi.value)}
            suffix={kpi.outOf === undefined ? undefined : `/ ${format.number(kpi.outOf)}`}
            change={kpi.change}
            invertChange={invertChange}
            trend={kpi.trend.thisMonth}
            previousTrend={kpi.trend.lastMonth}
            footnote={kpi.note}
          />
        );
      }}
    </QueryState>
  );
}
