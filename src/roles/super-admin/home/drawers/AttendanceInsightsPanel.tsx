import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import {
  AlertTriangle,
  Briefcase,
  Clock3,
  Coffee,
  Download,
  Home,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { APP_CONFIG } from '@/config/app.config';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  breakKeys,
  breakManagementApi,
  type BreakDetail,
  type BreakMonitorKpis,
  type BreakMonitorRow,
} from '@/services/hrms/breakManagement';
import {
  dashboardApi,
  dashboardKeys,
  type AttendanceInsightsQuery,
  type CheckInInsightRow,
  type LeaveWfhInsightRow,
} from '@/services/hrms/dashboard';
import { exportCsv } from '@/utils/export/exportCsv';
import { cn } from '@/utils/cn';

import { DrawerEmpty } from './DrawerList';

/** Reference-only rows when no EmployeeBreakLog data exists yet. */
const BREAK_SAMPLE_DATE = '2026-11-09';
const BREAK_SAMPLE_ROWS: BreakMonitorRow[] = [
  {
    summaryId: 'sample-break-1',
    employeeId: 'sample-emp-1',
    employeeCode: 'EMP001',
    employeeName: 'Anita Sharma',
    department: 'Human Resources',
    shiftName: 'General Shift',
    attendanceDate: BREAK_SAMPLE_DATE,
    morningBreak: '15m',
    lunchBreak: '30m',
    eveningBreak: '15m',
    totalAllowedMinutes: 60,
    totalActualMinutes: 60,
    excessMinutes: 0,
    graceMinutes: 5,
    beyondGraceMinutes: 0,
    exceededBreakCount: 0,
    status: 'WithinLimit',
    reviewStatus: 'Open',
  },
  {
    summaryId: 'sample-break-2',
    employeeId: 'sample-emp-2',
    employeeCode: 'EMP014',
    employeeName: 'Rahul Mehta',
    department: 'Engineering',
    shiftName: 'General Shift',
    attendanceDate: BREAK_SAMPLE_DATE,
    morningBreak: '18m (+3)',
    lunchBreak: '35m (+5)',
    eveningBreak: '15m',
    totalAllowedMinutes: 60,
    totalActualMinutes: 68,
    excessMinutes: 8,
    graceMinutes: 5,
    beyondGraceMinutes: 3,
    exceededBreakCount: 2,
    status: 'Exceeded',
    reviewStatus: 'PendingReview',
  },
  {
    summaryId: 'sample-break-3',
    employeeId: 'sample-emp-3',
    employeeCode: 'EMP027',
    employeeName: 'Priya Nair',
    department: 'Finance',
    shiftName: 'General Shift',
    attendanceDate: BREAK_SAMPLE_DATE,
    morningBreak: '15m',
    lunchBreak: 'Incomplete',
    eveningBreak: '—',
    totalAllowedMinutes: 60,
    totalActualMinutes: 15,
    excessMinutes: 0,
    graceMinutes: 5,
    beyondGraceMinutes: 0,
    exceededBreakCount: 0,
    status: 'Incomplete',
    reviewStatus: 'PendingReview',
  },
];

const BREAK_SAMPLE_KPIS: BreakMonitorKpis = {
  employeesTracked: 3,
  withinBreakLimits: 1,
  withinGrace: 0,
  exceededBreakLimits: 1,
  incompleteBreakRecords: 1,
  totalExcessMinutes: 8,
  totalBeyondGraceMinutes: 3,
  employeesRequiringReview: 2,
};

const BREAK_SAMPLE_DETAILS: Record<string, BreakDetail> = {
  'sample-break-1': {
    summaryId: 'sample-break-1',
    employeeId: 'sample-emp-1',
    employeeName: 'Anita Sharma',
    employeeCode: 'EMP001',
    department: 'Human Resources',
    designation: 'HR Executive',
    shiftName: 'General Shift',
    attendanceDate: BREAK_SAMPLE_DATE,
    timeline: [
      {
        breakName: 'Morning Break',
        scheduled: '11:45–12:00',
        actualStart: '11:45',
        actualEnd: '12:00',
        durationMinutes: 15,
        allowedMinutes: 15,
        excessMinutes: 0,
        beyondGraceMinutes: 0,
        status: 'Completed',
        sessionNumber: 1,
      },
      {
        breakName: 'Lunch Break',
        scheduled: '13:30–14:00',
        actualStart: '13:30',
        actualEnd: '14:00',
        durationMinutes: 30,
        allowedMinutes: 30,
        excessMinutes: 0,
        beyondGraceMinutes: 0,
        status: 'Completed',
        sessionNumber: 1,
      },
      {
        breakName: 'Evening Break',
        scheduled: '16:45–17:00',
        actualStart: '16:45',
        actualEnd: '17:00',
        durationMinutes: 15,
        allowedMinutes: 15,
        excessMinutes: 0,
        beyondGraceMinutes: 0,
        status: 'Completed',
        sessionNumber: 1,
      },
    ],
    totalAllowedMinutes: 60,
    totalActualMinutes: 60,
    totalExcessMinutes: 0,
    totalGraceMinutes: 5,
    beyondGraceMinutes: 0,
    employeeExplanation: null,
    hrRemarks: null,
    status: 'WithinLimit',
    reviewStatus: 'Open',
    auditHistory: ['Reference sample — Within Limit day (60m used of 60m allowed).'],
  },
  'sample-break-2': {
    summaryId: 'sample-break-2',
    employeeId: 'sample-emp-2',
    employeeName: 'Rahul Mehta',
    employeeCode: 'EMP014',
    department: 'Engineering',
    designation: 'Software Engineer',
    shiftName: 'General Shift',
    attendanceDate: BREAK_SAMPLE_DATE,
    timeline: [
      {
        breakName: 'Morning Break',
        scheduled: '11:45–12:00',
        actualStart: '11:45',
        actualEnd: '12:03',
        durationMinutes: 18,
        allowedMinutes: 15,
        excessMinutes: 3,
        beyondGraceMinutes: 0,
        status: 'Completed',
        sessionNumber: 1,
      },
      {
        breakName: 'Lunch Break',
        scheduled: '13:30–14:00',
        actualStart: '13:30',
        actualEnd: '14:05',
        durationMinutes: 35,
        allowedMinutes: 30,
        excessMinutes: 5,
        beyondGraceMinutes: 0,
        status: 'Completed',
        sessionNumber: 1,
      },
      {
        breakName: 'Evening Break',
        scheduled: '16:45–17:00',
        actualStart: '16:45',
        actualEnd: '17:00',
        durationMinutes: 15,
        allowedMinutes: 15,
        excessMinutes: 0,
        beyondGraceMinutes: 0,
        status: 'Completed',
        sessionNumber: 1,
      },
    ],
    totalAllowedMinutes: 60,
    totalActualMinutes: 68,
    totalExcessMinutes: 8,
    totalGraceMinutes: 5,
    beyondGraceMinutes: 3,
    employeeExplanation: 'Client call ran long during lunch.',
    hrRemarks: null,
    status: 'Exceeded',
    reviewStatus: 'PendingReview',
    auditHistory: [
      'Reference sample — Excess 8m, daily grace 5m, beyond grace 3m (not double-counted).',
    ],
  },
  'sample-break-3': {
    summaryId: 'sample-break-3',
    employeeId: 'sample-emp-3',
    employeeName: 'Priya Nair',
    employeeCode: 'EMP027',
    department: 'Finance',
    designation: 'Accountant',
    shiftName: 'General Shift',
    attendanceDate: BREAK_SAMPLE_DATE,
    timeline: [
      {
        breakName: 'Morning Break',
        scheduled: '11:45–12:00',
        actualStart: '11:46',
        actualEnd: '12:01',
        durationMinutes: 15,
        allowedMinutes: 15,
        excessMinutes: 0,
        beyondGraceMinutes: 0,
        status: 'Completed',
        sessionNumber: 1,
      },
      {
        breakName: 'Lunch Break',
        scheduled: '13:30–14:00',
        actualStart: '13:35',
        actualEnd: null,
        durationMinutes: 0,
        allowedMinutes: 30,
        excessMinutes: 0,
        beyondGraceMinutes: 0,
        status: 'Incomplete',
        sessionNumber: 1,
      },
      {
        breakName: 'Evening Break',
        scheduled: '16:45–17:00',
        actualStart: null,
        actualEnd: null,
        durationMinutes: 0,
        allowedMinutes: 15,
        excessMinutes: 0,
        beyondGraceMinutes: 0,
        status: 'Not Started',
        sessionNumber: 1,
      },
    ],
    totalAllowedMinutes: 60,
    totalActualMinutes: 15,
    totalExcessMinutes: 0,
    totalGraceMinutes: 5,
    beyondGraceMinutes: 0,
    employeeExplanation: null,
    hrRemarks: null,
    status: 'Incomplete',
    reviewStatus: 'PendingReview',
    auditHistory: ['Reference sample — Lunch left open (Incomplete); evening not started.'],
  },
};

