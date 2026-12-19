import { differenceInMinutes } from 'date-fns';
import { TriangleAlert, Wrench, type LucideIcon } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TONE_STYLES } from '@/components/common/tones';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';
import { formatTimeAgo } from '@/utils/date/formatDate';

import {
  TIMELINE_KIND_META,
  TIMELINE_STATE_META,
  type TimelineKind,
} from '../constants/system.constants';
import type { TimelineEvent } from '../types/system.types';
import { formatDuration } from '../utils/systemHealth';

const KIND_ICONS: Record<TimelineKind, LucideIcon> = {
  INCIDENT: TriangleAlert,
  MAINTENANCE: Wrench,
};

const SECONDS_PER_MINUTE = 60;

function useWindowLabel() {
  const format = useFormatters();
  return (event: TimelineEvent) => {
    if (event.state === 'SCHEDULED') {
      const end = event.endsAt ? ` – ${format.time(event.endsAt)}` : '';
      return `${format.dateTime(event.startsAt)}${end} (${formatTimeAgo(event.startsAt)})`;
    }
    if (!event.endsAt) {
      return `Since ${format.dateTime(event.startsAt)} (${formatTimeAgo(event.startsAt)})`;
    }
    const minutes = differenceInMinutes(new Date(event.endsAt), new Date(event.startsAt));
    return `${format.dateTime(event.startsAt)} · lasted ${formatDuration(minutes * SECONDS_PER_MINUTE)}`;
  };
}

export function IncidentTimelineCard({ events }: { events: readonly TimelineEvent[] }) {
  const windowLabel = useWindowLabel();
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Incidents & maintenance</CardTitle>
        <CardDescription className="text-[13px]">
          Open and upcoming first, then the last 30 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <EmptyState title="Nothing to report" description="No incidents in the last 30 days." />
        ) : (
          <ol className="relative space-y-5 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-border">
            {[...events]
              .sort(
                (a, b) =>
                  Number(a.state === 'RESOLVED') - Number(b.state === 'RESOLVED') ||
                  b.startsAt.localeCompare(a.startsAt),
              )
              .map((event) => {
                const Icon = KIND_ICONS[event.kind];
                const kind = TIMELINE_KIND_META[event.kind];
                const state = TIMELINE_STATE_META[event.state];
                const resolved = event.state === 'RESOLVED';
                return (
                  <li key={event.id} className="relative flex gap-3">
                    <span
                      className={cn(
                        'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-card',
                        resolved ? 'bg-muted text-muted-foreground' : TONE_STYLES[kind.tone].soft,
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      <span className="sr-only">{kind.label}</span>
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-[13px] font-semibold">{event.title}</p>
                        <StatusBadge tone={state.tone} label={state.label} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {event.service} · {windowLabel(event)}
                      </p>
                      <p className="text-[13px] text-muted-foreground">{event.summary}</p>
                    </div>
                  </li>
                );
              })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
