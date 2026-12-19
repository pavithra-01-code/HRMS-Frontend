import { CreditCard, Fingerprint, Globe, PenLine, ScanFace, Smartphone } from 'lucide-react';

import { ProgressCell } from '@/components/common/ProgressCell';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { TONE_STYLES, toneFor } from '@/components/common/tones';
import { cn } from '@/utils/cn';

const STATUS_TONES: Record<string, StatusTone> = {
  Present: 'success',
  Late: 'warning',
  Absent: 'danger',
  'On leave': 'info',
  'Work from home': 'violet',
  Unmarked: 'neutral',
};

const SOURCE_ICONS = {
  Biometric: Fingerprint,
  Fingerprint,
  Face: ScanFace,
  Card: CreditCard,
  'Mobile app': Smartphone,
  Web: Globe,
  Manual: PenLine,
} as const;

/** A full shift; hours rings fill against it. */
const SHIFT_MINUTES = 9 * 60;

export function AttendanceStatus({ status }: { status: string }) {
  return <StatusBadge label={status} tone={STATUS_TONES[status] ?? 'neutral'} />;
}

export function DepartmentChip({ name }: { name: string }) {
  if (!name) return <span className="text-muted-foreground">—</span>;
  return (
    <span
      className={cn(
        'inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_STYLES[toneFor(name)].soft,
      )}
    >
      {name}
    </span>
  );
}

/** "8h 45m" from minutes. */
export function Duration({ minutes }: { minutes: number }) {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return (
    <>
      {hours}h {String(rest).padStart(2, '0')}m
    </>
  );
}

/** Extra time worked as a warning badge, or a dash when there is none. */
export function OvertimeBadge({ minutes }: { minutes: number }) {
  if (minutes <= 0) return <span className="text-muted-foreground">—</span>;
  const hours = Math.floor(minutes / 60);
  const rest = String(Math.round(minutes % 60)).padStart(2, '0');
  return <StatusBadge label={`+${hours}h ${rest}m`} tone="warning" />;
}

/** Worked time as a ring against a 9-hour shift. */
export function HoursRing({ minutes, label }: { minutes: number; label: string }) {
  if (!minutes) return <span className="text-muted-foreground">—</span>;
  const percent = (minutes / SHIFT_MINUTES) * 100;
  return (
    <ProgressCell
      value={percent}
      label={label}
      fillClassName={percent >= 100 ? 'bg-success' : percent >= 85 ? 'bg-primary' : 'bg-warning'}
    >
      <span className="block font-semibold whitespace-nowrap text-foreground tabular-nums">
        <Duration minutes={minutes} />
      </span>
      <span className="block whitespace-nowrap">of 9h shift</span>
    </ProgressCell>
  );
}

/** How the punch reached us, e.g. biometric device or mobile app. */
export function PunchSource({ source }: { source: string }) {
  const Icon = SOURCE_ICONS[source as keyof typeof SOURCE_ICONS];
  if (!Icon) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
      <Icon className="size-3.5" aria-hidden />
      {source}
    </span>
  );
}

/** Clock-in time with the punch source, or how late it was. */
export function ClockIn({ time, late, source }: { time: string; late: number; source: string }) {
  if (!time) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="block">
      <span className="block font-medium whitespace-nowrap tabular-nums">{time}</span>
      {late > 0 ? (
        <span className="block text-xs whitespace-nowrap text-warning">{late}m late</span>
      ) : (
        <PunchSource source={source} />
      )}
    </span>
  );
}
