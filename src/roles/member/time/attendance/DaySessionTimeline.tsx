import { Fingerprint, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  attendanceApi,
  attendanceKeys,
  type AttendanceDayDetail,
  type DailyPunch,
  type UnscheduledBreakGap,
} from '@/services/hrms/attendance';
import { notify } from '@/services/notification/toast.service';
import { cn } from '@/utils/cn';

import {
  formatAttendanceClock,
  formatDurationMinutes,
  minutesBetweenClocks,
} from './formatAttendanceClock';

const NOTE_LABEL = 'Note';

type DaySessionTimelineProps = {
  detail: AttendanceDayDetail;
  dateKey: string;
};

function GapNoteRow({
  gap,
  dateKey,
  guidance,
}: {
  gap: UnscheduledBreakGap;
  dateKey: string;
  guidance: string;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(gap.note?.noteText ?? '');

  useEffect(() => {
    setText(gap.note?.noteText ?? '');
  }, [gap.note?.noteText, gap.eventId]);

  const save = useMutation({
    mutationFn: () =>
      attendanceApi.saveEventNote({
        attendanceDate: dateKey,
        eventId: gap.eventId,
        label: NOTE_LABEL,
        noteText: text.trim(),
      }),
    onSuccess: async () => {
      notify.success('Note saved.');
      setEditing(false);
      await qc.invalidateQueries({ queryKey: attendanceKeys.dayDetail(dateKey) });
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: () => {
      if (!gap.note?.id) throw new Error('Note not found.');
      return attendanceApi.deleteEventNote(gap.note.id);
    },
    onSuccess: async () => {
      notify.success('Note deleted.');
      setText('');
      setEditing(false);
      await qc.invalidateQueries({ queryKey: attendanceKeys.dayDetail(dateKey) });
    },
    onError: (error) => notify.error(getErrorMessage(error)),
  });

  const dirty = text.trim() !== (gap.note?.noteText ?? '').trim();

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/70 bg-muted/15 px-3 py-2">
        <div className="min-w-0 flex-1">
          {gap.note?.noteText ? (
            <p className="truncate text-sm">
              <span className="font-medium text-primary">{NOTE_LABEL}: </span>
              <span className="text-muted-foreground">{gap.note.noteText}</span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Add a note for this gap</p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <span className="tabular-nums text-xs text-muted-foreground">
            {formatDurationMinutes(gap.unscheduledMinutes)}
          </span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label={gap.note ? 'Edit note' : 'Add note'}
            onClick={() => {
              setText(gap.note?.noteText ?? '');
              setEditing(true);
            }}
          >
            <Pencil className="size-3.5" />
          </Button>
          {gap.note ? (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Delete note"
              disabled={remove.isPending}
              onClick={() => remove.mutate()}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-dashed border-border/70 bg-muted/15 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="shrink-0 text-xs font-semibold text-primary">{NOTE_LABEL}</span>
        <Input
          autoFocus
          value={text}
          maxLength={500}
          aria-label="Gap note"
          placeholder=""
          className="h-8 min-w-[10rem] flex-1 bg-background"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && text.trim() && dirty) {
              event.preventDefault();
              save.mutate();
            }
            if (event.key === 'Escape') {
              setText(gap.note?.noteText ?? '');
              setEditing(false);
            }
          }}
        />
        <span className="tabular-nums text-xs text-muted-foreground">
          {formatDurationMinutes(gap.unscheduledMinutes)}
        </span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setText(gap.note?.noteText ?? '');
            setEditing(false);
          }}
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={save.isPending || !text.trim() || !dirty}
          onClick={() => save.mutate()}
        >
          Save
        </Button>
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">{guidance}</p>
    </div>
  );
}

function SessionRow({ session }: { session: DailyPunch }) {
  const duration =
    session.checkOut != null && session.checkOut !== ''
      ? minutesBetweenClocks(session.checkIn, session.checkOut)
      : null;
  const isBiometric = /bio/i.test(session.source || '');

  return (
    <div className="rounded-xl border bg-card px-3 py-2.5 shadow-sm">
      <div className="flex items-center gap-2 text-sm">
        <div className="flex min-w-[5.5rem] items-center gap-1.5">
          <span className="font-semibold tabular-nums text-success">
            {formatAttendanceClock(session.checkIn)}
          </span>
          {isBiometric ? (
            <Fingerprint className="size-3.5 text-muted-foreground" aria-label="Biometric" />
          ) : null}
        </div>

        <div className="h-px min-w-[2rem] flex-1 border-t border-dashed border-muted-foreground/50" />

        <div className="flex min-w-[5.5rem] items-center justify-end gap-1.5">
          {isBiometric ? (
            <Fingerprint className="size-3.5 text-muted-foreground" aria-label="Biometric" />
          ) : null}
          <span
            className={cn(
              'font-semibold tabular-nums',
              session.checkOut ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {session.checkOut ? formatAttendanceClock(session.checkOut) : 'Running'}
          </span>
        </div>

        <span className="ml-2 w-[5.5rem] shrink-0 text-right text-xs font-medium tabular-nums text-muted-foreground">
          {duration == null ? '—' : formatDurationMinutes(duration)}
        </span>
      </div>
      {(session.checkInLocationLabel || session.checkOutLocationLabel) && (
        <p className="mt-1 truncate text-[11px] text-muted-foreground">
          {[session.checkInLocationLabel, session.checkOutLocationLabel].filter(Boolean).join(' · ')}
        </p>
      )}
    </div>
  );
}

/** Old-HRMS-style session rows with Note + blank text box on unscheduled gaps. */
export function DaySessionTimeline({ detail, dateKey }: DaySessionTimelineProps) {
  const sessions = detail.sessions ?? [];
  const gapsByEvent = new Map(detail.otherBreaks.map((gap) => [gap.eventId, gap]));

  if (sessions.length === 0) {
    return <p className="text-sm text-muted-foreground">No punches recorded.</p>;
  }

  return (
    <div className="space-y-2">
      {sessions.map((session, index) => {
        const gap = session.logId ? gapsByEvent.get(session.logId) : undefined;
        return (
          <div key={`${session.logId ?? session.checkIn}-${index}`} className="space-y-2">
            <SessionRow session={session} />
            {gap ? (
              <GapNoteRow gap={gap} dateKey={dateKey} guidance={detail.guidanceMessage} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
