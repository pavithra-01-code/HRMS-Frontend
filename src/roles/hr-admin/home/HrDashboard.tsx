import {
  Building2,
  CalendarDays,
  CircleCheck,
  ClipboardList,
  DoorOpen,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { DashboardFeed } from '@/components/common/DashboardFeed';
import { StatusBadge } from '@/components/common/StatusBadge';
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
import { DashboardRefreshProvider } from '@/roles/common/DashboardRefresh';
import { DashboardStat } from '@/roles/common/DashboardStat';
import { greeting, monthLines } from '@/roles/common/dashboardKit';
import { useTeamQueues } from '@/roles/common/hrms/teamQueue';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { TicketingCard } from '@/roles/common/TicketingCard';
import { useWorkspaceDashboard, WORKFORCE_TREND_SERIES } from '@/roles/common/workspaceDashboard';
import { AdminPage } from '@/roles/hr-admin/addons/kit';
import { SectionCard } from '@/roles/manager/components/SectionCard';
import { AttendanceInsightsSection } from '@/roles/super-admin/home/AttendanceInsightsSection';
import { DashboardDrilldownDrawer, type DashboardDrawerState } from '@/roles/super-admin/home/drawers';
import type { DashboardQueueItem } from '@/roles/super-admin/home/drawers/types';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { dashboardApi } from '@/services/hrms/dashboard';

function approvalHref(kind: string) {
  if (kind === 'Leave') return '/ops/team/leave-approvals';
  if (kind === 'Attendance') return '/ops/team/attendance-approvals';
  if (kind === 'Resignation') return '/ops/team/resignation-approvals';
  return '/ops/team/leave-approvals';
}

/** HR-1 · Organisation HR dashboard — live workspace KPIs like Super Admin / Manager. */
export default function HrDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const first = user?.fullName.split(' ')[0] ?? 'there';
  const [organizationId, setOrganizationId] = useState('');
  const [drawer, setDrawer] = useState<DashboardDrawerState | null>(null);
  const org = organizationId || undefined;
  const openDrawer = (next: DashboardDrawerState) => setDrawer(next);

  const dash = useWorkspaceDashboard(org);
  const queues = useTeamQueues();
  const orgQuery = useQuery({
    queryKey: ['dashboard', 'organizations'],
    queryFn: () => dashboardApi.organizations(),
    staleTime: APP_CONFIG.query.staleTime.reference,
  });
  const activityQuery = useQuery({
    queryKey: ['dashboard', 'recent-activity', org ?? 'all'],
    queryFn: () => dashboardApi.recentActivity(org, 8),
    staleTime: APP_CONFIG.query.staleTime.dashboard,
    enabled: dash.workspaceQuery.isSuccess,
  });

  const kpis = dash.kpis;
  const present = kpis?.attendanceToday ?? 0;
  const onLeave = kpis?.onLeaveToday ?? 0;
  const active = kpis?.activeEmployees ?? kpis?.totalEmployees ?? 0;
  const pendingLeave = kpis?.pendingLeaveRequests ?? dash.pending?.pendingLeaveRequests ?? 0;
  const pendingExit = dash.pending?.pendingResignations ?? 0;
  const pendingRows = queues.rows.filter((row) => row.status === 'Pending').slice(0, 8);
  const companies = orgQuery.data ?? [];
  const selectedOrg = companies.find((item) => item.id === organizationId);

  const hrQueues = useMemo<DashboardQueueItem[]>(
    () => [
      {
        label: 'Leave approvals',
        count: String(pendingLeave),
        tone: 'warning',
        to: '/ops/team/leave-approvals',
      },
      {
        label: 'Exit approvals',
        count: String(pendingExit),
        tone: 'danger',
        to: '/ops/team/resignation-approvals',
      },
    ],
    [pendingLeave, pendingExit],
  );

  const feedActivity = useMemo(() => {
    if ((activityQuery.data?.length ?? 0) > 0) {
      return (activityQuery.data ?? []).map((item) => ({
        who: item.actorName || 'System',
        what: item.description || `${item.action} · ${item.module}`,
        when: item.createdDate,
      }));
    }
    return (dash.pending?.recentActions ?? []).map((item) => ({
      who: item.requestedBy || 'System',
      what: item.description || `${item.actionType} · ${item.module}`,
      when: item.requestedDate,
    }));
  }, [activityQuery.data, dash.pending?.recentActions]);

  const subtitle = dash.loading
    ? 'Loading your HR workspace…'
    : [
        selectedOrg?.name ?? dash.workspace?.subtitle ?? dash.workspace?.scopeLabel ?? 'Organisation workspace',
        `${active} active`,
        `${pendingLeave} leave pending`,
        pendingExit ? `${pendingExit} exits pending` : null,
      ]
        .filter(Boolean)
        .join(' · ');

  const refreshDashboard = () => {
    dash.refresh();
    void orgQuery.refetch();
    void activityQuery.refetch();
  };

  return (
    <DashboardRefreshProvider onRefresh={refreshDashboard}>
    <AdminPage
      title={`${greeting()}, ${first}`}
      description={subtitle}
      actions={
        companies.length > 1 ? (
          <Select
            value={organizationId || '__all'}
            onValueChange={(value) => setOrganizationId(value === '__all' ? '' : value)}
          >
            <SelectTrigger className="w-[220px]" aria-label="Organisation">
              <SelectValue placeholder="All organisations" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All organisations</SelectItem>
              {companies.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null
      }
    >
      {dash.loading ? <LoadingState variant="page" /> : null}
      {dash.error ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(dash.error)}
        </p>
      ) : null}

      {!dash.loading ? (
        <FadeIn stagger className="space-y-4">
          <FadeInItem>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <DashboardStat
                label="Headcount"
                value={String(kpis?.totalEmployees ?? '—')}
                footnote="People in HR scope"
                icon={Users}
                onClick={() => openDrawer({ type: 'employees' })}
                {...monthLines(dash.lastHead, dash.prevHead, Math.max(1, Math.round(dash.lastHead * 0.02)))}
              />
              <DashboardStat
                label="Present today"
                value={String(present)}
                footnote={
                  active
                    ? `${Math.round((present / Math.max(active, 1)) * 100)}% of workforce`
                    : 'Checked in'
                }
                icon={CircleCheck}
                tone="success"
                onClick={() => openDrawer({ type: 'present' })}
                {...monthLines(present, Math.max(0, present - 1), 1)}
              />
              <DashboardStat
                label="On leave"
                value={String(onLeave)}
                footnote="Approved leave today"
                icon={CalendarDays}
                tone="warning"
                invertChange
                onClick={() => openDrawer({ type: 'status-mix', focus: 'leave' })}
                {...monthLines(onLeave, Math.max(0, onLeave - 1), 0.6)}
              />
              <DashboardStat
                label="Pending approvals"
                value={String(pendingLeave + pendingExit)}
                footnote={`${pendingLeave} leave · ${pendingExit} exit`}
                icon={ClipboardList}
                tone="violet"
                onClick={() => openDrawer({ type: 'queues' })}
                {...monthLines(pendingLeave + pendingExit, pendingLeave + pendingExit, 0.5)}
              />
            </div>
          </FadeInItem>

          <FadeInItem>
            <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <SectionCard
                title="Workforce trend"
                description={`${dash.joined} joined · ${dash.exited} exited · last 6 months`}
                action={<StatusBadge label={`${dash.lastHead} closing`} tone="primary" />}
                onOpen={() => openDrawer({ type: 'workforce-trend' })}
              >
                {dash.trend.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No headcount trend yet.</p>
                ) : (
                  <AreaChart
                    data={dash.trend}
                    xKey="month"
                    series={WORKFORCE_TREND_SERIES}
                    height={220}
                    onPointClick={(row) =>
                      openDrawer({ type: 'workforce-trend', focus: String(row.month) })
                    }
                  />
                )}
              </SectionCard>
              <SectionCard
                title="Today's status"
                description={`${active} active people`}
                onOpen={() => openDrawer({ type: 'status-mix', focus: 'all' })}
              >
                <PieBreakdown
                  data={dash.mix}
                  centerLabel={{ value: String(present), caption: 'Present' }}
                  onSliceClick={(slice) => openDrawer({ type: 'status-mix', focus: slice.key })}
                />
              </SectionCard>
            </div>
          </FadeInItem>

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

          <FadeInItem>
            <div className="grid min-w-0 gap-4 xl:grid-cols-2">
              <SectionCard
                title="Attendance"
                description="Last 7 days"
                onOpen={() => openDrawer({ type: 'attendance' })}
              >
                {dash.attendance.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No attendance trend yet.</p>
                ) : (
                  <BarChart
                    data={dash.attendance}
                    xKey="day"
                    height={220}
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
              <SectionCard
                title="Leave mix"
                description="Latest leave-cycle status"
                onOpen={() => openDrawer({ type: 'leave-mix' })}
              >
                <PieBreakdown
                  data={dash.leaveMix}
                  centerLabel={{
                    value: String(
                      dash.leaveMix.find((slice) => slice.key === 'approved')?.value ?? 0,
                    ),
                    caption: 'Approved',
                  }}
                  onSliceClick={(slice) => openDrawer({ type: 'leave-mix', focus: slice.key })}
                />
              </SectionCard>
            </div>
          </FadeInItem>

          <FadeInItem>
            <div className="grid min-w-0 gap-4 xl:grid-cols-3">
              <SectionCard
                title="HR queues"
                description="Open work across people ops"
                onOpen={() => openDrawer({ type: 'queues' })}
                action={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/ops/team/leave-approvals')}
                  >
                    Open queues
                  </Button>
                }
              >
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2">
                    <span className="inline-flex items-center gap-2">
                      <ClipboardList className="size-4 text-muted-foreground" aria-hidden />
                      Leave approvals
                    </span>
                    <StatusBadge label={String(pendingLeave)} tone="warning" />
                  </li>
                  <li className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2">
                    <span className="inline-flex items-center gap-2">
                      <DoorOpen className="size-4 text-muted-foreground" aria-hidden />
                      Exit approvals
                    </span>
                    <StatusBadge label={String(pendingExit)} tone="danger" />
                  </li>
                  <li className="flex items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2">
                    <span className="inline-flex items-center gap-2">
                      <Building2 className="size-4 text-muted-foreground" aria-hidden />
                      Organisations
                    </span>
                    <StatusBadge label={String(companies.length || 1)} tone="neutral" />
                  </li>
                </ul>
              </SectionCard>

              <SectionCard
                title="Approvals inbox"
                description={`${pendingRows.length} waiting`}
                className="xl:col-span-2"
                onOpen={() => openDrawer({ type: 'queues' })}
              >
                {queues.loading ? (
                  <LoadingState variant="spinner" />
                ) : (
                  <DashboardFeed
                    emptyTitle="Nothing is waiting on HR"
                    emptyHint="Leave, attendance, and exit requests will show here."
                    actionLabel="Review"
                    filters={[
                      { id: 'all', label: 'All', match: () => true },
                      { id: 'leave', label: 'Leave', match: (item) => item.badge === 'Leave' },
                      {
                        id: 'attendance',
                        label: 'Attendance',
                        match: (item) => item.badge === 'Attendance',
                      },
                      {
                        id: 'resignation',
                        label: 'Exit',
                        match: (item) => item.badge === 'Resignation',
                      },
                    ]}
                    items={pendingRows.map((row) => ({
                      id: `${row.kind}-${row.id}`,
                      title: row.who,
                      subtitle: row.detail,
                      badge: row.kind,
                      badgeTone: 'warning',
                      href: approvalHref(row.kind),
                      avatar: <PersonAvatar name={row.who} size="sm" />,
                    }))}
                  />
                )}
              </SectionCard>
            </div>
          </FadeInItem>

          <FadeInItem>
            <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-2">
              <SectionCard
                title="Recent activity"
                description="Workspace actions"
                className="h-full"
                onOpen={() => openDrawer({ type: 'activity' })}
              >
                <DashboardFeed
                  emptyTitle="No recent actions"
                  emptyHint="Approvals and workspace events will appear here."
                  items={feedActivity.map((item, index) => ({
                    id: `${item.who}-${item.when}-${index}`,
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
                    avatar: <PersonAvatar name={item.who} size="sm" />,
                  }))}
                />
              </SectionCard>
              <div className="grid gap-4">
                <CelebrationsCard
                  organizationId={org}
                  onExpand={() => openDrawer({ type: 'celebrations' })}
                />
                <TicketingCard onOpen={() => openDrawer({ type: 'activity' })} />
              </div>
            </div>
          </FadeInItem>
        </FadeIn>
      ) : null}

      <DashboardDrilldownDrawer
        drawer={drawer}
        organizationId={org}
        headcountPoints={dash.headcountPoints}
        attendancePoints={dash.attendancePoints}
        companies={companies}
        payrollPoint={0}
        activity={feedActivity as never}
        queues={hrQueues}
        onClose={() => setDrawer(null)}
      />
    </AdminPage>
    </DashboardRefreshProvider>
  );
}
