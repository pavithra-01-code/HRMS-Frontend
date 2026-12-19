import { startOfWeek } from 'date-fns';
import { CalendarCheck2, CalendarClock, CopyPlus, Send, TriangleAlert, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatGrid } from '@/components/common/StatGrid';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useDepartmentOptions } from '@/modules/employee';
import { toISODate } from '@/utils/date/parseDate';

import { RosterGrid } from '../components/RosterGrid';
import { ShiftDayOverview } from '../components/ShiftDayOverview';
import { WeekNavigator } from '../components/WeekNavigator';
import { SHIFT_ROUTES } from '../constants/shifts.constants';
import {
  useAssignShift,
  useCopyPreviousWeek,
  usePublishRoster,
  useRoster,
} from '../hooks/useShifts';
import { assignedShiftCount, coverageGaps, coverageOf } from '../utils/coverage';

const thisWeek = () => toISODate(startOfWeek(new Date(), { weekStartsOn: 1 }));

/** HR-14: who works which shift, week by week, for every team. */
export default function ShiftPlannerPage() {
  const title = useNavItemLabel(SHIFT_ROUTES.planner, 'Shift Roster Planner');
  usePageTitle(title);

  const format = useFormatters();
  const [weekStart, setWeekStart] = useState(thisWeek);
  const roster = useRoster(weekStart);
  const departments = useDepartmentOptions();
  const assign = useAssignShift();
  const publish = usePublishRoster();
  const copy = useCopyPreviousWeek();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string>();
  const [confirmingCopy, setConfirmingCopy] = useState(false);

  const data = roster.data;
  const allRows = useMemo(() => data?.rows ?? [], [data]);
  const days = useMemo(() => data?.days ?? [], [data]);
  const shifts = useMemo(() => data?.shifts ?? [], [data]);
  const coverage = useMemo(() => coverageOf(allRows, days), [allRows, days]);
  const gaps = coverageGaps(shifts, coverage, days);
  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return allRows.filter(
      (row) =>
        (!department || row.departmentId === department) &&
        (!needle || row.employee.fullName.toLowerCase().includes(needle)),
    );
  }, [allRows, department, search]);
  const today = toISODate(new Date());
  const editable = days.some((day) => day >= today);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        titleAdornment={
          data && (
            <StatusBadge
              tone={data.published ? 'success' : 'warning'}
              label={data.published ? 'Published' : 'Draft'}
            />
          )
        }
        description={
          data?.published && data.publishedAt
            ? `Published ${format.dateTime(data.publishedAt)}${data.publishedBy ? ` by ${data.publishedBy}` : ''}. Changes reach people as soon as you make them.`
            : 'Plan the week, check cover against the minimums, then publish it to everyone on the roster.'
        }
        actions={
          <>
            <WeekNavigator
              value={weekStart}
              onChange={setWeekStart}
              onThisWeek={() => setWeekStart(thisWeek())}
            />
            {data && !data.published && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setConfirmingCopy(true)}
                  disabled={copy.isPending}
                >
                  <CopyPlus aria-hidden />
                  Copy last week
                </Button>
                <Button onClick={() => publish.mutate(weekStart)} disabled={publish.isPending}>
                  <Send aria-hidden />
                  Publish roster
                </Button>
              </>
            )}
          </>
        }
      />

      <StatGrid>
        <KpiCard
          label="People rostered"
          value={String(allRows.length)}
          icon={Users}
          tone="primary"
          footnote={`Across ${new Set(allRows.map((row) => row.departmentId)).size} departments`}
        />
        <KpiCard
          label="Shifts this week"
          value={String(assignedShiftCount(allRows))}
          icon={CalendarClock}
          tone="info"
          footnote="Days off not counted"
        />
        <KpiCard
          label="Coverage gaps"
          value={String(gaps.length)}
          icon={TriangleAlert}
          tone={gaps.length ? 'danger' : 'success'}
          footnote={
            gaps[0]
              ? `${gaps[0].shift.name} on ${format.pattern(gaps[0].day, 'EEE d MMM')} is ${gaps[0].shift.minStaff - gaps[0].staffed} short`
              : 'Every shift meets its minimum'
          }
        />
        <KpiCard
          label="Shift patterns"
          value={String(shifts.length)}
          icon={CalendarCheck2}
          tone="violet"
          footnote="Plus weekly offs"
        />
      </StatGrid>

      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchInput onSearch={setSearch} placeholder="Find a person" className="sm:w-64" />
        <FilterSelect
          label="Departments"
          value={department}
          options={departments.data ?? []}
          onChange={setDepartment}
        />
      </div>

      <QueryState query={roster} loading={<LoadingState variant="page" />}>
        {() => (
          <>
            <ShiftDayOverview
              key={weekStart}
              days={days}
              shifts={shifts}
              rows={rows}
              coverage={coverage}
              today={today}
            />
            <section className="space-y-3" aria-labelledby="weekly-roster-heading">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 id="weekly-roster-heading" className="text-base font-semibold">
                  Weekly roster
                </h2>
                <p className="text-xs text-muted-foreground">
                  {editable
                    ? 'Pick a cell to change that day’s shift. Past days are locked.'
                    : 'This week is over, so the roster is read-only.'}
                </p>
              </div>
              <RosterGrid
                days={days}
                shifts={shifts}
                rows={rows}
                coverage={coverage}
                today={today}
                onAssign={(row, date, shiftCode) =>
                  assign.mutate({ weekStart, row, date, shiftCode })
                }
              />
            </section>
          </>
        )}
      </QueryState>

      <ConfirmDialog
        open={confirmingCopy}
        onOpenChange={setConfirmingCopy}
        title="Copy last week's roster?"
        description="Every shift and weekly off from last week replaces this week's draft. You can still change any day before publishing."
        confirmLabel="Copy shifts"
        onConfirm={() => copy.mutateAsync(weekStart)}
      />
    </PageTransition>
  );
}
