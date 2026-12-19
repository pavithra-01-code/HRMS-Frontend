import { createColumnHelper } from '@tanstack/react-table';
import { differenceInCalendarDays } from 'date-fns';
import {
  BadgeCheck,
  CalendarClock,
  CalendarPlus,
  ClipboardList,
  Hourglass,
  Star,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { FilterSelect } from '@/components/common/FilterSelect';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { PersonCell } from '@/components/common/PersonCell';
import { ProgressRing } from '@/components/common/ProgressRing';
import { SearchInput } from '@/components/common/SearchInput';
import { StatGrid } from '@/components/common/StatGrid';
import { DepartmentTag } from '@/components/common/DepartmentTag';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { PageTransition } from '@/components/motion/PageTransition';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableRowActions } from '@/components/tables/DataTableRowActions';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import type { Option } from '@/types/common/common.types';

import { ExtendProbationDialog } from '../components/lifecycle/ExtendProbationDialog';
import {
  LIFECYCLE_ROUTES,
  PROBATION_DUE_SOON_DAYS,
  PROBATION_MONTHS,
  PROBATION_REVIEW_META,
  PROBATION_REVIEW_STATES,
} from '../constants/lifecycle.constants';
import { useDepartmentIcons } from '../hooks/useDepartmentIcons';
import { useProbation, useProbationDecision } from '../hooks/useLifecycle';
import type { Probationer } from '../types/lifecycle.types';

const column = createColumnHelper<Probationer>();
const REVIEW_OPTIONS: Option[] = PROBATION_REVIEW_STATES.map((state) => ({
  value: state,
  label: PROBATION_REVIEW_META[state].label,
}));

type Deadline = 'OVERDUE' | 'DUE_SOON' | 'LATER';
const DEADLINE_OPTIONS: { value: Deadline; label: string }[] = [
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'DUE_SOON', label: `Ending in ${PROBATION_DUE_SOON_DAYS} days` },
  { value: 'LATER', label: `More than ${PROBATION_DUE_SOON_DAYS} days left` },
];

const daysLeft = (probationer: Probationer, today: Date) =>
  differenceInCalendarDays(new Date(probationer.probationEndsOn), today);

function deadlineOf(probationer: Probationer, today: Date): Deadline {
  const left = daysLeft(probationer, today);
  if (left < 0) return 'OVERDUE';
  return left <= PROBATION_DUE_SOON_DAYS ? 'DUE_SOON' : 'LATER';
}

const uniqueOptions = (pairs: readonly Option[]): Option[] =>
  [...new Map(pairs.map((pair) => [pair.value, pair])).values()].sort((a, b) =>
    a.label.localeCompare(b.label),
  );

function elapsedPercent({ dateOfJoining, probationEndsOn }: Probationer, today: Date) {
  const total = differenceInCalendarDays(new Date(probationEndsOn), new Date(dateOfJoining));
  const done = differenceInCalendarDays(today, new Date(dateOfJoining));
  return total <= 0 ? 100 : (done / total) * 100;
}

