import { CalendarDays, CircleCheck, ClipboardList, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { BarChart } from '@/components/charts/BarChart';
import { PieBreakdown } from '@/components/charts/PieBreakdown';
import { DashboardFeed } from '@/components/common/DashboardFeed';
import { LoadingState } from '@/components/feedback/LoadingState';
import { FadeIn, FadeInItem } from '@/components/motion/FadeIn';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/auth/useAuth';
import { addDaysIso, localTodayIso } from '@/modules/team-attendance/utils/dates';
import { CelebrationsCard } from '@/roles/common/celebrations/CelebrationsCard';
import { DashboardRefreshProvider } from '@/roles/common/DashboardRefresh';
import { DashboardStat } from '@/roles/common/DashboardStat';
import { greeting, monthLines } from '@/roles/common/dashboardKit';
import { useTeamQueueDecision, useTeamQueues } from '@/roles/common/hrms/teamQueue';
import { PersonAvatar } from '@/roles/common/PersonAvatar';
import { useWorkspaceDashboard } from '@/roles/common/workspaceDashboard';
import { DashboardDrilldownDrawer, type DashboardDrawerState } from '@/roles/super-admin/home/drawers';
import type { DashboardQueueItem } from '@/roles/super-admin/home/drawers/types';
import { getErrorMessage } from '@/services/api/apiErrorHandler';

import { SectionCard } from '../components/SectionCard';
import { TeamLeadScreen } from '../components/TeamLeadScreen';

import { TeamLeadHomeAttendanceCard } from './TeamLeadHomeAttendanceCard';
import { TeamLeadHomeScheduleCard } from './TeamLeadHomeScheduleCard';

/** TL-1 · Team Today — live attendance, leave mix and approval queue. */
export default function TeamToday() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const first = user?.fullName.split(' ')[0] ?? 'there';
  const dash = useWorkspaceDashboard();
  const queues = useTeamQueues();
  const decide = useTeamQueueDecision();
  const [drawer, setDrawer] = useState<DashboardDrawerState | null>(null);
  const openDrawer = (next: DashboardDrawerState) => setDrawer(next);
  const kpis = dash.kpis;
  const present = kpis?.attendanceToday ?? 0;
  const onLeave = kpis?.onLeaveToday ?? 0;
  const active = kpis?.activeEmployees ?? kpis?.totalEmployees ?? 0;
  const pendingLeave = kpis?.pendingLeaveRequests ?? dash.pending?.pendingLeaveRequests ?? 0;
  const pendingRows = queues.rows.filter((row) => row.canApprove).slice(0, 6);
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
        label: 'Approvals in inbox',
        count: String(pendingRows.length),
        tone: 'primary',
        to: '/inbox',
      },
    ],
    [pendingLeave, pendingRows.length],
  );

  return (
    <DashboardRefreshProvider onRefresh={dash.refresh}>
    <TeamLeadScreen
      title={`${greeting()}, ${first}`}
      documentTitle="Team Today"
      description={
        dash.loading
          ? 'Loading your team workspace…'
          : `${dash.workspace?.subtitle ?? 'Team workspace'} — ${present} present, ${pendingRows.length} requests need you.`
      }
      actions={
        <Button type="button" onClick={() => navigate('/inbox')}>
          Open inbox
        </Button>
      }
    >
      {dash.loading ? <LoadingState variant="page" /> : null}
      {dash.error ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(dash.error)}
        </p>
      ) : null}

      {!dash.loading ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px] xl:items-start">
          <FadeIn stagger className="min-w-0 space-y-4">
            <FadeInItem>
              <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-4">
                <DashboardStat
                  label="Team size"
                  value={String(active || '—')}
                  footnote="Active people in scope"
                  icon={Users}
                  onClick={() => openDrawer({ type: 'employees' })}
                  {...monthLines(dash.lastHead, dash.prevHead, 1)}
                />
                <DashboardStat
                  label="Checked in"
                  value={`${present} / ${active || '—'}`}
                  footnote="Present today"
                  icon={CircleCheck}
                  tone="success"
                  onClick={() => openDrawer({ type: 'present' })}
                  {...monthLines(present, Math.max(0, present - 1), 1)}
                />
                <DashboardStat
                  label="On leave"
                  value={String(onLeave)}
                  footnote="Approved for today"
                  icon={CalendarDays}
                  tone="info"
                  onClick={() => openDrawer({ type: 'status-mix', focus: 'leave' })}
                  {...monthLines(onLeave, Math.max(0, onLeave - 1), 0.6)}
                />
                <DashboardStat
                  label="Pending approvals"
                  value={String(pendingLeave)}
                  footnote="Your queue"
                  icon={ClipboardList}
                  tone="violet"
                  onClick={() => openDrawer({ type: 'pending-leave' })}
                  {...monthLines(pendingLeave, pendingLeave, 0.5)}
                />
              </div>
            </FadeInItem>

            <FadeInItem>
              <div className="grid min-w-0 gap-4 xl:grid-cols-2">
                <SectionCard
                  title="Today's status"
                  description={`${active} people`}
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
              <SectionCard
                title="Approvals"
                description={`${pendingRows.length} pending · decide in one tap`}
                onOpen={() => openDrawer({ type: 'queues' })}
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-[13px]"
                    onClick={() => navigate('/inbox')}
                  >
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
                      badgeTone: 'primary',
                      avatar: <PersonAvatar name={row.who} size="sm" />,
                      trailing: (
                        <div className="flex shrink-0 gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={decide.isPending}
                            onClick={() => decide.mutate({ row, approve: false })}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            disabled={decide.isPending}
                            onClick={() => decide.mutate({ row, approve: true })}
                          >
                            Approve
                          </Button>
                        </div>
                      ),
                    }))}
                  />
                )}
              </SectionCard>
            </FadeInItem>

            <FadeInItem>
              <CelebrationsCard onExpand={() => openDrawer({ type: 'celebrations' })} />
            </FadeInItem>

            <FadeInItem>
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
                    height={240}
                    series={[
                      { key: 'present', label: 'Present', color: 'var(--success)' },
                      { key: 'leave', label: 'On leave', color: 'var(--warning)' },
                      { key: 'absent', label: 'Absent', color: 'var(--destructive)' },
                    ]}
                    onBarClick={(row, seriesKey) => {
                      const index = dash.attendance.findIndex((item) => item.day === row.day);
                      const date =
                        index >= 0
                          ? addDaysIso(localTodayIso(), -(dash.attendance.length - 1 - index))
                          : String(row.day);
                      openDrawer({
                        type: 'attendance',
                        focus: `${date}|${seriesKey}`,
                      });
                    }}
                  />
                )}
              </SectionCard>
            </FadeInItem>
          </FadeIn>

          <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
            <TeamLeadHomeAttendanceCard onOpen={() => openDrawer({ type: 'attendance' })} />
            <TeamLeadHomeScheduleCard onOpen={() => openDrawer({ type: 'attendance' })} />
          </aside>
        </div>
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
    </TeamLeadScreen>
    </DashboardRefreshProvider>
  );
}
