import {
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { AreaChart } from '@/components/charts/AreaChart';
import { BarChart } from '@/components/charts/BarChart';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { DashboardFeed } from '@/components/common/DashboardFeed';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CelebrationsCard } from '@/roles/common/celebrations/CelebrationsCard';
import { LoadingState } from '@/components/feedback/LoadingState';
import { FadeIn, FadeInItem } from '@/components/motion/FadeIn';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/auth/useAuth';
import { DashboardRefreshProvider } from '@/roles/common/DashboardRefresh';
import { DashboardStat } from '@/roles/common/DashboardStat';
import { greeting, monthLines } from '@/roles/common/dashboardKit';
import { useTeamQueues } from '@/roles/common/hrms/teamQueue';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { useWorkspaceDashboard, WORKFORCE_TREND_SERIES } from '@/roles/common/workspaceDashboard';
import { DashboardDrilldownDrawer, type DashboardDrawerState } from '@/roles/super-admin/home/drawers';
import type { DashboardQueueItem } from '@/roles/super-admin/home/drawers/types';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { ManagerScreen } from '../components/ManagerScreen';
import { SectionCard } from '../components/SectionCard';

/** M-1 · Department Dashboard. Live workspace charts for the Manager role. */
export default function DepartmentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const first = user?.fullName.split(' ')[0] ?? 'there';
  const dash = useWorkspaceDashboard();
  const queues = useTeamQueues();
  const [drawer, setDrawer] = useState<DashboardDrawerState | null>(null);
  const openDrawer = (next: DashboardDrawerState) => setDrawer(next);
  const kpis = dash.kpis;
  const present = kpis?.attendanceToday ?? 0;
  const onLeave = kpis?.onLeaveToday ?? 0;
  const active = kpis?.activeEmployees ?? kpis?.totalEmployees ?? 0;
  const pendingLeave = kpis?.pendingLeaveRequests ?? dash.pending?.pendingLeaveRequests ?? 0;
  const pendingRows = queues.rows.filter((row) => row.status === 'Pending').slice(0, 6);
  const activity = (dash.pending?.recentActions ?? []).slice(0, 6);
  const queueItems = useMemo<DashboardQueueItem[]>(
    () => [
      {
        label: 'Leave · pending',
        count: String(pendingLeave),
        tone: 'warning',
        to: '/inbox',
      },
      {
        label: 'Inbox items',
        count: String(pendingRows.length),
        tone: 'primary',
        to: '/inbox',
      },
    ],
    [pendingLeave, pendingRows.length],
  );

  return (
    <DashboardRefreshProvider onRefresh={dash.refresh}>
    <ManagerScreen
      title={`${greeting()}, ${first}`}
      documentTitle="Department Dashboard"
      description={
        dash.loading
          ? 'Loading your department workspace…'
          : `${dash.workspace?.subtitle ?? dash.workspace?.scopeLabel ?? 'Department workspace'} — ${active} active, ${pendingLeave} leave requests waiting.`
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
                footnote="People in your scope"
                icon={Users}
                onClick={() => openDrawer({ type: 'employees' })}
                {...monthLines(dash.lastHead, dash.prevHead, Math.max(1, Math.round(dash.lastHead * 0.02)))}
              />
              <DashboardStat
                label="Present today"
                value={String(present)}
                footnote={active ? `${Math.round((present / Math.max(active, 1)) * 100)}% of team` : 'Checked in'}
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
                value={String(pendingLeave)}
                footnote="Leave waiting on you"
                icon={ClipboardList}
                tone="violet"
                onClick={() => openDrawer({ type: 'pending-leave' })}
                {...monthLines(pendingLeave, pendingLeave, 0.5)}
              />
            </div>
          </FadeInItem>

          <FadeInItem>
            <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <SectionCard
                title="Department headcount"
                description={`${dash.joined} joined · ${dash.exited} exited`}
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
                  onSliceClick={(slice) =>
                    openDrawer({ type: 'status-mix', focus: slice.key })
                  }
                />
              </SectionCard>
            </div>
          </FadeInItem>

          <FadeInItem>
            <div className="grid min-w-0 gap-4 xl:grid-cols-2">
              <SectionCard
                title="Team attendance"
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
                  onSliceClick={(slice) =>
                    openDrawer({ type: 'leave-mix', focus: slice.key })
                  }
                />
              </SectionCard>
            </div>
          </FadeInItem>

          <FadeInItem>
            <div className="grid min-w-0 items-stretch gap-4 xl:grid-cols-2">
              <SectionCard
                title="Approvals inbox"
                description={`${pendingRows.length} waiting`}
                className="h-full"
                onOpen={() => openDrawer({ type: 'queues' })}
                action={
                  <Button type="button" variant="ghost" size="sm" onClick={() => navigate('/inbox')}>
                    Open inbox
                  </Button>
                }
              >
                {queues.loading ? (
                  <LoadingState variant="spinner" />
                ) : (
                  <DashboardFeed
                    emptyTitle="Nothing is waiting on you"
                    emptyHint="New leave and attendance requests will show here."
                    actionLabel="Review"
                    filters={[
                      { id: 'all', label: 'All', match: () => true },
                      { id: 'leave', label: 'Leave', match: (item) => item.badge === 'Leave' },
                      {
                        id: 'attendance',
                        label: 'Attendance',
                        match: (item) => item.badge === 'Attendance',
                      },
                    ]}
                    items={pendingRows.map((row) => ({
                      id: `${row.kind}-${row.id}`,
                      title: row.who,
                      subtitle: row.detail,
                      badge: row.kind,
                      badgeTone: 'warning',
                      href: '/inbox',
                      avatar: <PersonAvatar name={row.who} size="sm" />,
                    }))}
                  />
                )}
              </SectionCard>
              <SectionCard
                title="Recent activity"
                description="Workspace actions"
                className="h-full"
                onOpen={() => openDrawer({ type: 'activity' })}
              >
                <DashboardFeed
                  emptyTitle="No recent actions"
                  emptyHint="Approvals and workspace events will appear here."
                  items={activity.map((item) => ({
                    id: `${item.entityId}-${item.requestedDate}`,
                    title: item.requestedBy || 'System',
                    subtitle: item.description || `${item.actionType} · ${item.module}`,
                    meta: item.requestedDate
                      ? new Date(item.requestedDate).toLocaleString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : undefined,
                    onClick: () => openDrawer({ type: 'activity' }),
                    avatar: <PersonAvatar name={item.requestedBy || 'System'} size="sm" />,
                  }))}
                />
              </SectionCard>
            </div>
          </FadeInItem>

          <FadeInItem>
            <CelebrationsCard onExpand={() => openDrawer({ type: 'celebrations' })} />
          </FadeInItem>
        </FadeIn>
      ) : null}

      <DashboardDrilldownDrawer
        drawer={drawer}
        headcountPoints={dash.headcountPoints}
        attendancePoints={dash.attendancePoints}
        companies={[]}
        payrollPoint={0}
        activity={activity.map((item) => ({
          who: item.requestedBy || 'System',
          what: item.description || `${item.actionType} · ${item.module}`,
          when: item.requestedDate,
        }))}
        queues={queueItems}
        onClose={() => setDrawer(null)}
      />
    </ManagerScreen>
    </DashboardRefreshProvider>
  );
}
