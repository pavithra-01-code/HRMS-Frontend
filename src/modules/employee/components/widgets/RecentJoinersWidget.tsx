import { ChartCard } from '@/components/charts/ChartCard';
import { DashboardFeed } from '@/components/common/DashboardFeed';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { EMPLOYEE_ROUTES } from '../../constants/employee.constants';
import { useEmployeeStats } from '../../hooks/useEmployeeStats';

export default function RecentJoinersWidget() {
  const stats = useEmployeeStats();
  const format = useFormatters();

  return (
    <ChartCard title="Recent joiners" description="Latest people to join">
      <QueryState
        query={stats}
        loading={<LoadingState rows={4} />}
        isEmpty={(data) => data.recentJoiners.length === 0}
        empty={<EmptyState title="No recent joiners" />}
      >
        {(data) => (
          <DashboardFeed
            emptyTitle="No recent joiners"
            actionLabel="Open"
            items={data.recentJoiners.map((joiner) => ({
              id: joiner.id,
              title: joiner.fullName,
              subtitle: joiner.designation,
              meta: format.date(joiner.dateOfJoining),
              href: EMPLOYEE_ROUTES.detail(joiner.id),
              avatar: (
                <PreviewableEmployeeAvatar
                  name={joiner.fullName}
                  src={joiner.avatarUrl}
                  size="sm"
                  employee={joiner}
                />
              ),
            }))}
          />
        )}
      </QueryState>
    </ChartCard>
  );
}
