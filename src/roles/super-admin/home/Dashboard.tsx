import { Building2, CalendarDays, CheckCircle2, RefreshCw, Users, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { DashboardFeed } from '@/components/common/DashboardFeed';
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { FadeIn, FadeInItem } from '@/components/motion/FadeIn';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { APP_CONFIG } from '@/config/app.config';
import { useAuth } from '@/hooks/auth/useAuth';
import { CelebrationsCard } from '@/roles/common/celebrations/CelebrationsCard';
import { ManageCards } from '@/roles/common/DashboardControls';
import { DashboardRefreshProvider } from '@/roles/common/DashboardRefresh';
import { greeting, useHiddenCards } from '@/roles/common/dashboardKit';
import { formatInrCompact } from '@/roles/common/hrms/statusLabel';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { TicketingCard } from '@/roles/common/TicketingCard';
import {
  attendanceMix,
  attendanceRows,
  hasAttendanceToday,
  leaveStatusMix,
  WORKFORCE_TREND_SERIES,
} from '@/roles/common/workspaceDashboard';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { dashboardApi, dashboardKeys } from '@/services/hrms/dashboard';
import { systemApi, workspaceKeys } from '@/services/hrms/workspace';

import { CountryHolidays } from '../components/CountryHolidays';
import { SectionCard } from '../components/SectionCard';
import { SuperAdminScreen } from '../components/SuperAdminScreen';
import { SuperAdminStat } from '../components/SuperAdminStat';

import { AttendanceInsightsSection } from './AttendanceInsightsSection';
import {
  DashboardDrilldownDrawer,
  type DashboardDrawerState,
} from './drawers';

const DASHBOARD_CARDS = [
  { id: 'business', label: 'Business health' },
  { id: 'trend', label: 'Workforce trend' },
  { id: 'mix', label: "Today's status mix" },
  { id: 'attendanceInsights', label: 'Attendance Insights' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'leaveMix', label: 'Leave mix' },
  { id: 'companies', label: 'Companies' },
  { id: 'sla', label: 'Queues' },
  { id: 'activity', label: 'Recent activity' },
  { id: 'celebrations', label: 'Celebrations' },
  { id: 'ticketing', label: 'Ticketing' },
  { id: 'holidays', label: 'Holidays' },
] as const;

type DashboardCardId = (typeof DASHBOARD_CARDS)[number]['id'];

type QueueItem = { label: string; count: string; tone: StatusTone; to: string };

export default function CommandCenter() {
  const { user } = useAuth();
  const first = user?.fullName.split(' ')[0] ?? 'there';
  const { hidden, show, toggle } = useHiddenCards<DashboardCardId>();
  const [organizationId, setOrganizationId] = useState('');
  const [drawer, setDrawer] = useState<DashboardDrawerState | null>(null);
  const org = organizationId || undefined;
  const openDrawer = (next: DashboardDrawerState) => setDrawer(next);

  const dashboardStaleTime = APP_CONFIG.query.staleTime.dashboard;

  const workspaceQuery = useQuery({
    queryKey: dashboardKeys.workspace(org),
    queryFn: () => dashboardApi.workspace(org),
    staleTime: dashboardStaleTime,
  });
  const orgQuery = useQuery({
    queryKey: ['dashboard', 'organizations'],
    queryFn: () => dashboardApi.organizations(),
    staleTime: APP_CONFIG.query.staleTime.reference,
  });
  const headcountQuery = useQuery({
    queryKey: ['dashboard', 'headcount', org],
    queryFn: () => dashboardApi.headcount(org),
    staleTime: dashboardStaleTime,
    enabled: workspaceQuery.isSuccess,
  });
  const payrollQuery = useQuery({
    queryKey: ['dashboard', 'payroll'],
    queryFn: () => dashboardApi.payroll(),
    staleTime: dashboardStaleTime,
    enabled: workspaceQuery.isSuccess,
  });
  const attendanceQuery = useQuery({
    queryKey: ['dashboard', 'attendance', org ?? 'all'],
    queryFn: () => dashboardApi.attendance(org),
    staleTime: dashboardStaleTime,
    enabled: workspaceQuery.isSuccess,
  });
  const leaveQuery = useQuery({
    queryKey: ['dashboard', 'leave', org ?? 'all'],
    queryFn: () => dashboardApi.leave(org),
    staleTime: dashboardStaleTime,
    enabled: workspaceQuery.isSuccess,
  });
  const activityQuery = useQuery({
    queryKey: dashboardKeys.recentActivity(org),
    queryFn: () => dashboardApi.recentActivity(org, 8),
    staleTime: dashboardStaleTime,
    enabled: workspaceQuery.isSuccess,
  });
  const hasFeedActivity = (activityQuery.data?.length ?? 0) > 0;
  const hasRecentActions = (workspaceQuery.data?.pending?.recentActions?.length ?? 0) > 0;
  const auditQuery = useQuery({
    queryKey: workspaceKeys.audit({ pageNumber: 1, pageSize: 8 }),
    queryFn: () => systemApi.audit({ pageNumber: 1, pageSize: 8 }),
    staleTime: dashboardStaleTime,
    enabled: workspaceQuery.isSuccess && !hasFeedActivity && !hasRecentActions,
  });

  const workspace = workspaceQuery.data;
  const kpis = workspace?.kpis;
  const pending = workspace?.pending;
  const present = kpis?.attendanceToday ?? 0;
  const active = kpis?.activeEmployees ?? kpis?.totalEmployees ?? 0;
  const punched = hasAttendanceToday(kpis);
  const mix = attendanceMix(kpis);
  const attendanceTrend = attendanceRows(attendanceQuery.data?.points ?? []);
  const leaveMix = leaveStatusMix(leaveQuery.data?.points ?? []);
  const companies = orgQuery.data ?? [];
  const selectedOrg = companies.find((item) => item.id === organizationId);

  const trend = (headcountQuery.data?.points ?? []).map((point) => ({
    month: point.label,
    headcount: point.active ?? 0,
    joined: point.joined ?? 0,
    exited: point.exited ?? 0,
  }));
  const lastHead = trend.at(-1)?.headcount ?? active;
  const prevHead = trend.at(-2)?.headcount ?? lastHead;
  const joined = trend.reduce((sum, item) => sum + item.joined, 0);
  const exited = trend.reduce((sum, item) => sum + item.exited, 0);
  const payrollPoints = payrollQuery.data?.points ?? [];
  const payrollPoint = payrollPoints.at(-1)?.totalNet ?? kpis?.monthlyPayroll ?? 0;
  const pendingLeave = kpis?.pendingLeaveRequests ?? pending?.pendingLeaveRequests ?? 0;

  const queues: QueueItem[] = [
    {
      label: 'Leave · pending',
      count: String(pendingLeave),
      tone: 'warning',
      to: '/ops/team/leave-approvals',
    },
    {
      label: 'Onboarding · pending',
      count: String(pending?.pendingOnboardings ?? 0),
      tone: 'info',
      to: '/ops/onboard/invitations',
    },
    {
      label: 'Resignation · pending',
      count: String(pending?.pendingResignations ?? 0),
      tone: 'danger',
      to: '/ops/team/resignation-approvals',
    },
    {
      label: 'Attendance regularizations',
      count: String((pending?.recentActions ?? []).filter((item) => /attend/i.test(item.module)).length),
      tone: 'info',
      to: '/ops/team/attendance-approvals',
    },
  ];
  const openItems = queues.reduce((sum, item) => sum + Number(item.count), 0);

  const activity = useMemo(() => {
    const feed = activityQuery.data ?? [];
    if (feed.length) {
      return feed.slice(0, 8).map((item) => ({
        who: item.actorName || 'System',
        what: item.description || `${item.action} · ${item.module}`,
        when: item.createdDate,
      }));
    }
    const recent = pending?.recentActions ?? [];
    if (recent.length) {
      return recent.slice(0, 8).map((item) => ({
        who: item.requestedBy || 'System',
        what: item.description || `${item.actionType} · ${item.module}`,
        when: item.requestedDate,
      }));
    }
    return (auditQuery.data?.items ?? []).slice(0, 8).map((item) => ({
      who: item.userName || 'System',
      what: `${item.action} · ${item.entityName}`,
      when: item.createdDate,
    }));
  }, [activityQuery.data, auditQuery.data?.items, pending?.recentActions]);

  const headcountChange = prevHead
    ? Number((((lastHead - prevHead) / prevHead) * 100).toFixed(1))
    : 0;
  const description = workspaceQuery.isLoading
    ? 'Loading the organisation workspace…'
    : kpis
      ? `${kpis.activeEmployees} of ${kpis.totalEmployees} people are active${
          selectedOrg ? ` in ${selectedOrg.name}` : ' across the tenant'
        }.`
      : (workspace?.subtitle ?? 'Organisation command center');

  const refreshDashboard = () => {
    void workspaceQuery.refetch();
    void orgQuery.refetch();
    void headcountQuery.refetch();
    void payrollQuery.refetch();
    void attendanceQuery.refetch();
    void leaveQuery.refetch();
    void activityQuery.refetch();
    void auditQuery.refetch();
  };

  return (
    <DashboardRefreshProvider onRefresh={refreshDashboard}>
    <SuperAdminScreen
      documentTitle="Dashboard"
      title={`${greeting()}, ${first}`}
      titleAdornment={
        <PersonAvatar
          name={user?.fullName ?? first}
          size="md"
          previewable={false}
          className="size-9"
        />
      }
      description={description}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {companies.length > 1 ? (
            <Select
              value={organizationId || 'all'}
              onValueChange={(value) => setOrganizationId(value === 'all' ? '' : value)}
            >
              <SelectTrigger className="h-10 w-52" aria-label="Organization">
                <SelectValue placeholder="All organizations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All organizations</SelectItem>
                {companies.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <ManageCards cards={DASHBOARD_CARDS} hidden={hidden} onToggle={toggle} />
        </div>
      }
    >
      {workspaceQuery.isLoading ? <LoadingState variant="rows" /> : null}
      {workspaceQuery.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(workspaceQuery.error)}
        </p>
      ) : null}

      <FadeIn stagger className="space-y-4">
        {show('business') && (
          <FadeInItem>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <SuperAdminStat
                compact
                label="Total employees"
                value={String(kpis?.totalEmployees ?? '—')}
                footnote={`${active} active now`}
                change={headcountChange}
                icon={Users}
                onClick={() => openDrawer({ type: 'employees' })}
              />
              <SuperAdminStat
                compact
                label="Present today"
                value={String(present)}
                footnote={
                  punched
                    ? active
                      ? `${Math.round((present / active) * 1000) / 10}% of workforce`
                      : 'Attendance today'
                    : 'No punches recorded yet'
                }
                icon={CheckCircle2}
                tone="success"
                onClick={() => openDrawer({ type: 'present' })}
              />
              <SuperAdminStat
                compact
                label="Pending leave"
                value={String(pendingLeave || '—')}
                footnote={pendingLeave ? 'Needs review' : 'Inbox is clear'}
                icon={CalendarDays}
                tone="warning"
                invertChange
                onClick={() => openDrawer({ type: 'pending-leave' })}
              />
              <SuperAdminStat
                compact
                label="Monthly payroll"
                value={formatInrCompact(payrollPoint)}
                footnote={payrollPoint ? 'Latest published run' : 'No payroll run this month'}
                icon={Wallet}
                tone="violet"
                onClick={() => openDrawer({ type: 'payroll' })}
              />
            </div>
          </FadeInItem>
        )}

        {(show('trend') || show('mix')) && (
          <FadeInItem>
            <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              {show('trend') && (
                <SectionCard
                  title="Workforce trend"
                  description="Headcount, joins and exits over the last six months"
                  action={<StatusBadge label={`${lastHead} closing`} tone="primary" />}
                  onOpen={() => openDrawer({ type: 'workforce-trend' })}
                >
                  {trend.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No headcount trend yet.
                    </p>
                  ) : (
                    <AreaChart
                      data={trend}
                      xKey="month"
                      series={WORKFORCE_TREND_SERIES}
                      height={220}
                      onPointClick={(row) =>
                        openDrawer({ type: 'workforce-trend', focus: String(row.month) })
                      }
                    />
                  )}
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-success/10 px-2.5 py-1 font-medium text-success">
                      +{joined} joined
                    </span>
                    <span className="rounded-full bg-destructive/10 px-2.5 py-1 font-medium text-destructive">
                      −{exited} exited
                    </span>
                  </div>
                </SectionCard>
              )}
              {show('mix') && (
                <SectionCard
                  title="Today's status mix"
                  description={
                    punched
                      ? `${active} active staff`
                      : 'Attendance has not been recorded today'
                  }
                  onOpen={() => openDrawer({ type: 'status-mix', focus: 'all' })}
                >
                  <PieBreakdown
                    data={mix}
                    showZeros
                    layout="stack"
                    centerLabel={{
                      value: String(present),
                      caption: punched ? 'Present' : 'Punches',
                    }}
                    onSliceClick={(slice) =>
                      openDrawer({ type: 'status-mix', focus: slice.key })
                    }
                  />
                </SectionCard>
              )}
            </div>
          </FadeInItem>
        )}

        {show('attendanceInsights') && (
          <FadeInItem>
            <AttendanceInsightsSection
              organizationId={org}
              onOpenDetails={(focus, period) =>
                openDrawer({
                  type: 'attendance-insights',
                  focus,
                  startDate: period?.startDate,
                  endDate: period?.endDate,
                })
              }
            />
          </FadeInItem>
        )}

        {(show('attendance') || show('leaveMix')) && (
          <FadeInItem>
            <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-2">
              {show('attendance') && (
                <SectionCard
                  title="Attendance"
                  description="Last 7 days"
                  onOpen={() => openDrawer({ type: 'attendance' })}
                >
                  {attendanceTrend.length === 0 ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">
                      No attendance trend yet.
                    </p>
                  ) : (
                    <BarChart
                      data={attendanceTrend}
                      xKey="day"
                      height={220}
                      stacked
                      series={[
                        { key: 'present', label: 'Present', color: 'var(--success)' },
                        { key: 'leave', label: 'On leave', color: 'var(--warning)' },
                        { key: 'absent', label: 'Absent', color: 'var(--destructive)' },
                      ]}
                      onBarClick={(row, seriesKey) =>
                        openDrawer({
                          type: 'attendance',
                          focus: `${String(row.day)}|${seriesKey}`,
                        })
                      }
                    />
                  )}
                </SectionCard>
              )}
              {show('leaveMix') && (
                <SectionCard
                  title="Leave mix"
                  description="Latest leave-cycle status"
                  onOpen={() => openDrawer({ type: 'leave-mix' })}
                >
                  <PieBreakdown
                    data={leaveMix}
                    showZeros
                    layout="stack"
                    centerLabel={{
                      value: String(
                        leaveMix.find((slice) => slice.key === 'approved')?.value ?? 0,
                      ),
                      caption: 'Approved',
                    }}
                    onSliceClick={(slice) =>
                      openDrawer({ type: 'leave-mix', focus: slice.key })
                    }
                  />
                </SectionCard>
              )}
            </div>
          </FadeInItem>
        )}

        {(show('companies') || show('sla')) && (
          <FadeInItem>
            <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-2">
              {show('companies') && (
                <SectionCard
                  title="Companies"
                  description={`${companies.length || 0} organisations on this tenant`}
                  onOpen={() => openDrawer({ type: 'companies' })}
                >
                  <div className="max-h-72 overflow-y-auto pr-0.5">
                    <DashboardFeed
                      emptyTitle="No organisations returned"
                      emptyHint="Companies on this tenant will appear here."
                      items={companies.map((item) => ({
                        id: item.id,
                        title: item.name,
                        subtitle: item.code || undefined,
                        icon: Building2,
                        iconTone: 'primary',
                        onClick: () => openDrawer({ type: 'companies', focus: item.id }),
                      }))}
                    />
                  </div>
                </SectionCard>
              )}
              {show('sla') && (
                <SectionCard
                  title="Queues"
                  description={`${openItems} open items`}
                  onOpen={() => openDrawer({ type: 'queues' })}
                  action={
                    <Button type="button" variant="ghost" size="sm" className="h-8 text-[13px]" asChild>
                      <Link to="/inbox">View inbox</Link>
                    </Button>
                  }
                >
                  <DashboardFeed
                    emptyTitle="No open queues"
                    emptyHint="Pending leave, onboarding and exits will show here."
                    items={queues.map((item) => ({
                      id: item.label,
                      title: item.label,
                      badge: item.count,
                      badgeTone: item.tone,
                      href: item.to,
                    }))}
                  />
                </SectionCard>
              )}
            </div>
          </FadeInItem>
        )}

        {(show('celebrations') || show('ticketing')) && (
          <FadeInItem>
            {/* Each card sizes to its own content instead of stretching to the taller neighbour. */}
            <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
              {show('celebrations') && (
                <CelebrationsCard
                  className="h-auto"
                  organizationId={organizationId || undefined}
                  onExpand={() => openDrawer({ type: 'celebrations' })}
                />
              )}
              {show('ticketing') && (
                <TicketingCard className="h-auto" onOpen={() => openDrawer({ type: 'queues' })} />
              )}
            </div>
          </FadeInItem>
        )}

        {(show('activity') || show('holidays')) && (
          <FadeInItem>
            {/* Each card sizes to its own content, so a short holiday list leaves no empty block. */}
            <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
              {show('activity') && (
                <SectionCard
                  title="Recent activity"
                  description="Actions across the workspace"
                  className="h-auto"
                  onOpen={() => openDrawer({ type: 'activity' })}
                >
                  <div className="max-h-72 overflow-y-auto pr-0.5">
                    <DashboardFeed
                      emptyTitle="No recent actions"
                      emptyHint="Sign-ins, approvals and key updates will appear here."
                      items={activity.map((item) => ({
                        id: `${item.who}-${item.what}-${item.when}`,
                        title: item.who,
                        subtitle: item.what,
                        meta: item.when
                          ? new Date(item.when).toLocaleString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : undefined,
                        onClick: () => openDrawer({ type: 'activity' }),
                        avatar: /^(system|admin|hr)\b/i.test(item.who) ? (
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                            <RefreshCw className="size-4" aria-hidden />
                          </span>
                        ) : (
                          <PersonAvatar name={item.who} size="sm" />
                        ),
                      }))}
                    />
                  </div>
                </SectionCard>
              )}
              {show('holidays') && (
                <CountryHolidays className="h-auto" onOpen={() => openDrawer({ type: 'holidays' })} />
              )}
            </div>
          </FadeInItem>
        )}
      </FadeIn>

      <DashboardDrilldownDrawer
        key={
          drawer
            ? `${drawer.type}:${drawer.focus ?? ''}:${drawer.startDate ?? ''}:${drawer.endDate ?? ''}`
            : 'closed'
        }
        drawer={drawer}
        organizationId={org}
        headcountPoints={headcountQuery.data?.points ?? []}
        attendancePoints={attendanceQuery.data?.points ?? []}
        companies={companies}
        payrollPoint={payrollPoint}
        activity={activity}
        queues={queues}
        onClose={() => setDrawer(null)}
      />
    </SuperAdminScreen>
    </DashboardRefreshProvider>
  );
}
