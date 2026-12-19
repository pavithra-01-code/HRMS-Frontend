import { BarChart } from '@/components/charts/BarChart';
import { ChartCard } from '@/components/charts/ChartCard';
import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { useEmployeeStats } from '../../hooks/useEmployeeStats';

const SERIES = [{ key: 'count', label: 'Employees' }];
const KPI_TONE_CYCLE: MetricTone[] = ['info', 'violet', 'warning', 'success'];

function Stat({ label, value, toneIndex = 0 }: { label: string; value: string; toneIndex?: number }) {
  return (
    <MetricCard
      label={label}
      value={value}
      tone={KPI_TONE_CYCLE[toneIndex % KPI_TONE_CYCLE.length]}
    />
  );
}

export default function HeadcountWidget() {
  const stats = useEmployeeStats();
  const format = useFormatters();

  return (
    <ChartCard title="Headcount" description="Current workforce by department">
      <QueryState query={stats} loading={<LoadingState rows={4} />}>
        {(data) => (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Total" value={format.number(data.total)} toneIndex={0} />
              <Stat label="Active" value={format.number(data.active)} toneIndex={1} />
              <Stat label="On probation" value={format.number(data.onProbation)} toneIndex={2} />
              <Stat label="Joined this month" value={format.number(data.joinedThisMonth)} toneIndex={3} />
            </div>
            <BarChart data={data.byDepartment} xKey="department" series={SERIES} />
          </div>
        )}
      </QueryState>
    </ChartCard>
  );
}
