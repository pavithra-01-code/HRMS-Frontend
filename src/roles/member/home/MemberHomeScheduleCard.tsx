import { addDays, isSameDay, isToday, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useClientConfig } from '@/stores/client/client.store';
import { cn } from '@/utils/cn';

import { SectionCard } from '../components/SectionCard';

const EVENTS: {
  id: string;
  title: string;
  time: string;
  location: string;
  tone: 'info' | 'primary' | 'warning';
}[] = [];

const UPCOMING: { id: string; title: string; date: string; kind: string }[] = [];

const EVENT_BORDER: Record<(typeof EVENTS)[number]['tone'], string> = {
  info: 'border-l-info bg-info/10',
  primary: 'border-l-primary bg-primary/10',
  warning: 'border-l-warning bg-warning/10',
};

/** Schedule strip + timeline (reference member home). */
export function MemberHomeScheduleCard() {
  const [selected, setSelected] = useState(() => new Date());
  const { weekStartsOn } = useClientConfig().locale;
  const format = useFormatters();
  const weekStart = startOfWeek(selected, { weekStartsOn });
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <SectionCard title="My schedule" className="h-full">
      <Tabs defaultValue="schedule" className="gap-3">
        <TabsList className="h-9 w-full">
          <TabsTrigger value="schedule" className="flex-1 text-xs">
            My schedule
          </TabsTrigger>
          <TabsTrigger value="upcoming" className="flex-1 text-xs">
            Upcoming events
          </TabsTrigger>
        </TabsList>
        <TabsContent value="schedule" className="mt-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">{format.pattern(selected, 'EEEE, d MMM yyyy')}</p>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-7"
                aria-label="Previous week"
                onClick={() => setSelected(addDays(selected, -7))}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-7"
                aria-label="Next week"
                onClick={() => setSelected(addDays(selected, 7))}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1" role="group" aria-label="Days of the week">
            {days.map((day) => {
              const active = isSameDay(day, selected);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelected(day)}
                  className={cn(
                    'flex h-10 flex-col items-center justify-center gap-0.5 rounded-lg border text-[10px] transition-colors',
                    active
                      ? 'border-transparent bg-primary text-primary-foreground'
                      : 'hover:bg-muted',
                    isToday(day) && !active && 'border-primary/40',
                  )}
                >
                  <span className="text-sm font-semibold leading-none">{format.pattern(day, 'd')}</span>
                  <span className={active ? 'opacity-80' : 'text-muted-foreground'}>
                    {format.pattern(day, 'EEE')}
                  </span>
                </button>
              );
            })}
          </div>
          <ul className="space-y-2">
            {EVENTS.map((event) => (
              <li
                key={event.id}
                className={cn(
                  'rounded-lg border-l-[3px] px-3 py-2.5',
                  EVENT_BORDER[event.tone],
                )}
              >
                <p className="text-[13px] font-semibold">{event.title}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Clock className="size-3 shrink-0" aria-hidden />
                  {event.time}
                  <span aria-hidden>·</span>
                  {event.location}
                </p>
              </li>
            ))}
          </ul>
        </TabsContent>
        <TabsContent value="upcoming" className="mt-0 space-y-2">
          {UPCOMING.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm"
            >
              <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-md bg-primary/12 text-primary">
                <span className="text-sm font-semibold leading-none">
                  {format.pattern(`${item.date}T00:00:00`, 'd')}
                </span>
                <span className="text-[10px] uppercase">
                  {format.pattern(`${item.date}T00:00:00`, 'MMM')}
                </span>
              </div>
              <p className="min-w-0 flex-1 font-medium">{item.title}</p>
              <StatusBadge label={item.kind} tone="neutral" dot={false} />
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </SectionCard>
  );
}
