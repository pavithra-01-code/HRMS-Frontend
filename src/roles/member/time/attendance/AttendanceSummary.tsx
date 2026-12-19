import {
  Briefcase,
  CalendarCheck,
  CalendarDays,
  Clock3,
  PartyPopper,
  SunMedium,
  Timer,
  Umbrella,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';

import { ProgressRing } from '@/components/common/ProgressRing';
import { metricToneStyle, type AccentTone } from '@/components/common/tones';
import { cn } from '@/utils/cn';

import { SHIFT, SHIFT_LABEL, SHIFT_MINUTES, durationOf, type Summary } from './attendanceData';

export type SummaryMode = 'days' | 'hours';

interface Chip {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: AccentTone;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function chipsFor(summary: Summary, mode: SummaryMode): Chip[] {
  if (mode === 'days') {
    return [
      {
        label: 'Payable days',
        value: plural(summary.payableDays, 'Day'),
        icon: CalendarCheck,
        tone: 'primary',
      },
      { label: 'Present', value: plural(summary.present, 'Day'), icon: UserCheck, tone: 'success' },
      { label: 'On duty', value: plural(summary.onDuty, 'Day'), icon: Briefcase, tone: 'violet' },
      {
        label: 'Paid leave',
        value: plural(summary.paidLeave, 'Day'),
        icon: Umbrella,
        tone: 'warning',
      },
      { label: 'Holiday', value: plural(summary.holiday, 'Day'), icon: PartyPopper, tone: 'info' },
      { label: 'Weekend', value: plural(summary.weekend, 'Day'), icon: SunMedium, tone: 'warning' },
    ];
  }
  const leaveMinutes = summary.paidLeave * SHIFT_MINUTES;
  const holidayMinutes = summary.holiday * SHIFT_MINUTES;
  const worked = summary.presentMinutes + summary.onDutyMinutes;
  const average = summary.present > 0 ? summary.presentMinutes / summary.present : 0;
  return [
    {
      label: 'Payable hours',
      value: durationOf(worked + leaveMinutes + holidayMinutes),
      icon: CalendarCheck,
      tone: 'primary',
    },
    {
      label: 'Present hours',
      value: durationOf(summary.presentMinutes),
      icon: UserCheck,
      tone: 'success',
    },
    {
      label: 'On duty hours',
      value: durationOf(summary.onDutyMinutes),
      icon: Briefcase,
      tone: 'violet',
    },
    { label: 'Paid leave hours', value: durationOf(leaveMinutes), icon: Umbrella, tone: 'warning' },
    { label: 'Holiday hours', value: durationOf(holidayMinutes), icon: PartyPopper, tone: 'info' },
    { label: 'Average per day', value: durationOf(average), icon: Timer, tone: 'primary' },
  ];
}

interface AttendanceSummaryProps {
  summary: Summary;
  mode: SummaryMode;
  onModeChange: (mode: SummaryMode) => void;
  /** Minutes worked today, for the shift ring. */
  todayMinutes: number;
  shiftName?: string;
  shiftLabel?: string;
  shiftMinutes?: number;
}

/** Days and hours totals for the range on screen, with today's shift progress. */
export function AttendanceSummary({
  summary,
  mode,
  onModeChange,
  todayMinutes,
  shiftName = SHIFT.name,
  shiftLabel = SHIFT_LABEL,
  shiftMinutes = SHIFT_MINUTES,
}: AttendanceSummaryProps) {
  const progress = Math.round((todayMinutes / shiftMinutes) * 100);

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 sm:flex-row">
        <div
          role="radiogroup"
          aria-label="Summary in"
          className="flex shrink-0 gap-1 rounded-xl border bg-card/70 p-1 sm:w-28 sm:flex-col"
        >
          {(
            [
              { value: 'days', label: 'Days', icon: CalendarDays },
              { value: 'hours', label: 'Hours', icon: Clock3 },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={mode === option.value}
              onClick={() => onModeChange(option.value)}
              className={cn(
                // flex-1 in both layouts: side by side on phones, and stacked to share the full
                // height of the stat cards on wider screens (Days lines up with row 1, Hours with row 2).
                'flex flex-1 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                mode === option.value
                  ? 'bg-primary/12 font-semibold text-primary shadow-sm'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
              )}
            >
              <option.icon className="size-4" aria-hidden />
              {option.label}
            </button>
          ))}
        </div>
        <ul className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
          {chipsFor(summary, mode).map((chip) => {
            const tone = metricToneStyle(chip.tone);
            return (
              <li
                key={chip.label}
                className={cn(
                  'flex items-center gap-2.5 rounded-2xl border px-3 py-2.5',
                  tone.shell,
                )}
              >
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', tone.chip)}>
                  <chip.icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className={cn('block truncate text-xs font-medium', tone.label)}>
                    {chip.label}
                  </span>
                  <span className="block text-sm font-semibold tabular-nums text-foreground">
                    {chip.value}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex items-center gap-4 rounded-xl border bg-card p-4">
        <ProgressRing
          value={progress}
          label={`Today's shift ${progress}% complete`}
          className="size-16"
          indicatorClassName="stroke-primary"
        >
          <span className="text-xs font-semibold tabular-nums">{Math.min(100, progress)}%</span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="font-semibold">{shiftName}</p>
          <p className="text-sm text-muted-foreground">{shiftLabel}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {durationOf(todayMinutes)} of {durationOf(shiftMinutes)} hrs today · Weekly off Sat,
            Sun
          </p>
        </div>
      </div>
    </div>
  );
}
