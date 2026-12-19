import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { APP_CONFIG } from '@/config/app.config';
import { ROLES } from '@/constants/role.constants';
import { useAuth } from '@/hooks/auth/useAuth';
import { useModuleAccess } from '@/hooks/modules/useModuleAccess';
import {
  addDaysIso,
  formatTeamDayLabel,
  localTodayIso,
} from '@/modules/team-attendance/utils/dates';
import { celebrationLabel, celebrationYearsLabel, dayHeading } from '@/roles/common/celebrations/celebrationCopy';
import { CelebrationsList } from '@/roles/common/celebrations/CelebrationsList';
import { CelebrationsWishDialog } from '@/roles/common/celebrations/CelebrationsWishDialog';
import type { CelebrationItem, CelebrationKind } from '@/roles/common/celebrations/celebrationTypes';
import { useCelebrations, useSendCelebrationWish } from '@/roles/common/celebrations/useCelebrations';
import { formatInrCompact } from '@/roles/common/hrms/statusLabel';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { attendanceApi, attendanceKeys } from '@/services/hrms/attendance';
import type { NamedPoint } from '@/services/hrms/dashboard';
import { employeesApi, employeeKeys, emptyDirectoryQuery } from '@/services/hrms/employees';
import { payrollAdminApi, payrollAdminKeys } from '@/services/hrms/payrollAdmin';
import { leaveApprovalsApi, teamApprovalKeys } from '@/services/hrms/teamApprovals';
import { teamEmployeesApi } from '@/services/hrms/teamEmployees';
import { timeKeys, timeMastersApi } from '@/services/hrms/timeMasters';
import { usePermissionStore } from '@/stores/permission/permission.store';
import { useUiStore } from '@/stores/ui/ui.store';

import { AttendanceInsightsPanel, type AttendanceSubTab } from './AttendanceInsightsPanel';
import {
  DrawerEmpty,
  DrawerLoading,
  DrawerPersonList,
  DrawerScroll,
  DrawerSearch,
  DrawerStatList,
  type DrawerPersonRow,
} from './DrawerList';
import { DrawerShell } from './DrawerShell';
import { WorkforceTrendDetailsPanel } from './WorkforceTrendDetailsPanel';
import type {
  DashboardActivityItem,
  DashboardDrawerState,
  DashboardQueueItem,
} from './types';

function matchesNeedle(haystack: string, needle: string) {
  if (!needle) return true;
  return haystack.toLowerCase().includes(needle);
}

/** Manager / TL share team routes; SA / HR use ops desks. */
function useDashboardFooterHrefs() {
  const { user } = useAuth();
  const roles = usePermissionStore((state) => state.roles);
  const teamLeadOrManager =
    Boolean(user?.isLineManagerOnly) ||
    roles.includes(ROLES.MANAGER) ||
    roles.includes(ROLES.TEAM_LEAD);
  return {
    leaveApprovals: teamLeadOrManager ? '/leave/approvals' : '/ops/team/leave-approvals',
    teamAttendance: teamLeadOrManager ? '/team/attendance' : '/ops/time/team-attendance',
  };
}

function statusBadgeClass(status: string) {
  const s = status.toLowerCase();
  if (s.includes('present') || s.includes('approved') || s.includes('active'))
    return 'bg-success/10 text-success';
  if (s.includes('leave') || s.includes('pending') || s.includes('late'))
    return 'bg-warning/10 text-warning';
  if (s.includes('absent') || s.includes('reject')) return 'bg-destructive/10 text-destructive';
  return undefined;
}

/** Chart focus is `Mon|present` or `yyyy-MM-dd|present`; map weekday labels via point order. */
function resolveAttendanceFocusDate(points: NamedPoint[], dayPart: string | undefined) {
  const raw = dayPart?.trim() ?? '';
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const index = points.findIndex((point) => point.label.toLowerCase() === raw.toLowerCase());
  if (index < 0 || points.length === 0) return null;
  return addDaysIso(localTodayIso(), -(points.length - 1 - index));
}