/** HR-10: new joiners on probation, with the manager's review and confirm / extend actions. */
export default function ProbationPage() {
  const title = useNavItemLabel(LIFECYCLE_ROUTES.probation, 'Probation & Confirmation');
  usePageTitle(title);

  const format = useFormatters();
  const departmentIcon = useDepartmentIcons();
  const probation = useProbation();
  const decide = useProbationDecision();
  const [search, setSearch] = useState('');
  const [review, setReview] = useState<string>();
  const [department, setDepartment] = useState<string>();
  const [manager, setManager] = useState<string>();
  const [endMonth, setEndMonth] = useState<string>();
  const [deadline, setDeadline] = useState<string>();
  const [confirming, setConfirming] = useState<Probationer | null>(null);
  const [extending, setExtending] = useState<Probationer | null>(null);

  const today = useMemo(() => new Date(), []);
  const probationers = useMemo(() => probation.data?.probationers ?? [], [probation.data]);
  const monthOf = (row: Probationer) => format.pattern(row.probationEndsOn, 'yyyy-MM');

  const departmentOptions = useMemo(
    () =>
      uniqueOptions(
        probationers.map(({ employee }) => ({
          value: employee.departmentId,
          label: employee.departmentName,
        })),
      ),
    [probationers],
  );
  const managerOptions = useMemo(
    () => uniqueOptions(probationers.map((row) => ({ value: row.manager, label: row.manager }))),
    [probationers],
  );
  const endMonthOptions = useMemo(
    () =>
      [
        ...new Map(
          probationers.map((row) => [
            format.pattern(row.probationEndsOn, 'yyyy-MM'),
            format.pattern(row.probationEndsOn, 'MMM yyyy'),
          ]),
        ),
      ]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([value, label]) => ({ value, label })),
    [format, probationers],
  );

  const needle = search.trim().toLowerCase();
  const rows = probationers
    .filter(
      (row) =>
        (!review || row.review === review) &&
        (!department || row.employee.departmentId === department) &&
        (!manager || row.manager === manager) &&
        (!endMonth || monthOf(row) === endMonth) &&
        (!deadline || deadlineOf(row, today) === deadline) &&
        row.employee.fullName.toLowerCase().includes(needle),
    )
    .sort((a, b) => a.probationEndsOn.localeCompare(b.probationEndsOn));

  const columns = useMemo(
    () => [
      column.accessor((row) => row.employee.fullName, {
        id: 'employee',
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonCell
            name={original.employee.fullName}
            avatarUrl={original.employee.avatarUrl}
            subtitle={original.employee.designation}
          />
        ),
      }),
      column.accessor((row) => row.employee.departmentName, {
        id: 'department',
        header: 'Department',
        meta: { label: 'Department' },
        cell: ({ row: { original } }) => (
          <DepartmentTag
            departmentId={original.employee.departmentId}
            name={original.employee.departmentName}
            icon={departmentIcon(original.employee.departmentId)}
          />
        ),
      }),
      column.accessor('manager', {
        header: 'Manager',
        meta: { label: 'Manager', cellClassName: 'text-[13px] text-muted-foreground' },
      }),
      column.accessor('probationEndsOn', {
        header: 'Probation ends',
        meta: { label: 'Probation ends', headerClassName: 'min-w-44' },
        cell: ({ row: { original } }) => {
          const left = daysLeft(original, today);
          const urgency =
            left < 0
              ? { stroke: 'stroke-destructive', text: 'text-destructive' }
              : left <= PROBATION_DUE_SOON_DAYS
                ? { stroke: 'stroke-warning', text: 'text-warning' }
                : { stroke: 'stroke-primary', text: 'text-muted-foreground' };
          return (
            <div className="flex items-center gap-3">
              <ProgressRing
                value={elapsedPercent(original, today)}
                label={`Probation progress for ${original.employee.fullName}`}
                indicatorClassName={urgency.stroke}
              >
                <span className="text-[10px] font-semibold tabular-nums">{Math.abs(left)}d</span>
              </ProgressRing>
              <div className="min-w-0 text-[13px]">
                <p className="font-medium">{format.date(original.probationEndsOn)}</p>
                <p className={`text-xs ${urgency.text}`}>
                  {left < 0 ? `${-left} days overdue` : `${left} days left`}
                </p>
              </div>
            </div>
          );
        },
      }),
      column.accessor('review', {
        header: 'Manager review',
        meta: { label: 'Manager review' },
        cell: ({ row: { original } }) => (
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              tone={PROBATION_REVIEW_META[original.review].tone}
              label={PROBATION_REVIEW_META[original.review].label}
            />
            {original.rating !== undefined && (
              <span className="flex items-center gap-1 text-xs font-medium">
                <Star className="size-3.5 fill-warning text-warning" aria-hidden />
                {original.rating.toFixed(1)}
              </span>
            )}
            {original.extendedMonths && (
              <span className="text-xs text-muted-foreground">
                Extended {original.extendedMonths}m
              </span>
            )}
          </div>
        ),
      }),
      column.display({
        id: 'actions',
        enableHiding: false,
        meta: { headerClassName: 'w-12' },
        cell: ({ row: { original } }) => (
          <DataTableRowActions
            label={original.employee.fullName}
            actions={[
              {
                label: 'Confirm employment',
                icon: BadgeCheck,
                onSelect: () => setConfirming(original),
                permission: PERMISSIONS.EMPLOYEE.CONFIRM,
              },
              {
                label: 'Extend probation',
                icon: CalendarPlus,
                onSelect: () => setExtending(original),
                permission: PERMISSIONS.EMPLOYEE.CONFIRM,
              },
            ]}
          />
        ),
      }),
    ],
    [departmentIcon, format, today],
  );

  const dueSoon = probationers.filter((row) => daysLeft(row, today) <= PROBATION_DUE_SOON_DAYS);
  const awaiting = probationers.filter((row) => row.review === 'AWAITING_REVIEW');

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Confirm or extend new joiners as their probation comes to an end."
      />

      <StatGrid>
        <KpiCard
          label="On probation"
          value={String(probationers.length)}
          icon={Hourglass}
          tone="primary"
          footnote={`${PROBATION_MONTHS}-month probation period`}
        />
        <KpiCard
          label={`Ending in ${PROBATION_DUE_SOON_DAYS} days`}
          value={String(dueSoon.length)}
          icon={CalendarClock}
          tone="warning"
          footnote="Decide before the end date"
        />
        <KpiCard
          label="Awaiting manager review"
          value={String(awaiting.length)}
          icon={ClipboardList}
          tone="info"
          footnote="Reminders go out weekly"
        />
        <KpiCard
          label="Confirmed this quarter"
          value={String(probation.data?.confirmedThisQuarter ?? 0)}
          icon={BadgeCheck}
          tone="success"
          footnote="Moved to permanent"
        />
      </StatGrid>

      {probation.isError ? (
        <ErrorState error={probation.error} onRetry={() => void probation.refetch()} />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={probation.isPending}
          getRowId={(row) => row.employee.id}
          empty={
            probationers.length > 0 ? (
              <EmptyState
                icon={BadgeCheck}
                title="No matching probationers"
                description="Try a different search or clear the filters."
              />
            ) : (
              <EmptyState
                icon={BadgeCheck}
                title="No one is on probation"
                description="New joiners appear here until they are confirmed."
              />
            )
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={<SearchInput onSearch={setSearch} placeholder="Search by name" />}
              filters={
                <>
                  <FilterSelect
                    label="Review states"
                    value={review}
                    options={REVIEW_OPTIONS}
                    onChange={setReview}
                  />
                  <FilterSelect
                    label="Departments"
                    value={department}
                    options={departmentOptions}
                    onChange={setDepartment}
                  />
                  <FilterSelect
                    label="Managers"
                    value={manager}
                    options={managerOptions}
                    onChange={setManager}
                  />
                  <FilterSelect
                    label="End months"
                    value={endMonth}
                    options={endMonthOptions}
                    onChange={setEndMonth}
                  />
                  <FilterSelect
                    label="Deadlines"
                    value={deadline}
                    options={DEADLINE_OPTIONS}
                    onChange={setDeadline}
                  />
                </>
              }
            />
          )}
        />
      )}

      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => !open && setConfirming(null)}
        title="Confirm employment?"
        description={
          confirming &&
          `${confirming.employee.fullName} becomes a permanent employee and receives a confirmation letter.`
        }
        confirmLabel="Confirm"
        onConfirm={() =>
          confirming &&
          decide.mutateAsync({
            employeeId: confirming.employee.id,
            fullName: confirming.employee.fullName,
            decision: 'CONFIRM',
          })
        }
      />
      <ExtendProbationDialog
        fullName={extending?.employee.fullName}
        designation={extending?.employee.designation}
        probationEndsOn={extending?.probationEndsOn}
        open={extending !== null}
        onOpenChange={(open) => !open && setExtending(null)}
        onExtend={(months, comment) =>
          extending
            ? decide.mutateAsync({
                employeeId: extending.employee.id,
                fullName: extending.employee.fullName,
                decision: 'EXTEND',
                months,
                comment,
              })
            : Promise.resolve()
        }
      />
    </PageTransition>
  );
}
