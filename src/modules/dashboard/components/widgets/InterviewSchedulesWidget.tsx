import { CalendarDays, Clock } from 'lucide-react';
import { Link } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { DASHBOARD_LINKS } from '../../constants/dashboard.constants';
import { useOrganisationOverview } from '../../hooks/useDashboardData';

const AVATAR_RING = 'ring-2 ring-muted';
const TIME_PATTERN = 'hh:mm a';

/** Upcoming candidate interviews with a link to join each call. */
export default function InterviewSchedulesWidget() {
  const overview = useOrganisationOverview();
  const format = useFormatters();

  return (
    <ChartCard
      title="Schedules"
      action={
        <Button asChild variant="outline" size="sm" className="h-8 rounded-lg text-xs">
          <Link to={DASHBOARD_LINKS.recruitment}>View All</Link>
        </Button>
      }
    >
      <QueryState
        query={overview}
        loading={<LoadingState rows={2} />}
        isEmpty={(data) => data.interviews.length === 0}
        empty={<EmptyState title="No interviews scheduled" className="my-auto" />}
      >
        {({ interviews }) => (
          <ul className="flex flex-1 flex-col gap-3">
            {interviews.map((interview) => {
              const extra = interview.participantCount - interview.participants.length;
              return (
                <li key={interview.id} className="space-y-3 rounded-xl bg-muted/60 p-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-medium text-background">
                      {interview.role}
                    </span>
                    <p className="text-sm font-semibold">{interview.title}</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" aria-hidden />
                        {format.pattern(interview.start, 'EEE, d MMM yyyy')}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" aria-hidden />
                        {format.pattern(interview.start, TIME_PATTERN)} –{' '}
                        {format.pattern(interview.end, TIME_PATTERN)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                    <div className="flex -space-x-1.5">
                      {interview.participants.map((person) => (
                        <PreviewableEmployeeAvatar
                          key={person.id}
                          name={person.fullName}
                          src={person.avatarUrl}
                          size="sm"
                          className={AVATAR_RING}
                          employee={person}
                        />
                      ))}
                      {extra > 0 && (
                        <span
                          className={`flex size-7 items-center justify-center rounded-full bg-warning text-[10px] font-semibold text-warning-foreground ${AVATAR_RING}`}
                        >
                          +{extra}
                        </span>
                      )}
                    </div>
                    <Button asChild variant="outline" size="sm" className="bg-card">
                      <a href={interview.meetingUrl} target="_blank" rel="noreferrer">
                        Join Meeting
                      </a>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
    </ChartCard>
  );
}
