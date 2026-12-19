import { Clock, MapPin } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNow } from '@/hooks/common/useNow';
import { flattenNavigation, useNavigation } from '@/hooks/modules/useNavigation';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { DASHBOARD_LINKS } from '../../constants/dashboard.constants';
import { useMyDay, usePunch } from '../../hooks/useDashboardData';

export default function MyAttendanceWidget() {
  const myDay = useMyDay();
  const punch = usePunch();
  const [note, setNote] = useState('');
  const now = useNow();
  const format = useFormatters();
  const canOpenDetails = flattenNavigation(useNavigation()).some(
    (item) => item.path === DASHBOARD_LINKS.myAttendance,
  );

  return (
    <ChartCard
      title="My Attendance"
      action={
        canOpenDetails && (
          <Button asChild variant="link" size="sm" className="h-auto p-0 font-semibold">
            <Link to={DASHBOARD_LINKS.myAttendance}>Details</Link>
          </Button>
        )
      }
    >
      <QueryState query={myDay} loading={<LoadingState rows={4} />}>
        {({ attendance }) => {
          const clockedIn = attendance.clockedInAt !== null;
          return (
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex h-10 items-center justify-between rounded-lg bg-muted/60 px-3 text-[13px]">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4" aria-hidden />
                  {attendance.location}
                </span>
                <span className="font-semibold">
                  {format.number(attendance.distanceMeters)}m from office
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-2.5 text-center">
                <p className="text-xs text-muted-foreground">
                  {format.pattern(now, 'EEEE, d MMMM yyyy')}
                </p>
                <p
                  className="w-full text-[42px] leading-none font-bold tracking-tight tabular-nums"
                  aria-live="off"
                >
                  {format.pattern(now, 'HH : mm : ss')}
                </p>
                <StatusBadge
                  tone={clockedIn ? 'success' : 'neutral'}
                  label={
                    clockedIn
                      ? `Clocked in at ${format.time(attendance.clockedInAt)}`
                      : 'Not clocked in'
                  }
                  className="mx-auto"
                />
              </div>
              <Input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Add notes for today…"
                aria-label="Attendance note"
                className="h-10"
              />
              <Button
                className="h-11 w-full"
                disabled={punch.isPending}
                onClick={() => punch.mutate({ note }, { onSuccess: () => setNote('') })}
              >
                <Clock />
                {clockedIn ? `Clock Out — ${format.time(attendance.shiftEndsAt)}` : 'Clock In'}
              </Button>
            </div>
          );
        }}
      </QueryState>
    </ChartCard>
  );
}
