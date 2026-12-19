import { useQuery } from '@tanstack/react-query';

import type { ChartSeries } from '@/components/charts/chartConfig';
import type { PieSlice } from '@/components/charts/PieChart';
import { APP_CONFIG } from '@/config/app.config';
import {
  dashboardApi,
  dashboardKeys,
  type DashboardKpis,
  type NamedPoint,
} from '@/services/hrms/dashboard';

/** Home Workforce trend: closing headcount + monthly joins/exits (not stacked). */
export const WORKFORCE_TREND_SERIES: ChartSeries[] = [
  { key: 'headcount', label: 'Headcount', color: 'var(--primary)' },
  { key: 'joined', label: 'Joined', color: 'var(--success)' },
  { key: 'exited', label: 'Exited', color: 'var(--destructive)' },
];

export function hasAttendanceToday(kpis?: DashboardKpis | null) {
  return (kpis?.attendanceToday ?? 0) + (kpis?.onLeaveToday ?? 0) > 0;
}

export function attendanceMix(kpis?: DashboardKpis | null): PieSlice[] {
  const present = kpis?.attendanceToday ?? 0;
  const onLeave = kpis?.onLeaveToday ?? 0;
  const absent = kpis?.absentToday ?? 0;
  const active = kpis?.activeEmployees ?? kpis?.totalEmployees ?? 0;
  // Not marked / incomplete must never inflate Absent — keep them in their own bucket.
  const unmarked = Math.max(active - present - onLeave - absent, 0);
  const recorded = hasAttendanceToday(kpis) || absent > 0;
  const slices: PieSlice[] = [
    { key: 'present', label: 'Present', value: present, color: 'var(--success)' },
    { key: 'leave', label: 'On leave', value: onLeave, color: 'var(--warning)' },
    { key: 'absent', label: 'Absent', value: absent, color: 'var(--destructive)' },
  ];
  if (unmarked > 0 || !recorded) {
    slices.push({
      key: 'unmarked',
      label: 'Not marked',
      value: unmarked,
      color: 'var(--muted-foreground)',
    });
  }
  return slices;
}

export function headcountRows(points: NamedPoint[]) {
  return points.map((point) => ({
    month: point.label,
    headcount: point.active ?? 0,
    joined: point.joined ?? 0,
    exited: point.exited ?? 0,
  }));
}

export function attendanceRows(points: NamedPoint[]) {
  return points.map((point) => ({
    day: point.label,
    present: point.present ?? 0,
    absent: point.absent ?? 0,
    leave: point.onLeave ?? 0,
  }));
}

export function leaveRows(points: NamedPoint[]) {
  return points.map((point) => ({
    month: point.label,
    approved: point.approved ?? 0,
    pending: point.pending ?? 0,
    rejected: point.rejected ?? 0,
  }));
}

function leavePointTotal(point?: NamedPoint | null) {
  return (point?.approved ?? 0) + (point?.pending ?? 0) + (point?.rejected ?? 0);
}

/** Prefer the newest month that has leave activity so the pie is not stuck on an empty current month. */
export function leaveStatusMix(points: NamedPoint[]): PieSlice[] {
  const lastWithData =
    [...points].reverse().find((point) => leavePointTotal(point) > 0) ?? points.at(-1);
  return [
    {
      key: 'approved',
      label: 'Approved',
      value: lastWithData?.approved ?? 0,
      color: 'var(--success)',
    },
    {
      key: 'pending',
      label: 'Pending',
      value: lastWithData?.pending ?? 0,
      color: 'var(--warning)',
    },
    {
      key: 'rejected',
      label: 'Rejected',
      value: lastWithData?.rejected ?? 0,
      color: 'var(--destructive)',
    },
  ];
}

export function useWorkspaceDashboard(organizationId?: string) {
  const staleTime = APP_CONFIG.query.staleTime.dashboard;
  const workspaceQuery = useQuery({
    queryKey: dashboardKeys.workspace(organizationId),
    queryFn: () => dashboardApi.workspace(organizationId),
    staleTime,
  });
  const headcountQuery = useQuery({
    queryKey: ['dashboard', 'headcount', organizationId ?? 'all'],
    queryFn: () => dashboardApi.headcount(organizationId),
    staleTime,
    enabled: workspaceQuery.isSuccess,
  });
  const attendanceQuery = useQuery({
    queryKey: ['dashboard', 'attendance', organizationId ?? 'all'],
    queryFn: () => dashboardApi.attendance(organizationId),
    staleTime,
    enabled: workspaceQuery.isSuccess,
  });
  const leaveQuery = useQuery({
    queryKey: ['dashboard', 'leave', organizationId ?? 'all'],
    queryFn: () => dashboardApi.leave(organizationId),
    staleTime,
    enabled: workspaceQuery.isSuccess,
  });

  const workspace = workspaceQuery.data;
  const kpis = workspace?.kpis ?? null;
  const trend = headcountRows(headcountQuery.data?.points ?? []);
  const lastHead = trend.at(-1)?.headcount ?? kpis?.activeEmployees ?? 0;
  const prevHead = trend.at(-2)?.headcount ?? lastHead;

  const refresh = () => {
    void workspaceQuery.refetch();
    void headcountQuery.refetch();
    void attendanceQuery.refetch();
    void leaveQuery.refetch();
  };

  return {
    workspaceQuery,
    workspace,
    kpis,
    pending: workspace?.pending,
    mix: attendanceMix(kpis),
    trend,
    lastHead,
    prevHead,
    joined: trend.reduce((sum, row) => sum + row.joined, 0),
    exited: trend.reduce((sum, row) => sum + row.exited, 0),
    attendance: attendanceRows(attendanceQuery.data?.points ?? []),
    leave: leaveRows(leaveQuery.data?.points ?? []),
    leaveMix: leaveStatusMix(leaveQuery.data?.points ?? []),
    headcountPoints: headcountQuery.data?.points ?? [],
    attendancePoints: attendanceQuery.data?.points ?? [],
    loading: workspaceQuery.isLoading,
    error: workspaceQuery.error,
    refresh,
  };
}
