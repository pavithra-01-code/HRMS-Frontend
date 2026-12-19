import { Link } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { EMPLOYEE_ROUTES, WORK_MODE_META } from '../../constants/employee.constants';
import { useEmployeeStats } from '../../hooks/useEmployeeStats';

export default function WorkforceDistributionWidget() {
  const stats = useEmployeeStats();
  const format = useFormatters();

  return (
    <ChartCard
      title="Workforce Distribution"
      description="By work arrangement"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0 font-semibold">
          <Link to={EMPLOYEE_ROUTES.list}>Details</Link>
        </Button>
      }
    >
      <QueryState
        query={stats}
        loading={<LoadingState rows={4} />}
        isEmpty={(data) => data.total === 0}
        empty={<EmptyState title="No employees yet" />}
      >
        {(data) => {
          const slices = data.byWorkMode.map(({ mode, count }) => ({
            key: mode,
            label: WORK_MODE_META[mode].label,
            value: count,
            color: TONE_STYLES[WORK_MODE_META[mode].tone].color,
          }));
          return (
            <PieBreakdown
              data={slices}
              centerLabel={{ value: format.number(data.total), caption: 'Employees' }}
            />
          );
        }}
      </QueryState>
    </ChartCard>
  );
}