function matchesAttendanceStatusFocus(status: string, focusKey: string) {
  const value = status.toLowerCase();
  if (!focusKey || focusKey === 'all' || focusKey === 'status-mix') return true;
  if (focusKey === 'present') return value.includes('present') || value.includes('late');
  if (focusKey === 'leave') return value.includes('leave') || value.includes('wfh');
  if (focusKey === 'absent') return value.includes('absent');
  if (focusKey === 'unmarked')
    return (
      value.includes('not marked') ||
      value.includes('unmarked') ||
      value.includes('missingcheckout') ||
      value.includes('incomplete') ||
      (!value.includes('present') &&
        !value.includes('late') &&
        !value.includes('leave') &&
        !value.includes('wfh') &&
        !value.includes('workfromhome') &&
        !value.includes('absent') &&
        !value.includes('weekend'))
    );
  return value.includes(focusKey);
}

export function EmployeesPanel({
  organizationId,
  onClose,
}: {
  organizationId?: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const roles = usePermissionStore((state) => state.roles);
  const teamScoped =
    Boolean(user?.isLineManagerOnly) ||
    roles.includes(ROLES.MANAGER) ||
    roles.includes(ROLES.TEAM_LEAD);
  const footers = useDashboardFooterHrefs();
  const [search, setSearch] = useState('');
  const query = useMemo(
    () => ({
      ...emptyDirectoryQuery(),
      pageNumber: 1,
      pageSize: 40,
      search,
      organizations: organizationId ? [organizationId] : [],
    }),
    [organizationId, search],
  );
  const directory = useQuery({
    queryKey: employeeKeys.list(query),
    queryFn: () => employeesApi.list(query),
    enabled: !teamScoped,
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });
  const team = useQuery({
    queryKey: ['team-employees', search],
    queryFn: () => teamEmployeesApi.list(search),
    enabled: teamScoped,
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const list = teamScoped ? team : directory;
  const rows: DrawerPersonRow[] = teamScoped
    ? (team.data ?? []).map((item) => ({
        id: item.id,
        name: item.fullName,
        meta: [item.employeeCode, item.department, item.designation].filter(Boolean).join(' · '),
        badge: item.employmentStatus || (item.isActive ? 'Active' : 'Inactive'),
        badgeClassName: statusBadgeClass(item.employmentStatus || (item.isActive ? 'Active' : '')),
      }))
    : (directory.data?.items ?? []).map((item) => ({
        id: item.id,
        name: item.fullName,
        meta: [item.employeeCode, item.department, item.designation].filter(Boolean).join(' · '),
        badge: item.employmentStatus || (item.isActive ? 'Active' : 'Inactive'),
        badgeClassName: statusBadgeClass(item.employmentStatus || (item.isActive ? 'Active' : '')),
      }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={teamScoped ? 'My team' : 'Employees'}
      description={
        teamScoped
          ? 'People who report to you (primary or secondary manager)'
          : 'Directory for the selected organisation'
      }
      count={teamScoped ? rows.length : (directory.data?.totalCount ?? rows.length)}
      footerHref={teamScoped ? footers.teamAttendance : '/employees'}
      footerLabel={teamScoped ? 'Open team attendance' : 'Open directory'}
    >
      <DrawerSearch onSearch={setSearch} placeholder="Search name or code…" />
      <DrawerScroll>
        {list.isLoading ? (
          <DrawerLoading />
        ) : list.isError ? (
          <DrawerEmpty title="Could not load employees" hint={getErrorMessage(list.error)} />
        ) : (
          <DrawerPersonList
            rows={rows}
            emptyHint={teamScoped ? 'No direct reports match this search.' : 'Try another search.'}
          />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function PresentTodayPanel({
  focus,
  onClose,
}: {
  focus?: string;
  onClose: () => void;
}) {
  const footers = useDashboardFooterHrefs();
  const [search, setSearch] = useState('');
  const today = localTodayIso();
  const team = useQuery({
    queryKey: attendanceKeys.team(today),
    queryFn: () => attendanceApi.team(today),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const focusKey = (focus ?? 'present').toLowerCase();
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (team.data?.rows ?? []).filter((row) => {
      if (!matchesAttendanceStatusFocus(row.status, focusKey)) return false;
      return matchesNeedle(`${row.employeeName} ${row.employeeCode} ${row.designation}`, needle);
    });
  }, [focusKey, search, team.data?.rows]);

  const title =
    focusKey === 'leave'
      ? 'On leave today'
      : focusKey === 'absent'
        ? 'Absent today'
        : focusKey === 'unmarked'
          ? 'Not marked today'
          : focusKey === 'all' || focusKey === 'status-mix'
            ? "Today's attendance"
            : 'Present today';

  const rows: DrawerPersonRow[] = filtered.map((row, index) => ({
    id: `${row.employeeCode}-${index}`,
    name: row.employeeName,
    meta: [row.employeeCode, row.designation, row.clockIn ? `In ${row.clockIn}` : null]
      .filter(Boolean)
      .join(' · '),
    badge: row.status,
    badgeClassName: statusBadgeClass(row.status),
  }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
      description={today}
      count={rows.length}
      footerHref={footers.teamAttendance}
      footerLabel="Team attendance"
    >
      <DrawerSearch onSearch={setSearch} placeholder="Search people…" />
      <DrawerScroll>
        {team.isLoading ? (
          <DrawerLoading />
        ) : team.isError ? (
          <DrawerEmpty title="Could not load attendance" hint={getErrorMessage(team.error)} />
        ) : (
          <DrawerPersonList rows={rows} emptyHint="No matching people for this status." />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function PendingLeavePanel({ onClose }: { onClose: () => void }) {
  const footers = useDashboardFooterHrefs();
  const [search, setSearch] = useState('');
  const board = useQuery({
    queryKey: teamApprovalKeys.leave({ status: 'Pending' }),
    queryFn: () => leaveApprovalsApi.board({ status: 'Pending' }),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const rows: DrawerPersonRow[] = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (board.data?.items ?? [])
      .filter((item) =>
        matchesNeedle(
          `${item.employeeName} ${item.employeeCode} ${item.leaveTypeName} ${item.department}`,
          needle,
        ),
      )
      .map((item) => ({
        id: item.id,
        name: item.employeeName,
        meta: `${item.leaveTypeName} · ${item.startDate} → ${item.endDate} · ${item.totalDays}d`,
        badge: item.status,
        badgeClassName: statusBadgeClass(item.status),
      }));
  }, [board.data?.items, search]);

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Pending leave"
      description="Requests waiting for review"
      count={board.data?.pending ?? rows.length}
      footerHref={footers.leaveApprovals}
      footerLabel="Leave approvals"
    >
      <DrawerSearch onSearch={setSearch} />
      <DrawerScroll>
        {board.isLoading ? (
          <DrawerLoading />
        ) : board.isError ? (
          <DrawerEmpty title="Could not load leave" hint={getErrorMessage(board.error)} />
        ) : (
          <DrawerPersonList rows={rows} emptyTitle="Inbox is clear" emptyHint="No pending leave." />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function PayrollPanel({
  payrollPoint,
  onClose,
}: {
  payrollPoint: number;
  onClose: () => void;
}) {
  const runFilters = { pageNumber: '1', pageSize: '8' };
  // No "Payroll runs" link when the Payroll module is switched off (Access Control → Modules).
  const payrollRunsOff = Boolean(useModuleAccess().moduleForPath('/ops/payroll/runs'));
  const runs = useQuery({
    queryKey: payrollAdminKeys.runs(runFilters),
    queryFn: () => payrollAdminApi.runs(runFilters),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const items = runs.data?.items ?? [];
  const rows = items.map((run) => ({
    id: run.id,
    label: run.runCode,
    value: run.status,
    hint: [
      `${run.periodStart} → ${run.periodEnd}`,
      run.totalNet ? formatInrCompact(run.totalNet) : null,
    ]
      .filter(Boolean)
      .join(' · '),
  }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Monthly payroll"
      description={
        payrollPoint ? `Latest net ${formatInrCompact(payrollPoint)}` : 'Recent payroll runs'
      }
      count={items.length}
      footerHref={payrollRunsOff ? undefined : '/ops/payroll/runs'}
      footerLabel="Payroll runs"
      viewToggle
    >
      <DrawerScroll>
        {runs.isLoading ? (
          <DrawerLoading />
        ) : runs.isError ? (
          <DrawerEmpty title="Could not load payroll" hint={getErrorMessage(runs.error)} />
        ) : items.length === 0 ? (
          <DrawerEmpty title="No payroll runs" hint="Published runs will appear here." />
        ) : (
          <DrawerStatList rows={rows} />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function AttendanceTrendPanel({
  points,
  focus,
  onClose,
}: {
  points: NamedPoint[];
  focus?: string;
  onClose: () => void;
}) {
  const footers = useDashboardFooterHrefs();
  const [search, setSearch] = useState('');
  const [dayPart, seriesPart] = (focus ?? '').split('|');
  const dayFocus = dayPart?.trim().toLowerCase();
  const seriesFocus = seriesPart?.trim().toLowerCase() ?? '';
  const focusedDate = resolveAttendanceFocusDate(points, dayPart);
  const filteredPoints = dayFocus
    ? points.filter((point) => point.label.toLowerCase() === dayFocus)
    : points;

  const team = useQuery({
    queryKey: attendanceKeys.team(focusedDate ?? ''),
    queryFn: () => attendanceApi.team(focusedDate!),
    enabled: Boolean(focusedDate),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const seriesLabel =
    seriesFocus === 'leave'
      ? 'On leave'
      : seriesFocus === 'absent'
        ? 'Absent'
        : seriesFocus === 'present'
          ? 'Present'
          : null;

  const peopleRows: DrawerPersonRow[] = useMemo(() => {
    if (!focusedDate) return [];
    const needle = search.trim().toLowerCase();
    return (team.data?.rows ?? [])
      .filter((row) => matchesAttendanceStatusFocus(row.status, seriesFocus || 'all'))
      .filter((row) =>
        matchesNeedle(`${row.employeeName} ${row.employeeCode} ${row.designation}`, needle),
      )
      .map((row, index) => ({
        id: `${row.employeeCode}-${index}`,
        name: row.employeeName,
        meta: [row.employeeCode, row.designation, row.clockIn ? `In ${row.clockIn}` : null]
          .filter(Boolean)
          .join(' · '),
        badge: row.status,
        badgeClassName: statusBadgeClass(row.status),
      }));
  }, [focusedDate, search, seriesFocus, team.data?.rows]);

  const summaryRows = (filteredPoints.length ? filteredPoints : points).map((point, index) => {
    const present = point.present ?? 0;
    const leave = point.onLeave ?? 0;
    const absent = point.absent ?? 0;
    const value =
      seriesFocus === 'leave'
        ? leave
        : seriesFocus === 'absent'
          ? absent
          : seriesFocus === 'present'
            ? present
            : present;
    const hint =
      seriesFocus === 'leave'
        ? 'On leave'
        : seriesFocus === 'absent'
          ? 'Absent'
          : seriesFocus === 'present'
            ? 'Present'
            : `Leave ${leave} · Absent ${absent}`;
    return {
      id: `${point.label}-${index}`,
      label: point.label,
      value: String(value),
      hint,
    };
  });

  const dayTitleLabel = focusedDate
    ? formatTeamDayLabel(focusedDate)
    : filteredPoints[0]?.label;
  const title = focusedDate
    ? seriesLabel
      ? `Attendance · ${dayTitleLabel} · ${seriesLabel}`
      : `Attendance · ${dayTitleLabel}`
    : 'Attendance';

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
      description={
        focusedDate
          ? seriesLabel
            ? `${seriesLabel} for the selected day`
            : 'Team attendance for the selected day'
          : 'Last 7 days'
      }
      count={focusedDate ? peopleRows.length : summaryRows.length}
      footerHref={footers.teamAttendance}
      footerLabel="Team attendance"
      viewToggle={!focusedDate}
    >
      {focusedDate ? (
        <>
          <DrawerSearch onSearch={setSearch} placeholder="Search people…" />
          <DrawerScroll>
            {team.isLoading ? (
              <DrawerLoading />
            ) : team.isError ? (
              <DrawerEmpty title="Could not load attendance" hint={getErrorMessage(team.error)} />
            ) : (
              <DrawerPersonList
                rows={peopleRows}
                emptyHint={
                  seriesLabel
                    ? `No ${seriesLabel.toLowerCase()} people for this day.`
                    : 'No team attendance for this day.'
                }
              />
            )}
          </DrawerScroll>
        </>
      ) : (
        <DrawerScroll>
          <DrawerStatList rows={summaryRows} />
        </DrawerScroll>
      )}
    </DrawerShell>
  );
}

export function ActivityPanel({
  items,
  onClose,
}: {
  items: DashboardActivityItem[];
  onClose: () => void;
}) {
  const rows = items.map((item, index) => ({
    id: `${item.who}-${item.when ?? index}`,
    label: item.who,
    value: item.when
      ? new Date(item.when).toLocaleString('en-GB', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—',
    hint: item.what,
  }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Recent activity"
      description="Actions across the workspace"
      count={rows.length}
      viewToggle
    >
      <DrawerScroll>
        <DrawerStatList rows={rows} />
      </DrawerScroll>
    </DrawerShell>
  );
}

export function QueuesPanel({
  items,
  onClose,
}: {
  items: DashboardQueueItem[];
  onClose: () => void;
}) {
  const rows = items.map((item) => ({
    id: item.label,
    label: item.label,
    value: item.count,
    hint: 'Open full queue',
    href: item.to,
    onClick: onClose,
  }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Queues"
      description="Open items waiting for action"
      count={items.reduce((sum, item) => sum + Number(item.count || 0), 0)}
      footerHref="/inbox"
      footerLabel="View inbox"
      viewToggle
    >
      <DrawerScroll>
        {items.length === 0 ? (
          <DrawerEmpty title="No open queues" hint="Pending leave, onboarding and exits will show here." />
        ) : (
          <DrawerStatList rows={rows} />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function HolidaysPanel({ onClose }: { onClose: () => void }) {
  const list = useQuery({
    queryKey: timeKeys.holidays({ upcoming: '1' }),
    queryFn: () => timeMastersApi.holidays({ isActive: 'true' }),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const rows = (list.data?.items ?? [])
    .filter((row) => {
      const date = new Date(row.holidayDate);
      return !Number.isNaN(date.getTime()) && date >= today;
    })
    .sort((a, b) => a.holidayDate.localeCompare(b.holidayDate))
    .map((row) => ({
      id: row.id,
      label: row.name,
      value: row.holidayDate.slice(0, 10),
      hint: row.shiftName || undefined,
    }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Holidays"
      description="Upcoming company holidays"
      count={rows.length}
      footerHref="/ops/time/holidays"
      footerLabel="Holiday calendar"
      viewToggle
    >
      <DrawerScroll>
        {list.isLoading ? (
          <DrawerLoading />
        ) : list.isError ? (
          <DrawerEmpty title="Could not load holidays" hint={getErrorMessage(list.error)} />
        ) : (
          <DrawerStatList rows={rows} />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function LeaveMixPanel({
  focus,
  onClose,
}: {
  focus?: string;
  onClose: () => void;
}) {
  const footers = useDashboardFooterHrefs();
  const [search, setSearch] = useState('');
  const status =
    focus === 'approved' || focus === 'pending' || focus === 'rejected'
      ? focus.charAt(0).toUpperCase() + focus.slice(1)
      : undefined;
  const board = useQuery({
    queryKey: teamApprovalKeys.leave({ status: status ?? 'all' }),
    queryFn: () => leaveApprovalsApi.board(status ? { status } : {}),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const rows: DrawerPersonRow[] = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (board.data?.items ?? [])
      .filter((item) =>
        matchesNeedle(`${item.employeeName} ${item.leaveTypeName} ${item.status}`, needle),
      )
      .slice(0, 40)
      .map((item) => ({
        id: item.id,
        name: item.employeeName,
        meta: `${item.leaveTypeName} · ${item.startDate} → ${item.endDate}`,
        badge: item.status,
        badgeClassName: statusBadgeClass(item.status),
      }));
  }, [board.data?.items, search]);

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={status ? `${status} leave` : 'Leave mix'}
      description="Latest leave-cycle requests"
      count={rows.length}
      footerHref={footers.leaveApprovals}
      footerLabel="Leave approvals"
    >
      <DrawerSearch onSearch={setSearch} />
      <DrawerScroll>
        {board.isLoading ? (
          <DrawerLoading />
        ) : board.isError ? (
          <DrawerEmpty title="Could not load leave" hint={getErrorMessage(board.error)} />
        ) : (
          <DrawerPersonList
            rows={rows}
            emptyTitle="No leave requests found"
            emptyHint={
              status
                ? `No ${status.toLowerCase()} leave in the current cycle.`
                : 'No leave requests in the current cycle.'
            }
          />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function CompaniesPanel({
  companies,
  focusId,
  onClose,
}: {
  companies: { id: string; name: string; code?: string | null }[];
  focusId?: string;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const rows = companies
    .filter((item) => matchesNeedle(`${item.name} ${item.code ?? ''}`, search.trim().toLowerCase()))
    .map((item) => ({
      id: item.id,
      label: item.name,
      value: item.code || '—',
      hint: focusId === item.id ? 'Selected on dashboard' : undefined,
    }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Companies"
      description="Organisations on this tenant"
      count={companies.length}
    >
      <DrawerSearch onSearch={setSearch} placeholder="Search companies…" />
      <DrawerScroll>
        <DrawerStatList rows={rows} />
      </DrawerScroll>
    </DrawerShell>
  );
}

export function CelebrationsPanel({
  organizationId,
  onClose,
}: {
  organizationId?: string;
  onClose: () => void;
}) {
  const query = useCelebrations(organizationId);
  const send = useSendCelebrationWish(organizationId);
  const [selected, setSelected] = useState<CelebrationItem | null>(null);
  const view = useUiStore((state) => state.tableView);
  const items = query.data?.items ?? [];
  const tableRows: DrawerPersonRow[] = items.map((item) => ({
    id: item.eventId,
    name: item.employeeName,
    meta: [
      celebrationLabel(item.kind as CelebrationKind),
      item.isToday ? 'Today' : dayHeading(item.eventDate),
      celebrationYearsLabel(item),
      item.employeeCode,
    ]
      .filter(Boolean)
      .join(' · '),
    badge: item.kind === 'Birthday' ? 'Birthday' : 'Anniversary',
    badgeClassName:
      item.kind === 'Birthday' ? 'bg-success/10 text-success' : 'bg-primary/10 text-primary',
  }));

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Celebrations"
      description="Birthdays and work anniversaries"
      count={items.length}
      viewToggle
    >
      <DrawerScroll className="py-3">
        {query.isLoading ? (
          <DrawerLoading />
        ) : query.isError ? (
          <DrawerEmpty title="Could not load celebrations" hint={getErrorMessage(query.error)} />
        ) : items.length === 0 ? (
          <DrawerEmpty title="No celebrations soon" hint="Nothing in the next 90 days." />
        ) : view === 'table' ? (
          <DrawerPersonList rows={tableRows} />
        ) : (
          <CelebrationsList items={items} onOpen={setSelected} />
        )}
      </DrawerScroll>
      <CelebrationsWishDialog
        item={selected}
        pending={send.isPending}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        onSend={(message) => {
          if (!selected) return;
          send.mutate(
            {
              eventId: selected.eventId,
              employeeId: selected.employeeId,
              kind: selected.kind,
              eventDate: selected.eventDate,
              message,
            },
            { onSuccess: () => setSelected(null) },
          );
        }}
      />
    </DrawerShell>
  );
}

function resolveAttendanceInsightFocus(focus?: string): {
  subTab: AttendanceSubTab;
  recordType?: 'all' | 'permission' | 'exception';
  statusGroup?:
    | 'all'
    | 'not-punched-no-leave-wfh'
    | 'approved'
    | 'waiting-approval'
    | 'not-approved'
    | 'without-permission'
    | 'covered';
} {
  if (focus === 'permissions') return { subTab: 'permissions', recordType: 'permission', statusGroup: 'approved' };
  if (focus === 'exceptions' || focus === 'without-permission' || focus === 'not-punched-no-leave-wfh') {
    return {
      subTab: 'permissions',
      recordType: 'exception',
      statusGroup: 'not-punched-no-leave-wfh',
    };
  }
  if (focus === 'waiting-approval') {
    return { subTab: 'permissions', recordType: 'all', statusGroup: 'waiting-approval' };
  }
  if (focus === 'not-approved') {
    return { subTab: 'permissions', recordType: 'all', statusGroup: 'not-approved' };
  }
  if (focus === 'wfh') return { subTab: 'wfh' };
  if (focus === 'leave' || focus === 'leave-wfh') return { subTab: 'leave' };
  if (focus === 'breaks') return { subTab: 'breaks' };
  if (focus === 'employee' || focus === 'checkins') return { subTab: focus };
  return { subTab: 'leave' };
}

export function AttendanceInsightsDetailsPanel({
  organizationId,
  focus,
  startDate,
  endDate,
  onClose,
}: {
  organizationId?: string;
  focus?: string;
  startDate?: string;
  endDate?: string;
  onClose: () => void;
}) {
  // The period comes from the dashboard KPI that opened this drawer (default: last 30 days).
  const today = localTodayIso();
  const attendanceStart = startDate || addDaysIso(today, -29);
  const attendanceEnd = endDate || today;
  const attendanceValid = attendanceStart <= attendanceEnd;
  const resolved = resolveAttendanceInsightFocus(focus);

  return (
    <DrawerShell
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Attendance Insights"
      description="Attendance KPIs and employee records for the selected period."
    >
      <DrawerScroll className="space-y-4 bg-background/40 px-4 py-4 sm:px-5">
        {!attendanceValid ? (
          <DrawerEmpty
            title="Choose attendance dates"
            hint="From date must be on or before To date."
          />
        ) : (
          <AttendanceInsightsPanel
            organizationId={organizationId}
            attendanceStart={attendanceStart}
            attendanceEnd={attendanceEnd}
            initialSubTab={resolved.subTab}
            initialRecordType={resolved.recordType}
            initialStatusGroup={resolved.statusGroup}
          />
        )}
      </DrawerScroll>
    </DrawerShell>
  );
}

export function DashboardDrilldownDrawer({
  drawer,
  organizationId,
  attendancePoints,
  companies,
  payrollPoint,
  activity,
  queues,
  onClose,
}: {
  drawer: DashboardDrawerState | null;
  organizationId?: string;
  headcountPoints: NamedPoint[];
  attendancePoints: NamedPoint[];
  companies: { id: string; name: string; code?: string | null }[];
  payrollPoint: number;
  activity?: DashboardActivityItem[];
  queues?: DashboardQueueItem[];
  onClose: () => void;
}) {
  if (!drawer) return null;

  switch (drawer.type) {
    case 'employees':
      return <EmployeesPanel organizationId={organizationId} onClose={onClose} />;
    case 'present':
    case 'status-mix':
      return <PresentTodayPanel focus={drawer.focus ?? drawer.type} onClose={onClose} />;
    case 'pending-leave':
      return <PendingLeavePanel onClose={onClose} />;
    case 'payroll':
      return <PayrollPanel payrollPoint={payrollPoint} onClose={onClose} />;
    case 'workforce-trend':
      return (
        <WorkforceTrendDetailsPanel
          organizationId={organizationId}
          focus={drawer.focus}
          onClose={onClose}
        />
      );
    case 'attendance':
      return <AttendanceTrendPanel points={attendancePoints} focus={drawer.focus} onClose={onClose} />;
    case 'attendance-insights':
      return (
        <AttendanceInsightsDetailsPanel
          organizationId={organizationId}
          focus={drawer.focus}
          startDate={drawer.startDate}
          endDate={drawer.endDate}
          onClose={onClose}
        />
      );
    case 'leave-mix':
      return <LeaveMixPanel focus={drawer.focus} onClose={onClose} />;
    case 'companies':
      return (
        <CompaniesPanel companies={companies} focusId={drawer.focus} onClose={onClose} />
      );
    case 'celebrations':
      return <CelebrationsPanel organizationId={organizationId} onClose={onClose} />;
    case 'activity':
      return <ActivityPanel items={activity ?? []} onClose={onClose} />;
    case 'queues':
      return <QueuesPanel items={queues ?? []} onClose={onClose} />;
    case 'holidays':
      return <HolidaysPanel onClose={onClose} />;
    default:
      return null;
  }
}
