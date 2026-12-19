import { Users } from 'lucide-react';

import { KpiCard, KpiCardSkeleton } from '@/components/common/KpiCard';
import { QueryState } from '@/components/feedback/QueryState';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { useEmployeeStats } from '../../hooks/useEmployeeStats';

export default function TotalEmployeesWidget() {
  const stats = useEmployeeStats();
  const format = useFormatters();

  return (
    <QueryState query={stats} loading={<KpiCardSkeleton />}>
      {(data) => (
        <KpiCard
          icon={Users}
          tone="primary"
          label="Total Employees"
          value={format.number(data.total)}
          change={data.totalChange}
          trend={data.headcountTrend.thisMonth}
          previousTrend={data.headcountTrend.lastMonth}
          footnote={`${format.number(data.joinedThisMonth)} joined this month`}
        />
      )}
    </QueryState>
  );
}
