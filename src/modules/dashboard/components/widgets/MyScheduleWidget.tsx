import { addDays, addWeeks, isSameDay, isToday, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, Copy, EllipsisVertical } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { notify } from '@/services/notification/toast.service';
import { useClientConfig } from '@/stores/client/client.store';
import { cn } from '@/utils/cn';

import { EVENT_TONE_CLASSES } from '../../constants/dashboard.constants';
import { useMyDay } from '../../hooks/useDashboardData';
import type { ScheduleEvent, UpcomingEvent } from '../../types/dashboard.types';

const TAB_TRIGGER_CLASSES = 'text-[13px]';
const NAV_BUTTON_CLASSES = 'size-7 shadow-none';

export default function MyScheduleWidget() {
  const myDay = useMyDay();

  return (
    <Card className="h-full">
      <CardContent>
        <Tabs defaultValue="schedule" className="gap-3.5">
          <TabsList className="h-10 w-full rounded-lg">
            <TabsTrigger value="schedule" className={TAB_TRIGGER_CLASSES}>
              My Schedule
            </TabsTrigger>
            <TabsTrigger value="upcoming" className={TAB_TRIGGER_CLASSES}>
              Upcoming Events
            </TabsTrigger>
          </TabsList>
          <QueryState query={myDay} loading={<LoadingState rows={4} />}>
            {(data) => (
              <>
                <TabsContent value="schedule">
                  <WeekSchedule events={data.schedule} />
                </TabsContent>
                <TabsContent value="upcoming">
                  <UpcomingList events={data.upcoming} />
                </TabsContent>
              </>
            )}
          </QueryState>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function EventCard({ event }: { event: ScheduleEvent }) {
  const format = useFormatters();
  const when = `${format.time(event.start)} – ${format.time(event.end)}`;

  const copy = () => {
    navigator.clipboard
      .writeText(`${event.title}\n${when} · ${event.location}`)
      .then(() => notify.success('Event details copied'))
      .catch((error: unknown) => notify.error(error, 'Could not copy'));
  };

  return (
    <li
      className={cn(
        'flex items-start justify-between gap-2 rounded-lg border-l-[3px] px-3 py-2.5',
        EVENT_TONE_CLASSES[event.tone],
      )}
    >
      <div className="min-w-0 space-y-1.5">
        <p className="text-[13px] font-semibold">{event.title}</p>
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Clock className="size-3" aria-hidden />
          {when}
          <span aria-hidden>·</span>
          {event.location}
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            className="-mt-0.5 -mr-1 text-muted-foreground"
            aria-label={`Options for ${event.title}`}
          >
            <EllipsisVertical />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={copy}>
            <Copy aria-hidden /> Copy details
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function WeekSchedule({ events }: { events: ScheduleEvent[] }) {
  const [selected, setSelected] = useState(() => new Date());
  const { weekStartsOn } = useClientConfig().locale;
  const format = useFormatters();

  const weekStart = startOfWeek(selected, { weekStartsOn });
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const dayEvents = events.filter((event) => isSameDay(event.start, selected));
  const count = `${dayEvents.length} ${dayEvents.length === 1 ? 'schedule' : 'schedules'}`;

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <p className="text-[15px] font-semibold">
            {format.pattern(selected, 'EEEE, d MMM yyyy')}
          </p>
          <p className="text-xs text-muted-foreground">
            {isToday(selected) ? `${count} today` : count}
          </p>
        </div>
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="icon"
            className={NAV_BUTTON_CLASSES}
            aria-label="Previous week"
            onClick={() => setSelected(addWeeks(selected, -1))}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className={NAV_BUTTON_CLASSES}
            aria-label="Next week"
            onClick={() => setSelected(addWeeks(selected, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Days of the week">
        {days.map((day) => {
          const active = isSameDay(day, selected);
          return (
            <button
              key={day.toISOString()}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(day)}
              className={cn(
                'flex h-11 flex-col items-center justify-center gap-0.5 rounded-lg border transition-colors',
                active
                  ? 'border-transparent bg-brand-gradient text-primary-foreground'
                  : 'hover:bg-muted',
                isToday(day) && !active && 'border-primary/50',
              )}
            >
              <span className="text-sm leading-none font-semibold">{format.pattern(day, 'd')}</span>
              <span
                className={cn(
                  'text-[10px]',
                  active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {format.pattern(day, 'EEE')}
              </span>
            </button>
          );
        })}
      </div>

      {dayEvents.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Nothing scheduled.</p>
      ) : (
        <ul className="space-y-2">
          {dayEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </ul>
      )}
    </div>
  );
}

function UpcomingList({ events }: { events: UpcomingEvent[] }) {
  const format = useFormatters();
  if (events.length === 0) return <EmptyState title="Nothing coming up" />;

  return (
    <ul className="space-y-2.5">
      {events.map((event) => (
        <li key={event.id} className="flex items-center gap-3 rounded-lg border p-2.5">
          <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-md bg-primary/12 text-primary">
            <span className="text-sm leading-none font-semibold">
              {format.pattern(event.date, 'd')}
            </span>
            <span className="text-[10px] uppercase">{format.pattern(event.date, 'MMM')}</span>
          </div>
          <p className="flex-1 text-[13px] font-medium">{event.title}</p>
          <StatusBadge tone="neutral" dot={false} label={event.kind} />
        </li>
      ))}
    </ul>
  );
}
