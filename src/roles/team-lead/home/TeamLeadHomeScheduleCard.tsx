import { addDays, isSameDay, isToday, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useClientConfig } from '@/stores/client/client.store';
import { cn } from '@/utils/cn';

import { SectionCard } from '../components/SectionCard';

const ONE_ON_ONES: { id: string; title: string; time: string; location: string }[] = [];

const GOAL_CHECKINS: { id: string; title: string; time: string; location: string }[] = [];

/** Schedule strip for Team Lead home (1:1s / goal check-ins). */
export function TeamLeadHomeScheduleCard({ onOpen }: { onOpen?: () => void }) {
  const [selected, setSelected] = useState(() => new Date());
  const { weekStartsOn } = useClientConfig().locale;
  const format = useFormatters();
  const weekStart = startOfWeek(selected, { weekStartsOn });
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <SectionCard
      title="Schedule"
      className="h-full"
      onOpen={onOpen}
      action={
        <Button variant="link" size="sm" className="h-auto p-0 text-[13px] font-semibold" asChild>
          <Link to="/performance/one-on-ones">Open notes</Link>
        </Button>
      }
    >
      <Tabs defaultValue="one-on-ones" className="gap-3">
        <TabsList className="h-9 w-full">
          <TabsTrigger value="one-on-ones" className="flex-1 text-xs">
            1:1s
          </TabsTrigger>
          <TabsTrigger value="goals" className="flex-1 text-xs">
            Goal check-ins
          </TabsTrigger>
        </TabsList>
        <TabsContent value="one-on-ones" className="mt-0 space-y-3">
          <DayStrip
            selected={selected}
            days={days}
            format={format}
            onSelect={setSelected}
            onPrev={() => setSelected(addDays(selected, -7))}
            onNext={() => setSelected(addDays(selected, 7))}
          />
          <EventList events={ONE_ON_ONES} />
        </TabsContent>
        <TabsContent value="goals" className="mt-0 space-y-3">
          <DayStrip
            selected={selected}
            days={days}
            format={format}
            onSelect={setSelected}
            onPrev={() => setSelected(addDays(selected, -7))}
            onNext={() => setSelected(addDays(selected, 7))}
          />
          <EventList events={GOAL_CHECKINS} />
        </TabsContent>
      </Tabs>
    </SectionCard>
  );
}

function DayStrip({
  selected,
  days,
  format,
  onSelect,
  onPrev,
  onNext,
}: {
  selected: Date;
  days: Date[];
  format: ReturnType<typeof useFormatters>;
  onSelect: (day: Date) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{format.pattern(selected, 'EEEE, d MMM yyyy')}</p>
        <div className="flex gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-7"
            aria-label="Previous week"
            onClick={onPrev}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-7"
            aria-label="Next week"
            onClick={onNext}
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
              onClick={() => onSelect(day)}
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
    </>
  );
}

function EventList({
  events,
}: {
  events: { id: string; title: string; time: string; location: string }[];
}) {
  return (
    <ul className="space-y-2">
      {events.map((event) => (
        <li key={event.id} className="rounded-lg border-l-[3px] border-l-primary bg-primary/10 px-3 py-2.5">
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
  );
}
