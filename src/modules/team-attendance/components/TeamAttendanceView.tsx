import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ClipboardList, Users } from 'lucide-react';
import { useNavigate } from 'react-router';

import { PersonCell } from '@/components/common/PersonCell';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { attendanceApi, attendanceKeys, type TeamRow } from '@/services/hrms/attendance';
import { attendanceApprovalsApi, teamApprovalKeys } from '@/services/hrms/teamApprovals';
import { cn } from '@/utils/cn';

import { addDaysIso, formatTeamDayLabel, localTodayIso } from '../utils/dates';
import {
  isClockedInRow,
  teamAttendanceStatusLabel,
  teamAttendanceTone,
} from '../utils/statusTone';

export type TeamAttendanceViewProps = {
  /** Browser tab / page heading. */
  title?: string;
  description?: string;
  /** Route for the "View requests" CTA (attendance approvals). */
  approvalsPath: string;
  /** Show the pending-requests banner above the board. Default true. */
  showPendingBanner?: boolean;
};

function matchesSearch(row: TeamRow, needle: string) {
  if (!needle) return true;
  return `${row.employeeName} ${row.employeeCode} ${row.designation} ${row.status}`
    .toLowerCase()
    .includes(needle);
}

/** Shared Team Attendance board for Team Lead, Manager, HR Admin and Super Admin. */
export function TeamAttendanceView({
  title = 'Team Attendance',
  description = 'Daily clock-in status for your team.',
  approvalsPath,
  showPendingBanner = true,
}: TeamAttendanceViewProps) {
  usePageTitle(title);
  const navigate = useNavigate();
  const [date, setDate] = useState(localTodayIso);
  const [query, setQuery] = useState('');
  const [searchKey, setSearchKey] = useState(0);

  const team = useQuery({
    queryKey: attendanceKeys.team(date),
    queryFn: () => attendanceApi.team(date),
  });

  const pending = useQuery({
    queryKey: teamApprovalKeys.attendance({ status: 'Pending' }),
    queryFn: () => attendanceApprovalsApi.list({ status: 'Pending' }),
    enabled: showPendingBanner,
  });

  const rows = team.data?.rows ?? [];
  const clockedIn = team.data?.clockedIn ?? 0;
  const total = team.data?.total ?? 0;
  const pendingCount = pending.data?.length ?? 0;
  const needle = query.trim().toLowerCase();
  const visible = useMemo(() => rows.filter((row) => matchesSearch(row, needle)), [rows, needle]);

  return (
    <PageTransition className="space-y-4">
      <PageHeader title={title} description={description} />

      {showPendingBanner && pendingCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
          <p>
            {pendingCount} pending attendance request{pendingCount === 1 ? '' : 's'} (WFH,
            regularization, on duty, hourly permission).
          </p>
          <Button type="button" size="sm" onClick={() => navigate(approvalsPath)}>
            Open Attendance Approvals
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-success/40 bg-success/10 px-3 py-2">
              <span className="text-[10px] font-semibold tracking-wide text-success uppercase">
                Clocked in
              </span>
              <strong className="text-lg tabular-nums leading-none text-foreground">{clockedIn}</strong>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-info/40 bg-info/10 px-3 py-2">
              <span className="text-[10px] font-semibold tracking-wide text-info uppercase">
                Team
              </span>
              <strong className="text-lg tabular-nums leading-none text-foreground">{total}</strong>
            </div>
            <p className="text-sm font-medium">
              {clockedIn}/{total} employees clocked in
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                title="Previous day"
                onClick={() => setDate((current) => addDaysIso(current, -1))}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <div className="min-w-[9.5rem] text-center text-sm font-semibold tabular-nums">
                {formatTeamDayLabel(date)}
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                title="Next day"
                onClick={() => setDate((current) => addDaysIso(current, 1))}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => navigate(approvalsPath)}
            >
              <ClipboardList className="size-3.5" />
              View requests
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
          <SearchInput
            key={searchKey}
            placeholder="Search name, code, designation…"
            onSearch={setQuery}
            className="max-w-sm flex-1"
          />
          {query ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('');
                setSearchKey((key) => key + 1);
              }}
            >
              Clear
            </Button>
          ) : null}
        </div>

        {team.isLoading ? (
          <div className="p-4">
            <LoadingState variant="rows" />
          </div>
        ) : null}

        {team.isError ? (
          <p className="m-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
            {getErrorMessage(team.error)}
          </p>
        ) : null}

        {!team.isLoading && !team.isError && rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No team members"
              description="No direct reports (or company employees) to show for this date."
            />
          </div>
        ) : null}

        {!team.isLoading && !team.isError && rows.length > 0 && visible.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No matches" description="Try a different search term." />
          </div>
        ) : null}

        {!team.isLoading && !team.isError && visible.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Clock in</TableHead>
                <TableHead>Clock out</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Overtime</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((row) => {
                const clocked = isClockedInRow(row.status, row.clockIn);
                return (
                  <TableRow
                    key={`${row.employeeCode}-${row.employeeName}`}
                    className={cn(clocked && 'bg-success/5')}
                  >
                    <TableCell>
                      <PersonCell name={row.employeeName} subtitle={row.employeeCode} size="sm" />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.designation || '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        label={teamAttendanceStatusLabel(row.status)}
                        tone={teamAttendanceTone(row.status)}
                      />
                    </TableCell>
                    <TableCell className="tabular-nums">{row.clockIn || '—'}</TableCell>
                    <TableCell className="tabular-nums">{row.clockOut || '—'}</TableCell>
                    <TableCell className="tabular-nums">{row.hours || '—'}</TableCell>
                    <TableCell className="tabular-nums">{row.overtime || '—'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : null}
      </div>
    </PageTransition>
  );
}
