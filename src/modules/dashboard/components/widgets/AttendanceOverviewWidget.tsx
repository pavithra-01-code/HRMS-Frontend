import { UserCheck, UserX, type LucideIcon } from 'lucide-react';
import { useState } from 'react';

import { ChartCard } from '@/components/charts/ChartCard';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { TONE_STYLES } from '@/components/common/tones';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  ATTENDANCE_PERIOD_LABELS,
  ATTENDANCE_PERIODS,
  ATTENDANCE_STATES,
  type AttendancePeriod,
} from '../../constants/dashboard.constants';
import { useOrganisationOverview } from '../../hooks/useDashboardData';

const TILE_CLASSES: Record<'success' | 'danger', string> = {
  success: 'border-success/25 bg-success/8 text-success',
  danger: 'border-destructive/25 bg-destructive/8 text-destructive',
};

const isPeriod = (value: string): value is AttendancePeriod =>
  ATTENDANCE_PERIODS.some((period) => period === value);

const percent = (part: number, whole: number) => (whole === 0 ? 0 : (part / whole) * 100);

interface TileProps {
  icon: LucideIcon;
  label: string;
  value: string;
  tone: keyof typeof TILE_CLASSES;
}

function Tile({ icon: Icon, label, value, tone }: TileProps) {
  return (
    <div className={cn('flex items-center gap-2.5 rounded-xl border p-3', TILE_CLASSES[tone])}>
      <Icon className="size-5 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="truncate text-xs">{label}</p>
        <p className="text-lg leading-6 font-semibold text-foreground tabular-nums">{value}</p>
      </div>
    </div>
  );
}

/** Organisation-wide attendance split for a period, with today's present and absent counts. */
export default function AttendanceOverviewWidget() {
  const [period, setPeriod] = useState<AttendancePeriod>('today');
  const overview = useOrganisationOverview();
  const format = useFormatters();

  return (
    <ChartCard
      title="Attendance Overview"
      description="Real-time across all locations"
      action={
        <Select value={period} onValueChange={(value) => isPeriod(value) && setPeriod(value)}>
          <SelectTrigger
            size="sm"
            className="w-auto gap-1.5 font-semibold shadow-xs [&_svg]:text-primary! [&_svg]:opacity-100"
            aria-label="Attendance period"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {ATTENDANCE_PERIODS.map((value) => (
              <SelectItem key={value} value={value}>
                {ATTENDANCE_PERIOD_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      <QueryState query={overview} loading={<LoadingState rows={4} />}>
        {({ attendance }) => {
          const breakdown = attendance[period];
          const total = ATTENDANCE_STATES.reduce((sum, state) => sum + breakdown[state.key], 0);
          const attended = percent(breakdown.present + breakdown.remote, total);
          const slices = ATTENDANCE_STATES.map((state) => ({
            key: state.key,
            label: state.label,
            value: breakdown[state.key],
            tone: state.tone,
            color: TONE_STYLES[state.tone].color,
          }));
          const today = attendance.today;

          return (
            <div className="flex flex-1 flex-col gap-5">
              <PieBreakdown
                data={slices}
                height={180}
                centerLabel={{
                  value: `${Math.round(attended)}%`,
                  caption: 'Attendance',
                  valueClassName: 'text-2xl font-medium',
                }}
              />
              <div className="grid grid-cols-2 gap-3">
                <Tile
                  icon={UserCheck}
                  tone="success"
                  label="Present Today"
                  value={format.number(today.present + today.remote)}
                />
                <Tile
                  icon={UserX}
                  tone="danger"
                  label="Absent Today"
                  value={format.number(today.absent)}
                />
              </div>
            </div>
          );
        }}
      </QueryState>
    </ChartCard>
  );
}
