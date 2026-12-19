import {
  addDays,
  addMinutes,
  addWeeks,
  isSameDay,
  isToday,
  startOfDay,
  startOfWeek,
} from 'date-fns';
import {
  CalendarCheck2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  EllipsisVertical,
  Loader2,
  MapPin,
  UserRound,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { AvatarStack } from '@/components/common/AvatarStack';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { notify } from '@/services/notification/toast.service';
import { useClientConfig } from '@/stores/client/client.store';
import { cn } from '@/utils/cn';

import { INDUCTION_SESSION_TONES } from '../constants/onboarding.constants';
import type { InductionSession } from '../types/onboarding.types';

const NAV_BUTTON_CLASSES = 'size-7 shadow-none';

/** Session cards shown for a day at first, and added per "Load more" (two full rows on xl). */
const SESSIONS_PER_BATCH = 6;
/** Brief pause so the newly revealed cards read as loaded rather than popping in. */
const LOAD_MORE_DELAY_MS = 300;

interface InductionScheduleProps {
  sessions: InductionSession[];
}

/** The day of the next upcoming session, or today when nothing is booked. */
function firstSessionDay(sessions: InductionSession[]): Date {
  const today = startOfDay(new Date());
  const upcoming = sessions
    .map((session) => new Date(session.at))
    .filter((at) => at >= today)
    .sort((a, b) => a.getTime() - b.getTime());
  return upcoming[0] ?? today;
}

/** The induction calendar new joiners are booked onto, one day at a time. */
export function InductionSchedule({ sessions }: InductionScheduleProps) {
  const format = useFormatters();
  const { weekStartsOn } = useClientConfig().locale;
  const [selected, setSelected] = useState(() => firstSessionDay(sessions));

  const ordered = [...sessions].sort((a, b) => a.at.localeCompare(b.at));
  const weekStart = startOfWeek(selected, { weekStartsOn });
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const daySessions = ordered.filter((session) => isSameDay(new Date(session.at), selected));
  const hasSessions = (day: Date) =>
    ordered.some((session) => isSameDay(new Date(session.at), day));

  return (
    <Card className="gap-4">
      <CardHeader className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarCheck2 className="size-4 text-primary" aria-hidden />
            Induction schedule
          </CardTitle>
          <CardDescription>
            {format.pattern(selected, 'EEEE, d MMM')} · {daySessions.length}{' '}
            {daySessions.length === 1 ? 'session' : 'sessions'}
          </CardDescription>
        </div>
        <div className="flex shrink-0 gap-1.5">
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
      </CardHeader>
      <CardContent className="space-y-3.5">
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
                  'relative flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg border transition-colors',
                  active
                    ? 'border-transparent bg-brand-gradient text-primary-foreground'
                    : 'hover:bg-muted',
                  isToday(day) && !active && 'border-primary/50',
                )}
              >
                <span className="text-sm leading-none font-semibold">
                  {format.pattern(day, 'd')}
                </span>
                <span
                  className={cn(
                    'text-[10px]',
                    active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                  )}
                >
                  {format.pattern(day, 'EEE')}
                </span>
                {hasSessions(day) && (
                  <>
                    <span
                      className={cn(
                        'absolute bottom-1 size-1 rounded-full',
                        active ? 'bg-primary-foreground' : 'bg-primary',
                      )}
                      aria-hidden
                    />
                    <span className="sr-only">, has sessions</span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        {daySessions.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No induction sessions this day.
          </p>
        ) : (
          <SessionList
            key={selected.toISOString()}
            sessions={daySessions}
            toneOf={(session) =>
              INDUCTION_SESSION_TONES[ordered.indexOf(session) % INDUCTION_SESSION_TONES.length]
            }
          />
        )}
      </CardContent>
    </Card>
  );
}

interface SessionListProps {
  sessions: InductionSession[];
  toneOf: (session: InductionSession) => string | undefined;
}

/** One day's sessions, revealed a batch at a time. Keyed by day so each day starts collapsed. */
function SessionList({ sessions, toneOf }: SessionListProps) {
  const [visible, setVisible] = useState(SESSIONS_PER_BATCH);
  const [loading, setLoading] = useState(false);
  const remaining = sessions.length - visible;

  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => {
      setVisible((count) => count + SESSIONS_PER_BATCH);
      setLoading(false);
    }, LOAD_MORE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);

  return (
    <div className="space-y-3">
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" aria-busy={loading}>
        {sessions.slice(0, visible).map((session) => (
          <SessionCard key={session.id} session={session} tone={toneOf(session)} />
        ))}
        {loading &&
          Array.from({ length: Math.min(remaining, SESSIONS_PER_BATCH) }, (_, index) => (
            <li key={index} className="space-y-2 rounded-lg border px-3 py-2.5" aria-hidden>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-7 w-24 rounded-full" />
            </li>
          ))}
      </ul>
      {remaining > 0 && (
        <div className="flex flex-col items-center gap-1">
          <Button variant="outline" size="sm" disabled={loading} onClick={() => setLoading(true)}>
            {loading ? <Loader2 className="animate-spin" aria-hidden /> : <ChevronDown />}
            {loading ? 'Loading…' : 'Load more'}
          </Button>
          <p className="text-[11px] text-muted-foreground" aria-live="polite">
            Showing {Math.min(visible, sessions.length)} of {sessions.length} sessions
          </p>
        </div>
      )}
    </div>
  );
}

function SessionCard({ session, tone }: { session: InductionSession; tone?: string }) {
  const format = useFormatters();
  const when = `${format.time(session.at)} – ${format.time(
    addMinutes(new Date(session.at), session.durationMinutes),
  )}`;
  const joiners = session.attendees.length;

  const copy = () => {
    navigator.clipboard
      .writeText(`${session.title}\n${when} · ${session.venue}\nHost: ${session.host}`)
      .then(() => notify.success('Session details copied'))
      .catch((error: unknown) => notify.error(error, 'Could not copy'));
  };

  return (
    <li className={cn('rounded-lg border-l-[3px] px-3 py-2.5', tone)}>
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-[13px] font-semibold">{session.title}</p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              className="-mt-0.5 -mr-1 text-muted-foreground"
              aria-label={`Options for ${session.title}`}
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
      </div>
      <ul className="mt-1.5 space-y-1 text-[11px] text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <Clock className="size-3 shrink-0" aria-hidden />
          {when}
        </li>
        <li className="flex items-center gap-1.5">
          <MapPin className="size-3 shrink-0" aria-hidden />
          <span className="truncate">{session.venue}</span>
        </li>
        <li className="flex items-center gap-1.5">
          <UserRound className="size-3 shrink-0" aria-hidden />
          <span className="truncate">Hosted by {session.host}</span>
        </li>
      </ul>
      <div className="mt-2 flex items-center gap-2">
        {joiners > 0 ? (
          <>
            <AvatarStack people={session.attendees} max={4} />
            <span className="text-[11px] text-muted-foreground">
              {joiners} {joiners === 1 ? 'joiner' : 'joiners'}
            </span>
          </>
        ) : (
          <span className="text-[11px] text-muted-foreground">No joiners booked yet</span>
        )}
      </div>
    </li>
  );
}