function isBreakSampleId(id: string | null | undefined) {
  return Boolean(id?.startsWith('sample-break-'));
}

export type AttendanceSubTab =
  'leave' | 'wfh' | 'leave-wfh' | 'permissions' | 'checkins' | 'breaks' | 'employee';

const SUB_TABS: { id: AttendanceSubTab; label: string }[] = [
  { id: 'leave', label: 'Leave' },
  { id: 'wfh', label: 'WFH' },
  { id: 'permissions', label: 'Permission & Exceptions' },
  { id: 'checkins', label: 'Check-in / Check-out' },
  { id: 'breaks', label: 'Break Analysis' },
  { id: 'employee', label: 'Employee Attendance Details' },
];

const DONUT_COLORS = ['#7c3aed', '#059669', '#0ea5e9', '#f59e0b'];

type PermissionExceptionRecordType = 'permission' | 'exception';

/** Approval / exception buckets shown as group chips on Permission & Exceptions. */
export type PermissionStatusGroup =
  | 'all'
  | 'not-punched-no-leave-wfh'
  | 'waiting-approval'
  | 'not-approved'
  | 'without-permission'
  | 'approved'
  | 'covered';

type PermissionExceptionRow = {
  id: string;
  recordType: PermissionExceptionRecordType;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  category: string;
  date: string;
  durationMinutes: number | null;
  checkIn?: string | null;
  checkOut?: string | null;
  status: string;
  classification?: string | null;
  relatedRequest?: string | null;
  canMarkReviewed: boolean;
  isNotPunched: boolean;
  statusGroup: Exclude<PermissionStatusGroup, 'all' | 'not-punched-no-leave-wfh'>;
};

