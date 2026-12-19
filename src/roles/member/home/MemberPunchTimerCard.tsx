import { Link } from 'react-router';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';

import { SectionCard } from '../components/SectionCard';

/** Demo check-in: 9:39 AM local, general shift (reference employee portal). */
const CHECK_IN_MINUTES = 9 * 60 + 39;
const BREAK_DISPLAY = '00:34';

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

function secondsWorkedSinceCheckIn(now: Date) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setMinutes(CHECK_IN_MINUTES);
  if (now.getTime() < start.getTime()) return 0;
  return Math.floor((now.getTime() - start.getTime()) / 1000);
}

export function MemberPunchTimerCard() {
  const [seconds, setSeconds] = useState(() => secondsWorkedSinceCheckIn(new Date()));

  useEffect(() => {
    const tick = () => setSeconds(secondsWorkedSinceCheckIn(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <SectionCard
      title="Today's attendance"
      description="Chennai office · in geofence · General shift"
      action={
        <Button variant="ghost" size="sm" className="h-8 text-[13px]" asChild>
          <Link to="/me/attendance">View attendance</Link>
        </Button>
      }
      className="h-full"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge label="Present" tone="success" />
          <span className="text-sm text-muted-foreground">
            Checked in at 9:39 AM · General
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border bg-muted/30 px-4 py-3">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Hours worked
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-success">
              {formatDuration(seconds)}
            </p>
          </div>
          <div className="rounded-xl border bg-muted/30 px-4 py-3">
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Break taken
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{BREAK_DISPLAY}</p>
          </div>
        </div>
        <Button type="button" className="w-full sm:w-auto" asChild>
          <Link to="/me/attendance/punch">Clock out — General shift</Link>
        </Button>
      </div>
    </SectionCard>
  );
}
