import { useState } from 'react';

import { BarChart } from '@/components/charts/BarChart';
import { LineChart } from '@/components/charts/LineChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFormatters } from '@/hooks/ui/useFormatters';

import type { HeadcountMonth } from '../types/reports.types';

const VIEWS = { HEADCOUNT: 'HEADCOUNT', MOVEMENT: 'MOVEMENT' } as const;
type View = (typeof VIEWS)[keyof typeof VIEWS];

const HEADCOUNT_SERIES = [{ key: 'headcount', label: 'Headcount', color: 'var(--primary)' }];
const MOVEMENT_SERIES = [
  { key: 'joiners', label: 'Joiners', color: 'var(--success)' },
  { key: 'leavers', label: 'Leavers', color: 'var(--destructive)' },
];

export function WorkforceTrendCard({ trend }: { trend: readonly HeadcountMonth[] }) {
  const format = useFormatters();
  const [view, setView] = useState<View>(VIEWS.HEADCOUNT);
  const data = trend.map(({ month, headcount, joiners, leavers }) => ({
    label: format.pattern(`${month}-01`, 'MMM'),
    headcount,
    joiners,
    leavers,
  }));

  return (
    <ChartCard
      title="Workforce trend"
      description={`Last ${trend.length} months, month-end figures`}
      action={
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList>
            <TabsTrigger value={VIEWS.HEADCOUNT}>Headcount</TabsTrigger>
            <TabsTrigger value={VIEWS.MOVEMENT}>Movement</TabsTrigger>
          </TabsList>
        </Tabs>
      }
    >
      {view === VIEWS.HEADCOUNT ? (
        <LineChart data={data} xKey="label" series={HEADCOUNT_SERIES} height={270} />
      ) : (
        <BarChart data={data} xKey="label" series={MOVEMENT_SERIES} height={270} />
      )}
    </ChartCard>
  );
}
