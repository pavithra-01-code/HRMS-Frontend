import { Clock3, MapPin, RefreshCw, Timer } from 'lucide-react';
import { useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useEssDailyBoard, useEssPunch } from '@/modules/ess/hooks/useEssAttendance';
import { useLiveAttendanceTimer } from '@/modules/ess/hooks/useLiveAttendanceTimer';
import { capturePunchLocation } from '@/modules/ess/utils/capturePunchLocation';
import { format12, isoDate, minutesLabel, parseIso, startOfWeek } from '@/modules/ess/utils/dates';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';
import { SectionCard } from '../components/SectionCard';
import { AttendanceInnerNav } from './AttendanceInnerNav';
import { BreakTrackingCard } from './BreakTrackingCard';

function PunchInOutScreen() {
  const [anchor] = useState(() => new Date());
  const [note, setNote] = useState('');
  const board = useEssDailyBoard(anchor);
  const punch = useEssPunch();
  const liveTimer = useLiveAttendanceTimer(board.data);

  const today = board.data?.days.find((day) => day.isToday) ?? board.data?.days[0];
  const weekStart = startOfWeek(anchor);
  const weekDays = useMemo(() => {
    if (!board.data) return [];
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 6);
    return board.data.days.filter((day) => {
      const date = parseIso(day.date);
      return date >= weekStart && date <= end;
    });
  }, [board.data, weekStart]);

  const canIn = Boolean(board.data?.canWebPunch && board.data?.canCheckIn);
  const canOut = Boolean(board.data?.canWebPunch && board.data?.canCheckOut);
  const shiftLabel = board.data
    ? `${board.data.shiftName || 'Shift'} · ${format12(board.data.shiftStart)} – ${format12(board.data.shiftEnd)}`
    : 'Loading shift…';

  const timeline = [
    {
      label: 'Shift starts',
      detail: format12(board.data?.shiftStart),
      status: 'Planned',
      tone: 'neutral' as const,
    },
    {
      label: 'Punch in',
      detail: today?.checkIn ? format12(today.checkIn) : 'Not yet',
      status: today?.checkIn ? 'Done' : 'Pending',
      tone: today?.checkIn ? ('success' as const) : ('warning' as const),
    },
    {
      label: 'Punch out',
      detail: today?.checkOut ? format12(today.checkOut) : format12(board.data?.expectedLogOff),
      status: today?.checkOut ? 'Done' : 'Planned',
      tone: today?.checkOut ? ('success' as const) : ('neutral' as const),
    },
  ];

  async function onPunch(action: 'in' | 'out') {
    const location = await capturePunchLocation();
    await punch.mutateAsync({
      action,
      payload: { note: note.trim() || null, ...location },
    });
    setNote('');
  }

  return (
    <MemberScreen
      title="Punch In / Out"
      description="Web punch uses your linked employee profile and shift rules from HRMS."
    >
      <AttendanceInnerNav />
      {board.isLoading ? <LoadingState variant="page" label="Loading attendance…" /> : null}
      {board.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(board.error)}
        </p>
      ) : null}
      {board.data && !board.data.canWebPunch && board.data.webPunchMessage ? (
        <p className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          {board.data.webPunchMessage}
        </p>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <SectionCard title={today ? today.dateLabel || isoDate(anchor) : isoDate(anchor)}>
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <p className="text-4xl font-semibold tabular-nums">{liveTimer}</p>
            <StatusBadge label={shiftLabel} tone={board.data?.isCheckedIn ? 'success' : 'warning'} />
            <div className="relative grid h-44 w-full max-w-xl place-items-center rounded-xl border bg-muted/40">
              <span className="absolute size-28 rounded-full border border-primary/30" />
              <span className="flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <MapPin className="size-3" aria-hidden />
              </span>
            </div>
            <Textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Optional note for this punch"
              className="max-w-md"
              rows={2}
            />
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="lg"
                disabled={!canIn || punch.isPending}
                onClick={() => onPunch('in')}
              >
                <Timer />
                Punch In
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                disabled={!canOut || punch.isPending}
                onClick={() => onPunch('out')}
              >
                <Timer />
                Punch Out
              </Button>
            </div>
            <p className="max-w-lg text-xs text-muted-foreground">
              Break taken: {board.data?.breakTaken || '—'} · Expected log-off:{' '}
              {format12(board.data?.expectedLogOff)}
            </p>
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Today" description="Timeline">
            <ul className="space-y-2">
              {timeline.map((item) => (
                <li key={item.label} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                  <Clock3 className="size-4 text-primary" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="text-xs text-muted-foreground">{item.detail}</span>
                  </span>
                  <StatusBadge label={item.status} tone={item.tone} />
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="This week" description="Hours from daily board">
            <ul className="space-y-2 text-sm">
              {weekDays.length === 0 ? (
                <li className="text-muted-foreground">No days in this week yet.</li>
              ) : (
                weekDays.map((day) => (
                  <li key={day.date} className="flex justify-between gap-3">
                    <span className="text-muted-foreground">{day.dayName || day.date}</span>
                    <span className="font-medium tabular-nums">
                      {day.workedMinutes ? minutesLabel(day.workedMinutes) : '—'}
                    </span>
                  </li>
                ))
              )}
            </ul>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <RefreshCw className="size-3.5" aria-hidden />
              Hours refresh after each punch.
            </p>
          </SectionCard>
        </div>
      </div>

      <BreakTrackingCard />
    </MemberScreen>
  );
}

export default memberOnly(PunchInOutScreen, 'E-3', 'Punch In / Out');
