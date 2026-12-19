import { CalendarPlus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { LoadingState } from '@/components/feedback/LoadingState';
import { FadeIn, FadeInItem } from '@/components/motion/FadeIn';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n/useTranslate';
import { CelebrationsCard } from '@/roles/common/celebrations/CelebrationsCard';
import { DashboardRefreshProvider } from '@/roles/common/DashboardRefresh';
import { greeting } from '@/roles/common/dashboardKit';
import { PersonAvatar } from '@/roles/common/PersonAvatar';

import { MemberScreen } from '../components/MemberScreen';

import { MemberAttendanceCalendarCard } from './MemberAttendanceCalendarCard';
import {
  MemberDrilldownDrawer,
  type MemberDrawerState,
} from './MemberDrilldownDrawer';
import { MemberInsightCharts, MemberInsightLists } from './MemberInsightsRow';
import { MemberSnapshotStrip } from './MemberSnapshotStrip';
import { MemberTasksTable } from './MemberTasksTable';
import { MemberTodayCard } from './MemberTodayCard';
import { MEMBER_HOME_ROUTES } from './memberDashboard.utils';
import { useMemberDashboard } from './useMemberDashboard';

/** Employee home: punch, requests, time and pay in one workspace. */
export default function MemberHome() {
  const dash = useMemberDashboard();
  const t = useT();
  const now = new Date();
  const [drawer, setDrawer] = useState<MemberDrawerState | null>(null);

  if (dash.profileQuery.isLoading || dash.boardQuery.isLoading) {
    return (
      <MemberScreen documentTitle="Dashboard" title="Dashboard" description="Loading your workspace…">
        <LoadingState variant="page" />
      </MemberScreen>
    );
  }

  if (!dash.headline.linked) {
    return (
      <MemberScreen
        documentTitle="Dashboard"
        title="Dashboard"
        description="Your employee self-service access has not been configured yet. Please contact your administrator."
      >
        <p className="text-sm text-muted-foreground">
          {t('Once HR links your employee profile, attendance, leave and payslips will appear here.')}
        </p>
      </MemberScreen>
    );
  }

  const meta = [dash.headline.designation, dash.headline.department, dash.headline.employeeCode]
    .filter(Boolean)
    .join(' · ');

  const waiting = dash.tasks.filter((task) => /pend|review|submit/i.test(task.status)).length;

  return (
    <DashboardRefreshProvider onRefresh={dash.refresh}>
    <MemberScreen
      documentTitle="Dashboard"
      title={`${greeting(now)}, ${dash.headline.firstName}`}
      titleAdornment={
        <PersonAvatar
          name={dash.headline.name}
          src={dash.headline.photoUrl}
          size="md"
          previewable={false}
          className="size-9"
        />
      }
      description={meta || 'Your day, requests and pay.'}
      actions={
        <Button type="button" asChild>
          <Link to={MEMBER_HOME_ROUTES.leave}>
            <CalendarPlus aria-hidden />
            {t('Apply leave')}
          </Link>
        </Button>
      }
    >
      <FadeIn stagger className="space-y-3">
        <FadeInItem>
          <MemberTodayCard
            board={dash.board}
            today={dash.today}
            holiday={dash.holiday}
            announcement={dash.announcement}
            onOpen={() => setDrawer({ type: 'attendance-calendar' })}
          />
        </FadeInItem>
        <FadeInItem>
          <MemberSnapshotStrip
            leaveDays={dash.leaveTotal}
            waiting={waiting}
            present={dash.attendance.present}
            working={dash.attendance.working}
            onOpenLeave={() => setDrawer({ type: 'leave-balance' })}
            onOpenWaiting={() => setDrawer({ type: 'tasks' })}
            onOpenAttendance={() => setDrawer({ type: 'attendance-calendar' })}
          />
        </FadeInItem>
        <FadeInItem>
          <div className="grid items-stretch gap-3 xl:grid-cols-2">
            <MemberTasksTable
              tasks={dash.tasks}
              onOpen={() => setDrawer({ type: 'tasks' })}
            />
            <CelebrationsCard
              className="h-full"
              onExpand={() => setDrawer({ type: 'celebrations' })}
            />
          </div>
        </FadeInItem>
        <FadeInItem>
          <div className="grid items-stretch gap-3 xl:grid-cols-2">
            <MemberAttendanceCalendarCard
              onOpen={(focus) => setDrawer({ type: 'attendance-calendar', focus })}
            />
            <MemberInsightCharts
              hours={dash.hours}
              leaveTypes={dash.leaveTypes}
              onOpenHours={(focus) => setDrawer({ type: 'hours', focus })}
              onOpenLeave={(focus) => setDrawer({ type: 'leave-balance', focus })}
            />
          </div>
        </FadeInItem>
        <FadeInItem>
          <MemberInsightLists
            slip={dash.slip}
            events={dash.events}
            onOpenPayslip={() => setDrawer({ type: 'payslip' })}
            onOpenEvents={(focus) => setDrawer({ type: 'events', focus })}
          />
        </FadeInItem>
      </FadeIn>

      <MemberDrilldownDrawer
        drawer={drawer}
        leaveTypes={dash.leaveTypes}
        hours={dash.hours}
        tasks={dash.tasks}
        slip={dash.slip}
        events={dash.events}
        onClose={() => setDrawer(null)}
      />
    </MemberScreen>
    </DashboardRefreshProvider>
  );
}