function normalizeApprovalToken(value?: string | null) {
  return (value ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ');
}

function isNotPunchedRow(row: {
  category: string;
  checkIn?: string | null;
  checkOut?: string | null;
}) {
  const category = normalizeApprovalToken(row.category);
  if (category.startsWith('not punched') || category === 'absence') return true;
  const noIn = !row.checkIn || row.checkIn === '—';
  const noOut = !row.checkOut || row.checkOut === '—' || row.checkOut === 'Not Recorded';
  return noIn && noOut && !category.includes('missing check');
}

function resolvePermissionStatusGroup(row: {
  recordType: PermissionExceptionRecordType;
  status: string;
  classification?: string | null;
}): Exclude<PermissionStatusGroup, 'all' | 'not-punched-no-leave-wfh'> {
  const classification = normalizeApprovalToken(row.classification);
  const status = normalizeApprovalToken(row.status);

  if (row.recordType === 'permission') {
    if (status === 'approved' || status === 'verified') return 'approved';
    if (status === 'pending' || status === 'waiting approval' || status === 'submitted') {
      return 'waiting-approval';
    }
    if (status === 'rejected' || status === 'not approved' || status === 'denied') {
      return 'not-approved';
    }
    return 'waiting-approval';
  }

  if (classification === 'covered' || status.includes('covered')) return 'covered';
  if (
    classification === 'waiting approval' ||
    status === 'waiting approval' ||
    status === 'pending'
  ) {
    return 'waiting-approval';
  }
  if (classification === 'not approved' || status === 'not approved' || status === 'rejected') {
    return 'not-approved';
  }
  if (
    classification === 'without permission' ||
    classification === 'confirmed without permission' ||
    classification === 'pending attendance review' ||
    classification.includes('no approved leave')
  ) {
    return 'without-permission';
  }
  return 'without-permission';
}

function matchesPermissionStatusGroup(row: PermissionExceptionRow, group: PermissionStatusGroup) {
  if (group === 'all') return true;
  // Combination: not punched AND Leave/WFH is not approved (pending, rejected, or none).
  if (group === 'not-punched-no-leave-wfh') {
    return (
      row.isNotPunched &&
      (row.statusGroup === 'without-permission' ||
        row.statusGroup === 'waiting-approval' ||
        row.statusGroup === 'not-approved')
    );
  }
  return row.statusGroup === group;
}

const PERMISSION_STATUS_GROUPS: {
  id: PermissionStatusGroup;
  label: string;
  tone: string;
}[] = [
  { id: 'all', label: 'All', tone: 'bg-slate-500/15 text-slate-700 dark:text-slate-300' },
  {
    id: 'not-punched-no-leave-wfh',
    label: 'Not Punched · No Approved Leave/WFH',
    tone: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  },
  {
    id: 'waiting-approval',
    label: 'Waiting Approval',
    tone: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  {
    id: 'not-approved',
    label: 'Not Approved',
    tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  },
  {
    id: 'without-permission',
    label: 'No Leave/WFH Request',
    tone: 'bg-red-500/15 text-red-700 dark:text-red-300',
  },
  {
    id: 'approved',
    label: 'Approved Permission',
    tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'covered',
    label: 'Covered by Approved Leave/WFH',
    tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
];

const leaveColumn = createColumnHelper<LeaveWfhInsightRow>();
const permissionExceptionColumn = createColumnHelper<PermissionExceptionRow>();
const checkInColumn = createColumnHelper<CheckInInsightRow>();
const breakColumn = createColumnHelper<BreakMonitorRow>();
const dayColumn = createColumnHelper<{
  date: string;
  day: string;
  firstCheckIn?: string | null;
  lastCheckOut?: string | null;
  breakDurationMinutes: number;
  allowedBreakMinutes: number;
  excessMinutes: number;
  workDuration: string;
  attendanceType: string;
  remarks?: string | null;
}>();

function formatMinutes(total: number) {
  const hours = Math.floor(Math.max(0, total) / 60);
  const mins = Math.max(0, total) % 60;
  return `${hours}h ${mins}m`;
}

function formatDateLabel(iso?: string | null) {
  if (!iso) return '—';
  const date = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function InsightKpi({
  label,
  value,
  footnote,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  footnote?: string;
  icon: typeof Users;
  tone: 'violet' | 'green' | 'blue' | 'red' | 'amber' | 'slate';
}) {
  const tones = {
    violet: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
    green: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    blue: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
    red: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
    slate: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  };
  return (
    <div className="h-full rounded-xl border bg-card/80 p-3 shadow-sm transition-colors hover:border-primary/40 hover:bg-muted/30">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs leading-snug font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums">{value}</p>
          {footnote ? (
            <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{footnote}</p>
          ) : null}
        </div>
        <span className={cn('shrink-0 rounded-lg p-2', tones[tone])}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
    </div>
  );
}

function StatusFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex min-w-[10rem] flex-col gap-1">
      <Label className="text-xs">Status</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__all__">All statuses</SelectItem>
          <SelectItem value="Approved">Approved</SelectItem>
          <SelectItem value="Pending">Pending</SelectItem>
          <SelectItem value="Rejected">Rejected</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function RecordTypeFilter({
  value,
  onChange,
}: {
  value: 'all' | PermissionExceptionRecordType;
  onChange: (value: 'all' | PermissionExceptionRecordType) => void;
}) {
  return (
    <div className="flex min-w-[10rem] flex-col gap-1">
      <Label className="text-xs">Record type</Label>
      <Select
        value={value}
        onValueChange={(next) => onChange(next as 'all' | PermissionExceptionRecordType)}
      >
        <SelectTrigger className="h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All records</SelectItem>
          <SelectItem value="permission">Permissions only</SelectItem>
          <SelectItem value="exception">Exceptions only</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

function PermissionStatusGroupChips({
  value,
  counts,
  onChange,
}: {
  value: PermissionStatusGroup;
  counts: Record<PermissionStatusGroup, number>;
  onChange: (value: PermissionStatusGroup) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {PERMISSION_STATUS_GROUPS.map((group) => {
        const selected = value === group.id;
        return (
          <button
            key={group.id}
            type="button"
            onClick={() => onChange(group.id)}
            className={cn(
              'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
              selected
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : cn('border-transparent', group.tone, 'hover:opacity-90'),
            )}
          >
            <span>{group.label}</span>
            <span
              className={cn('tabular-nums', selected ? 'text-primary-foreground/90' : 'opacity-80')}
            >
              {counts[group.id]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function AttendanceInsightsPanel({
  organizationId,
  departmentId,
  locationId,
  attendanceStart,
  attendanceEnd,
  initialSubTab,
  initialRecordType,
  initialStatusGroup,
}: {
  organizationId?: string;
  departmentId?: string;
  locationId?: string;
  attendanceStart: string;
  attendanceEnd: string;
  initialSubTab?: AttendanceSubTab;
  /** Seed Permission & Exceptions filter (e.g. exceptions-only from dashboard KPI). */
  initialRecordType?: 'all' | PermissionExceptionRecordType;
  /** Seed approval/exception group chip (e.g. without-permission from dashboard KPI). */
  initialStatusGroup?: PermissionStatusGroup;
}) {
  const queryClient = useQueryClient();
  const resolvedInitialSubTab =
    initialSubTab === 'leave-wfh' ? 'leave' : (initialSubTab ?? 'leave');
  const [subTab, setSubTab] = useState<AttendanceSubTab>(resolvedInitialSubTab);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('__all__');
  const [recordType, setRecordType] = useState<'all' | PermissionExceptionRecordType>(
    initialRecordType ?? 'all',
  );
  const [statusGroup, setStatusGroup] = useState<PermissionStatusGroup>(
    initialStatusGroup ?? 'all',
  );
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [selectedBreakSummaryId, setSelectedBreakSummaryId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab === 'leave-wfh' ? 'leave' : initialSubTab);
    }
  }, [initialSubTab]);

  useEffect(() => {
    if (initialRecordType) setRecordType(initialRecordType);
  }, [initialRecordType]);

  useEffect(() => {
    if (initialStatusGroup) setStatusGroup(initialStatusGroup);
  }, [initialStatusGroup]);

  // Permission groups are filtered client-side; keep API status open so Pending / Rejected rows load.
  const apiStatus = subTab === 'permissions' || status === '__all__' ? undefined : status;

  const filters: AttendanceInsightsQuery = useMemo(
    () => ({
      organizationId,
      departmentId,
      locationId,
      startDate: attendanceStart,
      endDate: attendanceEnd,
      search: search.trim() || undefined,
      status: apiStatus,
      page: 1,
      pageSize: 200,
    }),
    [organizationId, departmentId, locationId, attendanceStart, attendanceEnd, search, apiStatus],
  );

  const insightsQuery = useQuery({
    queryKey: dashboardKeys.attendanceInsights(filters),
    queryFn: () => dashboardApi.attendanceInsights(filters),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
    enabled: Boolean(attendanceStart && attendanceEnd && attendanceStart <= attendanceEnd),
  });

  const historyQuery = useQuery({
    queryKey: dashboardKeys.attendanceInsightEmployee(selectedEmployeeId ?? '', filters),
    queryFn: () => dashboardApi.attendanceInsightEmployee(selectedEmployeeId!, filters),
    enabled: Boolean(selectedEmployeeId) && subTab === 'employee',
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const breakMonitorFilters = useMemo(
    () => ({
      startDate: attendanceStart,
      endDate: attendanceEnd,
      departmentId,
      locationId,
      search: search.trim() || undefined,
      status: status === '__all__' ? undefined : status,
      page: 1,
      pageSize: 200,
    }),
    [attendanceStart, attendanceEnd, departmentId, locationId, search, status],
  );

  const breakMonitorQuery = useQuery({
    queryKey: breakKeys.monitor(breakMonitorFilters),
    queryFn: () => breakManagementApi.monitor(breakMonitorFilters),
    enabled: subTab === 'breaks' && Boolean(attendanceStart && attendanceEnd),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
  });

  const breakDetailQuery = useQuery({
    queryKey: breakKeys.detail(selectedBreakSummaryId ?? ''),
    queryFn: () => breakManagementApi.detail(selectedBreakSummaryId!),
    enabled:
      Boolean(selectedBreakSummaryId) &&
      subTab === 'breaks' &&
      !isBreakSampleId(selectedBreakSummaryId),
  });

  const reviewMutation = useMutation({
    mutationFn: dashboardApi.attendanceInsightReview,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: dashboardKeys.attendanceInsights(filters) });
    },
  });

  const breakReviewMutation = useMutation({
    mutationFn: (summaryId: string) =>
      breakManagementApi.review(summaryId, {
        hrRemarks: 'Marked reviewed from Attendance Insights Break Analysis',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: breakKeys.monitor(breakMonitorFilters) });
      if (selectedBreakSummaryId) {
        await queryClient.invalidateQueries({ queryKey: breakKeys.detail(selectedBreakSummaryId) });
      }
    },
  });

  const data = insightsQuery.data;
  const summary = data?.summary;
  const needle = search.trim().toLowerCase();

  const leaveWfhSourceRows = useMemo(() => {
    const rows = data?.leaveWfh.items ?? [];
    if (!needle) return rows;
    return rows.filter((row) =>
      `${row.employeeName} ${row.employeeCode} ${row.department}`.toLowerCase().includes(needle),
    );
  }, [data?.leaveWfh.items, needle]);

  const leaveRows = useMemo(
    () => leaveWfhSourceRows.filter((row) => Number(row.leaveDays) > 0),
    [leaveWfhSourceRows],
  );

  const wfhRows = useMemo(
    () => leaveWfhSourceRows.filter((row) => Number(row.wfhDays) > 0),
    [leaveWfhSourceRows],
  );

  const permissionExceptionSourceRows = useMemo(() => {
    const permissions: PermissionExceptionRow[] = (data?.permissions.items ?? []).map((row) => {
      const mapped = {
        id: `permission-${row.id}`,
        recordType: 'permission' as const,
        employeeId: row.employeeId,
        employeeName: row.employeeName,
        employeeCode: row.employeeCode,
        department: row.department,
        category: row.permissionType,
        date: row.date,
        durationMinutes: row.durationMinutes,
        checkIn: null as string | null,
        checkOut: null as string | null,
        status: row.approvalStatus,
        classification: null as string | null,
        relatedRequest: null as string | null,
        canMarkReviewed: false,
      };
      return {
        ...mapped,
        isNotPunched: false,
        statusGroup: resolvePermissionStatusGroup(mapped),
      };
    });
    const exceptions: PermissionExceptionRow[] = (data?.exceptions.items ?? []).map((row) => {
      const mapped = {
        id: `exception-${row.employeeId}-${row.date}-${row.exceptionType}`,
        recordType: 'exception' as const,
        employeeId: row.employeeId,
        employeeName: row.employeeName,
        employeeCode: row.employeeCode,
        department: row.department,
        category: row.exceptionType,
        date: row.date,
        durationMinutes: null as number | null,
        checkIn: row.checkIn,
        checkOut: row.checkOut,
        status: row.status,
        classification: row.classification,
        relatedRequest: row.relatedRequest,
        canMarkReviewed: true,
      };
      return {
        ...mapped,
        isNotPunched: isNotPunchedRow(mapped),
        statusGroup: resolvePermissionStatusGroup(mapped),
      };
    });
    return [...permissions, ...exceptions].sort(
      (a, b) => b.date.localeCompare(a.date) || a.employeeName.localeCompare(b.employeeName),
    );
  }, [data?.permissions.items, data?.exceptions.items]);

  const permissionStatusCounts = useMemo(() => {
    const base = permissionExceptionSourceRows.filter((row) =>
      recordType === 'all' ? true : row.recordType === recordType,
    );
    const counts: Record<PermissionStatusGroup, number> = {
      all: base.length,
      'not-punched-no-leave-wfh': 0,
      approved: 0,
      'waiting-approval': 0,
      'not-approved': 0,
      'without-permission': 0,
      covered: 0,
    };
    for (const row of base) {
      counts[row.statusGroup] += 1;
      if (matchesPermissionStatusGroup(row, 'not-punched-no-leave-wfh')) {
        counts['not-punched-no-leave-wfh'] += 1;
      }
    }
    return counts;
  }, [permissionExceptionSourceRows, recordType]);

  const permissionExceptionRows = useMemo(() => {
    return permissionExceptionSourceRows
      .filter((row) => (recordType === 'all' ? true : row.recordType === recordType))
      .filter((row) => matchesPermissionStatusGroup(row, statusGroup))
      .filter((row) =>
        !needle
          ? true
          : `${row.employeeName} ${row.employeeCode} ${row.department} ${row.category} ${row.status} ${row.classification ?? ''} ${row.relatedRequest ?? ''}`
              .toLowerCase()
              .includes(needle),
      );
  }, [permissionExceptionSourceRows, needle, recordType, statusGroup]);

  const checkInRows = useMemo(() => {
    const rows = data?.checkIns.items ?? [];
    if (!needle) return rows;
    return rows.filter((row) =>
      `${row.employeeName} ${row.employeeCode} ${row.department}`.toLowerCase().includes(needle),
    );
  }, [data?.checkIns.items, needle]);

  const usingBreakSampleData =
    !breakMonitorQuery.isLoading &&
    !breakMonitorQuery.isError &&
    (breakMonitorQuery.data?.items.length ?? 0) === 0;
  const breakRows = usingBreakSampleData
    ? BREAK_SAMPLE_ROWS
    : (breakMonitorQuery.data?.items ?? []);
  const breakKpis = usingBreakSampleData ? BREAK_SAMPLE_KPIS : breakMonitorQuery.data?.kpis;
  const selectedBreakDetail = isBreakSampleId(selectedBreakSummaryId)
    ? BREAK_SAMPLE_DETAILS[selectedBreakSummaryId!]
    : breakDetailQuery.data;

  const openEmployee = (employeeId: string) => {
    setSelectedEmployeeId(employeeId);
    setSubTab('employee');
  };

  const markReviewed = (employeeId: string, date: string | null | undefined, category: string) => {
    if (!date) return;
    void reviewMutation.mutateAsync({
      employeeId,
      date: date.slice(0, 10),
      category,
      action: 'MarkReviewed',
      remarks: 'Marked reviewed from Workforce Trend Attendance Insights',
    });
  };

  const leaveColumns = useMemo(
    () => [
      leaveColumn.accessor('employeeName', {
        header: 'Employee',
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      }),
      leaveColumn.accessor('employeeCode', { header: 'Emp Code' }),
      leaveColumn.accessor('department', { header: 'Department' }),
      leaveColumn.accessor('location', { header: 'Location' }),
      leaveColumn.accessor('leaveDays', {
        header: 'Leave Days',
        cell: (info) => <span className="tabular-nums">{info.getValue()}</span>,
      }),
      leaveColumn.accessor('lastLeaveOrWfhDate', {
        header: 'Last Leave',
        cell: (info) => formatDateLabel(info.getValue()),
      }),
      leaveColumn.accessor('leaveType', {
        header: 'Leave Type',
        cell: (info) => info.getValue() || '—',
      }),
      leaveColumn.accessor('approvalStatus', { header: 'Status' }),
    ],
    [],
  );

  const wfhColumns = useMemo(
    () => [
      leaveColumn.accessor('employeeName', {
        header: 'Employee',
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      }),
      leaveColumn.accessor('employeeCode', { header: 'Emp Code' }),
      leaveColumn.accessor('department', { header: 'Department' }),
      leaveColumn.accessor('location', { header: 'Location' }),
      leaveColumn.accessor('wfhDays', {
        header: 'WFH Days',
        cell: (info) => <span className="tabular-nums">{info.getValue()}</span>,
      }),
      leaveColumn.accessor('lastLeaveOrWfhDate', {
        header: 'Last WFH',
        cell: (info) => formatDateLabel(info.getValue()),
      }),
      leaveColumn.accessor('approvalStatus', { header: 'Status' }),
    ],
    [],
  );

  const permissionExceptionColumns = useMemo(
    () => [
      permissionExceptionColumn.accessor('employeeName', {
        header: 'Employee',
        cell: (info) => (
          <div>
            <div className="font-medium">{info.getValue()}</div>
            <div className="text-xs text-muted-foreground">{info.row.original.employeeCode}</div>
          </div>
        ),
      }),
      permissionExceptionColumn.accessor('department', { header: 'Department' }),
      permissionExceptionColumn.accessor('recordType', {
        header: 'Record Type',
        cell: (info) => (
          <span
            className={cn(
              'rounded-md px-2 py-0.5 text-xs font-medium',
              info.getValue() === 'permission'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
            )}
          >
            {info.getValue() === 'permission' ? 'Permission' : 'Exception'}
          </span>
        ),
      }),
      permissionExceptionColumn.accessor('category', { header: 'Category' }),
      permissionExceptionColumn.accessor('date', {
        header: 'Date',
        cell: (info) => formatDateLabel(info.getValue()),
      }),
      permissionExceptionColumn.accessor('durationMinutes', {
        header: 'Duration',
        cell: (info) => (info.getValue() == null ? '—' : formatMinutes(info.getValue() as number)),
      }),
      permissionExceptionColumn.accessor('checkIn', {
        header: 'Check-in',
        cell: (info) => info.getValue() || '—',
      }),
      permissionExceptionColumn.accessor('checkOut', {
        header: 'Check-out',
        cell: (info) => info.getValue() || '—',
      }),
      permissionExceptionColumn.accessor('statusGroup', {
        header: 'Approval Group',
        cell: (info) => {
          const row = info.row.original;
          const groupId =
            row.isNotPunched && row.statusGroup !== 'covered'
              ? 'not-punched-no-leave-wfh'
              : info.getValue();
          const group = PERMISSION_STATUS_GROUPS.find((item) => item.id === groupId);
          return (
            <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium', group?.tone)}>
              {group?.label ?? info.getValue()}
            </span>
          );
        },
      }),
      permissionExceptionColumn.accessor('relatedRequest', {
        header: 'Leave / WFH',
        cell: (info) => info.getValue() || '—',
      }),
      permissionExceptionColumn.accessor('status', { header: 'Status' }),
      permissionExceptionColumn.accessor('classification', {
        header: 'Classification',
        cell: (info) =>
          info.getValue() ? (
            <span className="text-amber-700 dark:text-amber-300">{info.getValue()}</span>
          ) : (
            '—'
          ),
      }),
      permissionExceptionColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) =>
          row.original.canMarkReviewed ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={reviewMutation.isPending}
              onClick={(event) => {
                event.stopPropagation();
                markReviewed(row.original.employeeId, row.original.date, 'Exception');
              }}
            >
              Mark Reviewed
            </Button>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      }),
    ],
    [reviewMutation.isPending],
  );

  const checkInColumns = useMemo(
    () => [
      checkInColumn.accessor('employeeName', {
        header: 'Employee',
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      }),
      checkInColumn.accessor('employeeCode', { header: 'Emp Code' }),
      checkInColumn.accessor('department', { header: 'Department' }),
      checkInColumn.accessor('lastAttendanceDate', {
        header: 'Last Attendance',
        cell: (info) => formatDateLabel(info.getValue()),
      }),
      checkInColumn.accessor('firstCheckIn', {
        header: 'Check-in',
        cell: (info) => <span className="tabular-nums">{info.getValue() || '—'}</span>,
      }),
      checkInColumn.accessor('lastCheckOut', {
        header: 'Check-out',
        cell: (info) => <span className="tabular-nums">{info.getValue() || '—'}</span>,
      }),
      checkInColumn.accessor('workDuration', { header: 'Work Duration' }),
      checkInColumn.accessor('attendanceStatus', { header: 'Status' }),
    ],
    [],
  );

  const breakColumns = useMemo(
    () => [
      breakColumn.accessor('employeeCode', { header: 'Emp Code' }),
      breakColumn.accessor('employeeName', {
        header: 'Employee',
        cell: (info) => <span className="font-medium">{info.getValue()}</span>,
      }),
      breakColumn.accessor('department', { header: 'Department' }),
      breakColumn.accessor('shiftName', {
        header: 'Shift',
        cell: (info) => info.getValue() ?? '—',
      }),
      breakColumn.accessor('attendanceDate', {
        header: 'Date',
        cell: (info) => formatDateLabel(info.getValue()),
      }),
      breakColumn.accessor('morningBreak', { header: 'Morning' }),
      breakColumn.accessor('lunchBreak', { header: 'Lunch' }),
      breakColumn.accessor('eveningBreak', { header: 'Evening' }),
      breakColumn.accessor('totalAllowedMinutes', {
        header: 'Allowed',
        cell: (info) => `${info.getValue()}m`,
      }),
      breakColumn.accessor('totalActualMinutes', {
        header: 'Actual',
        cell: (info) => `${info.getValue()}m`,
      }),
      breakColumn.accessor('excessMinutes', {
        header: 'Excess',
        cell: (info) => (
          <span className="font-medium text-rose-600 dark:text-rose-400">{info.getValue()}m</span>
        ),
      }),
      breakColumn.accessor('graceMinutes', {
        header: 'Grace',
        cell: (info) => `${info.getValue()}m`,
      }),
      breakColumn.accessor('beyondGraceMinutes', {
        header: 'Beyond Grace',
        cell: (info) => `${info.getValue()}m`,
      }),
      breakColumn.accessor('status', {
        header: 'Status',
        cell: (info) => {
          const value = info.getValue();
          const tone =
            value === 'Exceeded'
              ? 'danger'
              : value === 'WithinGrace'
                ? 'warning'
                : value === 'WithinLimit'
                  ? 'success'
                  : 'neutral';
          return (
            <StatusBadge label={value === 'WithinGrace' ? 'Within Grace' : value} tone={tone} />
          );
        },
      }),
      breakColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: ({ row }) => (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={
              isBreakSampleId(row.original.summaryId) ||
              breakReviewMutation.isPending ||
              row.original.reviewStatus === 'Reviewed'
            }
            onClick={(event) => {
              event.stopPropagation();
              breakReviewMutation.mutate(row.original.summaryId);
            }}
          >
            Review
          </Button>
        ),
      }),
    ],
    [breakReviewMutation],
  );

  const dayColumns = useMemo(
    () => [
      dayColumn.accessor('date', {
        header: 'Date',
        cell: (info) => (
          <div>
            {formatDateLabel(info.getValue())}
            <div className="text-xs text-muted-foreground">{info.row.original.day}</div>
          </div>
        ),
      }),
      dayColumn.accessor('firstCheckIn', {
        header: 'Check-in',
        cell: (info) => <span className="tabular-nums">{info.getValue() || '—'}</span>,
      }),
      dayColumn.accessor('lastCheckOut', {
        header: 'Check-out',
        cell: (info) => <span className="tabular-nums">{info.getValue() || '—'}</span>,
      }),
      dayColumn.accessor('breakDurationMinutes', {
        header: 'Break',
        cell: (info) => formatMinutes(info.getValue()),
      }),
      dayColumn.accessor('allowedBreakMinutes', {
        header: 'Allowed',
        cell: (info) => formatMinutes(info.getValue()),
      }),
      dayColumn.accessor('excessMinutes', {
        header: 'Excess',
        cell: (info) => formatMinutes(info.getValue()),
      }),
      dayColumn.accessor('workDuration', { header: 'Work' }),
      dayColumn.accessor('attendanceType', { header: 'Type' }),
      dayColumn.accessor('remarks', {
        header: 'Remarks',
        cell: (info) => info.getValue() || '—',
      }),
    ],
    [],
  );

  const toolbarSearch = (
    <SearchInput
      key={subTab}
      defaultValue={search}
      onSearch={setSearch}
      placeholder="Search name or code"
    />
  );

  if (insightsQuery.isLoading) {
    return (
      <div className="space-y-4" aria-busy>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-[84px] rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (insightsQuery.isError) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        <p>{getErrorMessage(insightsQuery.error)}</p>
        <Button
          type="button"
          size="sm"
          className="mt-2"
          onClick={() => void insightsQuery.refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!data) {
    return (
      <DrawerEmpty
        title="No attendance insights"
        hint="No records for the selected attendance period."
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <button
          type="button"
          className="cursor-pointer text-left"
          onClick={() => setSubTab('leave')}
        >
          <InsightKpi
            label="On Leave"
            value={String(summary?.onLeaveEmployees ?? 0)}
            footnote={`${summary?.onLeaveDays ?? 0} days · unique employees`}
            icon={Briefcase}
            tone="violet"
          />
        </button>
        <button type="button" className="cursor-pointer text-left" onClick={() => setSubTab('wfh')}>
          <InsightKpi
            label="Work From Home"
            value={String(summary?.workFromHomeEmployees ?? 0)}
            footnote={`${summary?.workFromHomeDays ?? 0} days · unique employees`}
            icon={Home}
            tone="green"
          />
        </button>
        <button
          type="button"
          className="cursor-pointer text-left"
          onClick={() => {
            setSubTab('permissions');
            setRecordType('permission');
            setStatusGroup('approved');
          }}
        >
          <InsightKpi
            label="Permission Taken"
            value={String(summary?.permissionTakenEmployees ?? 0)}
            footnote="Approved hourly permissions"
            icon={Clock3}
            tone="blue"
          />
        </button>
        <button
          type="button"
          className="cursor-pointer text-left"
          onClick={() => {
            setSubTab('permissions');
            setRecordType('exception');
            setStatusGroup('not-punched-no-leave-wfh');
          }}
        >
          <InsightKpi
            label="Without Permission"
            value={String(summary?.withoutPermissionEmployees ?? 0)}
            footnote="Not punched · no approved Leave/WFH"
            icon={AlertTriangle}
            tone="red"
          />
        </button>
        <button
          type="button"
          className="cursor-pointer text-left"
          onClick={() => setSubTab('breaks')}
        >
          <InsightKpi
            label="Break Exceeded"
            value={String(summary?.breakExceededEmployees ?? 0)}
            footnote={`${formatMinutes(summary?.breakExcessMinutes ?? 0)} excess`}
            icon={Coffee}
            tone="amber"
          />
        </button>
        <button
          type="button"
          className="cursor-pointer text-left"
          onClick={() => setSubTab('employee')}
        >
          <InsightKpi
            label="Employees Tracked"
            value={String(summary?.employeesTracked ?? 0)}
            footnote="In selected org scope"
            icon={Users}
            tone="slate"
          />
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b pb-2">
        {SUB_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={cn(
              'cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              subTab === tab.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted/60 text-muted-foreground hover:bg-muted',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {subTab === 'leave' || subTab === 'leave-wfh' ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Leave – Employee Details</h3>
          <DataTable
            columns={leaveColumns}
            data={leaveRows}
            getRowId={(row) => row.employeeId}
            onRowClick={(row) => openEmployee(row.employeeId)}
            empty={
              <EmptyState
                title="No leave records"
                description="Nothing matched this period and filters."
              />
            }
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={toolbarSearch}
                filters={<StatusFilter value={status} onChange={setStatus} />}
                actions={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      exportCsv(`leave-${attendanceStart}-${attendanceEnd}.csv`, leaveRows, [
                        { header: 'Employee', value: (row) => row.employeeName },
                        { header: 'Emp Code', value: (row) => row.employeeCode },
                        { header: 'Department', value: (row) => row.department },
                        { header: 'Location', value: (row) => row.location },
                        { header: 'Leave Days', value: (row) => row.leaveDays },
                        { header: 'Last Leave', value: (row) => row.lastLeaveOrWfhDate ?? '' },
                        { header: 'Leave Type', value: (row) => row.leaveType ?? '' },
                        { header: 'Status', value: (row) => row.approvalStatus },
                      ])
                    }
                  >
                    <Download aria-hidden />
                    Export
                  </Button>
                }
              />
            )}
          />
        </div>
      ) : null}

      {subTab === 'wfh' ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Work From Home – Employee Details</h3>
          <DataTable
            columns={wfhColumns}
            data={wfhRows}
            getRowId={(row) => row.employeeId}
            onRowClick={(row) => openEmployee(row.employeeId)}
            empty={
              <EmptyState
                title="No WFH records"
                description="Nothing matched this period and filters."
              />
            }
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={toolbarSearch}
                filters={<StatusFilter value={status} onChange={setStatus} />}
                actions={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      exportCsv(`wfh-${attendanceStart}-${attendanceEnd}.csv`, wfhRows, [
                        { header: 'Employee', value: (row) => row.employeeName },
                        { header: 'Emp Code', value: (row) => row.employeeCode },
                        { header: 'Department', value: (row) => row.department },
                        { header: 'Location', value: (row) => row.location },
                        { header: 'WFH Days', value: (row) => row.wfhDays },
                        { header: 'Last WFH', value: (row) => row.lastLeaveOrWfhDate ?? '' },
                        { header: 'Status', value: (row) => row.approvalStatus },
                      ])
                    }
                  >
                    <Download aria-hidden />
                    Export
                  </Button>
                }
              />
            )}
          />
        </div>
      ) : null}

      {subTab === 'permissions' ? (
        <div className="space-y-3">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Permission & Exceptions</h3>
            <p className="text-xs text-muted-foreground">
              Use <span className="font-medium">Not Punched · No Approved Leave/WFH</span> for
              employees with no punch and no approved Leave or WFH.
            </p>
            <PermissionStatusGroupChips
              value={statusGroup}
              counts={permissionStatusCounts}
              onChange={setStatusGroup}
            />
          </div>
          <DataTable
            columns={permissionExceptionColumns}
            data={permissionExceptionRows}
            getRowId={(row) => row.id}
            onRowClick={(row) => openEmployee(row.employeeId)}
            empty={
              <EmptyState
                title="No permission or exception records"
                description="Nothing matched this period and filters."
              />
            }
            toolbar={(table) => (
              <DataTableToolbar
                table={table}
                search={toolbarSearch}
                filters={<RecordTypeFilter value={recordType} onChange={setRecordType} />}
                actions={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      exportCsv(
                        `permission-exceptions-${attendanceStart}-${attendanceEnd}.csv`,
                        permissionExceptionRows,
                        [
                          { header: 'Employee', value: (row) => row.employeeName },
                          { header: 'Emp Code', value: (row) => row.employeeCode },
                          { header: 'Department', value: (row) => row.department },
                          {
                            header: 'Record Type',
                            value: (row) =>
                              row.recordType === 'permission' ? 'Permission' : 'Exception',
                          },
                          { header: 'Category', value: (row) => row.category },
                          { header: 'Date', value: (row) => row.date },
                          {
                            header: 'Duration',
                            value: (row) =>
                              row.durationMinutes == null ? '' : formatMinutes(row.durationMinutes),
                          },
                          { header: 'Check-in', value: (row) => row.checkIn ?? '' },
                          { header: 'Check-out', value: (row) => row.checkOut ?? '' },
                          {
                            header: 'Approval Group',
                            value: (row) =>
                              PERMISSION_STATUS_GROUPS.find((group) =>
                                row.isNotPunched && row.statusGroup !== 'covered'
                                  ? group.id === 'not-punched-no-leave-wfh'
                                  : group.id === row.statusGroup,
                              )?.label ?? row.statusGroup,
                          },
                          { header: 'Leave / WFH', value: (row) => row.relatedRequest ?? '' },
                          { header: 'Status', value: (row) => row.status },
                          { header: 'Classification', value: (row) => row.classification ?? '' },
                        ],
                      )
                    }
                  >
                    <Download aria-hidden />
                    Export
                  </Button>
                }
              />
            )}
          />
        </div>
      ) : null}

      {subTab === 'checkins' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <InsightKpi
              label="With both punches"
              value={String(data.checkInSummary.withBothPunches)}
              icon={Users}
              tone="green"
            />
            <InsightKpi
              label="Missing Checkout"
              value={String(data.checkInSummary.missingCheckOut)}
              icon={AlertTriangle}
              tone="amber"
            />
            <InsightKpi
              label="Missing Check-in"
              value={String(data.checkInSummary.missingCheckIn)}
              icon={AlertTriangle}
              tone="red"
            />
            <InsightKpi
              label="Average Work Duration"
              value={data.checkInSummary.averageWorkDuration}
              icon={Clock3}
              tone="blue"
            />
            <InsightKpi
              label="Latest Attendance Date"
              value={formatDateLabel(data.checkInSummary.latestAttendanceDate)}
              icon={Briefcase}
              tone="violet"
            />
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Employee Check-in / Check-out</h3>
            <DataTable
              columns={checkInColumns}
              data={checkInRows}
              getRowId={(row) => row.employeeId}
              onRowClick={(row) => openEmployee(row.employeeId)}
              empty={<EmptyState title="No check-in records" />}
              toolbar={(table) => (
                <DataTableToolbar
                  table={table}
                  search={toolbarSearch}
                  filters={<StatusFilter value={status} onChange={setStatus} />}
                  actions={
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        exportCsv(`checkins-${attendanceStart}-${attendanceEnd}.csv`, checkInRows, [
                          { header: 'Employee', value: (row) => row.employeeName },
                          { header: 'Emp Code', value: (row) => row.employeeCode },
                          { header: 'Department', value: (row) => row.department },
                          { header: 'Last Attendance', value: (row) => row.lastAttendanceDate },
                          { header: 'Check-in', value: (row) => row.firstCheckIn ?? '' },
                          { header: 'Check-out', value: (row) => row.lastCheckOut ?? '' },
                          { header: 'Work Duration', value: (row) => row.workDuration },
                          { header: 'Status', value: (row) => row.attendanceStatus },
                        ])
                      }
                    >
                      <Download aria-hidden />
                      Export
                    </Button>
                  }
                />
              )}
            />
          </div>
        </div>
      ) : null}

      {subTab === 'breaks' ? (
        <div className="space-y-4">
          {breakMonitorQuery.isLoading ? <Skeleton className="h-40 rounded-xl" /> : null}
          {breakMonitorQuery.isError ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
              {getErrorMessage(breakMonitorQuery.error)}
            </div>
          ) : null}
          {usingBreakSampleData ? (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
              No live break start/end records yet. Showing reference sample data (Morning 15 / Lunch
              30 / Evening 15). Real rows replace this automatically once employees use Start/End
              Break.
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <InsightKpi
              label="Total Employees"
              value={String(breakKpis?.employeesTracked ?? 0)}
              icon={Users}
              tone="blue"
            />
            <InsightKpi
              label="Within Limit"
              value={String(breakKpis?.withinBreakLimits ?? 0)}
              icon={Coffee}
              tone="green"
            />
            <InsightKpi
              label="Within Grace"
              value={String(breakKpis?.withinGrace ?? 0)}
              icon={Clock3}
              tone="amber"
            />
            <InsightKpi
              label="Exceeded"
              value={String(breakKpis?.exceededBreakLimits ?? 0)}
              icon={AlertTriangle}
              tone="red"
            />
            <InsightKpi
              label="Incomplete"
              value={String(breakKpis?.incompleteBreakRecords ?? 0)}
              icon={AlertTriangle}
              tone="blue"
            />
          </div>
          {/* The details column only exists while a row is selected; otherwise the table uses the full width. */}
          <div
            className={cn(
              'grid items-start gap-4',
              selectedBreakSummaryId && 'xl:grid-cols-[minmax(0,1fr)_20rem]',
            )}
          >
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="text-sm font-semibold">Employee-wise break monitoring</h3>
                {!selectedBreakSummaryId ? (
                  <p className="text-xs text-muted-foreground">
                    Select a row to review the break timeline.
                  </p>
                ) : null}
              </div>
              <DataTable
                columns={breakColumns}
                data={breakRows}
                getRowId={(row) => row.summaryId}
                onRowClick={(row) => setSelectedBreakSummaryId(row.summaryId)}
                empty={
                  <EmptyState
                    title="No break records"
                    description="Break monitoring uses configured schedules and employee start/end events. Seed defaults under Time Masters → Break Management."
                  />
                }
                toolbar={(table) => (
                  <DataTableToolbar
                    table={table}
                    search={toolbarSearch}
                    filters={<StatusFilter value={status} onChange={setStatus} />}
                    actions={
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          exportCsv(`breaks-${attendanceStart}-${attendanceEnd}.csv`, breakRows, [
                            { header: 'Emp Code', value: (row) => row.employeeCode },
                            { header: 'Employee', value: (row) => row.employeeName },
                            { header: 'Department', value: (row) => row.department },
                            { header: 'Shift', value: (row) => row.shiftName ?? '' },
                            { header: 'Date', value: (row) => row.attendanceDate },
                            { header: 'Morning', value: (row) => row.morningBreak },
                            { header: 'Lunch', value: (row) => row.lunchBreak },
                            { header: 'Evening', value: (row) => row.eveningBreak },
                            { header: 'Allowed', value: (row) => String(row.totalAllowedMinutes) },
                            { header: 'Actual', value: (row) => String(row.totalActualMinutes) },
                            { header: 'Excess', value: (row) => String(row.excessMinutes) },
                            { header: 'Grace', value: (row) => String(row.graceMinutes) },
                            {
                              header: 'Beyond Grace',
                              value: (row) => String(row.beyondGraceMinutes),
                            },
                            { header: 'Status', value: (row) => row.status },
                          ])
                        }
                      >
                        <Download aria-hidden />
                        Export
                      </Button>
                    }
                  />
                )}
              />
            </div>
            {selectedBreakSummaryId ? (
              <div className="rounded-xl border bg-card p-4 shadow-sm xl:sticky xl:top-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Break details</h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    aria-label="Close break details"
                    onClick={() => setSelectedBreakSummaryId(null)}
                  >
                    <X className="size-4" aria-hidden />
                  </Button>
                </div>
                {!isBreakSampleId(selectedBreakSummaryId) && breakDetailQuery.isLoading ? (
                  <Skeleton className="mt-3 h-48 rounded-lg" />
                ) : !isBreakSampleId(selectedBreakSummaryId) && breakDetailQuery.isError ? (
                  <p className="mt-3 text-sm text-destructive">
                    {getErrorMessage(breakDetailQuery.error)}
                  </p>
                ) : selectedBreakDetail ? (
                  <div className="mt-3 space-y-3 text-sm">
                    <div>
                      <p className="font-medium">{selectedBreakDetail.employeeName}</p>
                      <p className="text-xs text-muted-foreground">
                        {selectedBreakDetail.employeeCode} · {selectedBreakDetail.department}
                        {selectedBreakDetail.shiftName ? ` · ${selectedBreakDetail.shiftName}` : ''}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateLabel(selectedBreakDetail.attendanceDate)}
                      </p>
                    </div>
                    <div className="space-y-2">
                      {selectedBreakDetail.timeline.map((item, index) => (
                        <div
                          key={`${item.breakName}-${item.sessionNumber}-${index}`}
                          className="rounded-lg border px-3 py-2"
                        >
                          <p className="font-medium">{item.breakName}</p>
                          <p className="text-xs text-muted-foreground">
                            Scheduled {item.scheduled} · Actual {item.actualStart ?? '—'}–
                            {item.actualEnd ?? '—'}
                          </p>
                          <p className="text-xs">
                            {item.durationMinutes}m / {item.allowedMinutes}m
                            {item.excessMinutes > 0 ? ` · Excess ${item.excessMinutes}m` : ''} ·{' '}
                            {item.status}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Total {selectedBreakDetail.totalActualMinutes}m /{' '}
                      {selectedBreakDetail.totalAllowedMinutes}m · Excess{' '}
                      {selectedBreakDetail.totalExcessMinutes}m · Grace{' '}
                      {selectedBreakDetail.totalGraceMinutes}m · Beyond grace{' '}
                      {selectedBreakDetail.beyondGraceMinutes}m
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        isBreakSampleId(selectedBreakSummaryId) ||
                        breakReviewMutation.isPending ||
                        selectedBreakDetail.reviewStatus === 'Reviewed'
                      }
                      onClick={() => breakReviewMutation.mutate(selectedBreakDetail.summaryId)}
                    >
                      Mark as Reviewed
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {subTab === 'employee' ? (
        <div className="space-y-4">
          {!selectedEmployeeId ? (
            <DrawerEmpty
              title="Select an employee"
              hint="Click an employee in any attendance table to open details."
            />
          ) : historyQuery.isLoading ? (
            <Skeleton className="h-80 rounded-xl" />
          ) : historyQuery.isError ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
              {getErrorMessage(historyQuery.error)}
            </div>
          ) : historyQuery.data ? (
            <>
              <div className="rounded-xl border bg-card p-4 shadow-sm">
                <div className="flex flex-wrap items-start gap-3">
                  <span className="flex size-12 items-center justify-center rounded-full bg-violet-500/15 text-sm font-semibold text-violet-700">
                    {historyQuery.data.employeeName
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0] ?? '')
                      .join('')
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-semibold">{historyQuery.data.employeeName}</h3>
                    <p className="text-sm text-muted-foreground">
                      {historyQuery.data.employeeCode} · {historyQuery.data.department} ·{' '}
                      {historyQuery.data.location}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {historyQuery.data.designation ?? '—'}
                      {historyQuery.data.managerName
                        ? ` · Manager: ${historyQuery.data.managerName}`
                        : ''}
                    </p>
                  </div>
                  <UserRound className="size-5 text-muted-foreground" aria-hidden />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                <InsightKpi
                  label="Present Days"
                  value={String(historyQuery.data.summary.presentDays)}
                  icon={Users}
                  tone="green"
                />
                <InsightKpi
                  label="Leave Days"
                  value={String(historyQuery.data.summary.leaveDays)}
                  icon={Briefcase}
                  tone="violet"
                />
                <InsightKpi
                  label="WFH Days"
                  value={String(historyQuery.data.summary.wfhDays)}
                  icon={Home}
                  tone="blue"
                />
                <InsightKpi
                  label="Permission"
                  value={String(historyQuery.data.summary.permissionOccurrences)}
                  icon={Clock3}
                  tone="amber"
                />
                <InsightKpi
                  label="Break Exceeded"
                  value={String(historyQuery.data.summary.breakExceededDays)}
                  icon={Coffee}
                  tone="red"
                />
                <InsightKpi
                  label="Working Hours"
                  value={historyQuery.data.summary.totalWorkingHours}
                  icon={Clock3}
                  tone="slate"
                />
              </div>

              <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(16rem,0.9fr)]">
                <div className="min-w-0 space-y-2">
                  <h3 className="text-sm font-semibold">Date-wise attendance history</h3>
                  <DataTable
                    columns={dayColumns}
                    data={historyQuery.data.days}
                    getRowId={(row) => row.date}
                    empty={<EmptyState title="No daily rows" />}
                    toolbar={(table) => (
                      <DataTableToolbar
                        table={table}
                        actions={
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              exportCsv(
                                `employee-attendance-${historyQuery.data.employeeCode}.csv`,
                                historyQuery.data.days,
                                [
                                  { header: 'Date', value: (row) => row.date },
                                  { header: 'Day', value: (row) => row.day },
                                  { header: 'Check-in', value: (row) => row.firstCheckIn ?? '' },
                                  { header: 'Check-out', value: (row) => row.lastCheckOut ?? '' },
                                  { header: 'Break', value: (row) => row.breakDurationMinutes },
                                  { header: 'Allowed', value: (row) => row.allowedBreakMinutes },
                                  { header: 'Excess', value: (row) => row.excessMinutes },
                                  { header: 'Work', value: (row) => row.workDuration },
                                  { header: 'Type', value: (row) => row.attendanceType },
                                  { header: 'Remarks', value: (row) => row.remarks ?? '' },
                                ],
                              )
                            }
                          >
                            <Download aria-hidden />
                            Export
                          </Button>
                        }
                      />
                    )}
                  />
                </div>

                <div className="rounded-xl border bg-card p-4 shadow-sm">
                  <h3 className="mb-3 text-sm font-semibold">30-day Attendance Summary</h3>
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={historyQuery.data.donut}
                          dataKey="value"
                          nameKey="label"
                          innerRadius={55}
                          outerRadius={80}
                          paddingAngle={0}
                          stroke="var(--card)"
                          strokeWidth={1}
                        >
                          {historyQuery.data.donut.map((slice, index) => (
                            <Cell
                              key={slice.key}
                              fill={DONUT_COLORS[index % DONUT_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${value}%`, 'Share']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {historyQuery.data.donut.map((slice, index) => (
                      <li key={slice.key} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <span
                            className="size-2.5 rounded-full"
                            style={{ background: DONUT_COLORS[index % DONUT_COLORS.length] }}
                          />
                          {slice.label}
                        </span>
                        <span className="text-muted-foreground tabular-nums">{slice.value}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
