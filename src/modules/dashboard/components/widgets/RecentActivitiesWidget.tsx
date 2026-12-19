import { Link } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { DashboardFeed } from '@/components/common/DashboardFeed';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { DASHBOARD_LINKS } from '../../constants/dashboard.constants';
import { useOrganisationOverview } from '../../hooks/useDashboardData';

/** What people did most recently across the organisation. */
export default function RecentActivitiesWidget() {
  const overview = useOrganisationOverview();
  const format = useFormatters();

  return (
    <ChartCard
      title="Recent Activities"
      action={
        <Button asChild variant="outline" size="sm" className="h-8 rounded-lg text-xs">
          <Link to={DASHBOARD_LINKS.reports}>View All</Link>
        </Button>
      }
    >
      <QueryState
        query={overview}
        loading={<LoadingState rows={6} />}
        isEmpty={(data) => data.activities.length === 0}
        empty={<EmptyState title="No recent activity" className="my-auto" />}
      >
        {({ activities }) => (
          <DashboardFeed
            emptyTitle="No recent activity"
            items={activities.map((activity) => ({
              id: activity.id,
              title: activity.actor.fullName,
              subtitle: activity.target
                ? `${activity.action} ${activity.target}`
                : activity.action,
              meta: format.pattern(activity.at, 'hh:mm a'),
              avatar: (
                <PreviewableEmployeeAvatar
                  name={activity.actor.fullName}
                  src={activity.actor.avatarUrl}
                  className="size-10 shrink-0"
                  employee={activity.actor}
                />
              ),
            }))}
          />
        )}
      </QueryState>
    </ChartCard>
  );
}
