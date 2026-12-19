import { CalendarDays, Clock3, Download, RefreshCw, TrendingDown } from 'lucide-react';
import { useMemo } from 'react';

import { Button } from '@/components/ui/button';
import { exportTable } from '@/roles/common/demoExport';
import { cn } from '@/utils/cn';

import { ManagerScreen } from '../components/ManagerScreen';
import { ManagerStat } from '../components/ManagerStat';
import { SectionCard } from '../components/SectionCard';
import { HEAT, HEAT_DAYS, SQUADS } from '../data/managerDemo';

const HEAT_CLASS = [
  'bg-primary/15',
  'bg-primary/30',
  'bg-primary/50',
  'bg-primary/75',
  'bg-destructive',
];

const SIZES: Record<string, number> = {};

/** M-4 · Attendance Heatmap. */
export default function AttendanceHeatmap() {
  const exportRows = useMemo(
    () =>
      SQUADS.flatMap((squad) =>
        (HEAT[squad] ?? []).map((level, index) => ({
          squad,
          day: HEAT_DAYS[index] ?? `Day ${index + 1}`,
          level,
        })),
      ),
    [],
  );

  return (
    <ManagerScreen
      title="Attendance heatmap"
      documentTitle="Attendance Heatmap"
      description="Daily attendance rate by squad for the last 4 weeks. Darker means more people present."
      actions={
        <Button
          variant="outline"
          onClick={() =>
            exportTable(
              'attendance-heatmap.csv',
              exportRows,
              [
                { header: 'Squad', value: (row) => row.squad },
                { header: 'Day', value: (row) => row.day },
                { header: 'Level', value: (row) => row.level },
              ],
              'Attendance heatmap exported',
            )
          }
        >
          <Download aria-hidden /> Export
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <ManagerStat
          label="Attendance rate"
          value="—"
          footnote="Live team attendance is not on this page yet"
          icon={CalendarDays}
        />
        <ManagerStat
          label="Late arrivals"
          value="0"
          footnote="Last 4 weeks"
          icon={Clock3}
          tone="warning"
        />
        <ManagerStat
          label="Regularisations"
          value="0"
          footnote="From team approvals when available"
          icon={RefreshCw}
          tone="info"
        />
        <ManagerStat
          label="Unplanned absence"
          value="—"
          footnote="Live team attendance is not on this page yet"
          icon={TrendingDown}
          tone="success"
        />
      </div>

      <SectionCard title="By squad · Sep 7 – Oct 2, 2026" description="Weekdays only · % present">
        <div className="overflow-x-auto">
          <div className="grid min-w-[720px] grid-cols-[8rem_repeat(20,minmax(0,1fr))] gap-1.5">
            <span />
            {HEAT_DAYS.map((day, index) => (
              <span
                key={`${day}-${index}`}
                className="text-center text-[10px] text-muted-foreground"
              >
                {day}
              </span>
            ))}
            {SQUADS.map((squad) => (
              <div key={squad} className="contents">
                <span className="self-center text-[13px] font-medium">
                  {squad} · {SIZES[squad]}
                </span>
                {(HEAT[squad] ?? []).map((level, index) => (
                  <span
                    key={`${squad}-${index}`}
                    title={
                      level === 4 ? 'Below 80% — check for a cause' : `${squad} ${HEAT_DAYS[index]}`
                    }
                    className={cn('h-7 rounded-md', HEAT_CLASS[level])}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          Less
          {HEAT_CLASS.slice(0, 4).map((tone) => (
            <span key={tone} className={cn('size-3 rounded-sm', tone)} />
          ))}
          More
          <span className="ml-2 size-3 rounded-sm bg-destructive" />
          Below 80% — check for a cause
        </p>
      </SectionCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {(
          [
            [
              'danger',
              'Mobile dipped to 62% on Sep 23',
              '5 of 8 on sick leave — flu cluster reported to HR',
            ],
            ['info', 'QA at 70% on Sep 30', 'Offsite certification day, marked as on duty'],
            [
              'warning',
              'Platform late arrivals up 40%',
              'Mostly Mondays — consider shifting stand-up to 10:30',
            ],
          ] as const
        ).map(([tone, title, body]) => (
          <SectionCard key={title} title={title} description={body}>
            <p
              className={cn(
                'text-xs font-medium',
                tone === 'danger'
                  ? 'text-destructive'
                  : tone === 'info'
                    ? 'text-info'
                    : 'text-warning',
              )}
            >
              Insight
            </p>
          </SectionCard>
        ))}
      </div>
    </ManagerScreen>
  );
}
