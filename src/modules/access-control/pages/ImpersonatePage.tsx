import { Activity, Download, Eye, Hourglass, Users } from 'lucide-react';
import { useCallback, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/auth/useAuth';
import { usePermission } from '@/hooks/auth/usePermission';
import { useNow } from '@/hooks/common/useNow';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { PERMISSIONS } from '@/permissions/permissions';
import { exportCsv } from '@/utils/export/exportCsv';

import { ActiveSessionBanner } from '../components/impersonation/ActiveSessionBanner';
import { SessionsTable } from '../components/impersonation/SessionsTable';
import { StartSessionCard } from '../components/impersonation/StartSessionCard';
import { UserPicker } from '../components/impersonation/UserPicker';
import { ACCESS_CONTROL_ROUTES } from '../constants/accessControl.constants';
import { SESSION_STATUS_META } from '../constants/impersonation.constants';
import { useEndImpersonation, useImpersonation } from '../hooks/useImpersonation';
import type { ImpersonationSession } from '../types/impersonation.types';
import {
  averageSessionMinutes,
  formatDuration,
  sessionMinutes,
  sessionStatus,
  startedThisMonth,
} from '../utils/impersonation';

/** Statuses and durations in the log refresh at this pace; the banner counts down every second. */
const LOG_REFRESH_MS = 15_000;

/** SA-10: read-only, time-boxed and recorded sessions as another user, with the full log. */
export default function ImpersonatePage() {
  const title = useNavItemLabel(ACCESS_CONTROL_ROUTES.impersonate, 'Impersonate User');
  usePageTitle(title);

  const { user } = useAuth();
  const { can } = usePermission();
  const now = useNow(LOG_REFRESH_MS);
  const query = useImpersonation();
  const end = useEndImpersonation();
  const [targetId, setTargetId] = useState<string>();

  const targets = query.data?.targets ?? [];
  const sessions = query.data?.sessions ?? [];
  const target = targets.find((item) => item.id === targetId);
  const mySession = sessions.find(
    (session) => session.adminId === user?.id && sessionStatus(session, now) === 'ACTIVE',
  );

  const thisMonth = sessions.filter((session) => startedThisMonth(session, now));
  const mine = thisMonth.filter((session) => session.adminId === user?.id).length;
  const activeNow = sessions.filter((session) => sessionStatus(session, now) === 'ACTIVE').length;
  const average = averageSessionMinutes(thisMonth, now);
  const impersonated = new Set(thisMonth.map((session) => session.target.id)).size;
  const ticketed = thisMonth.filter((session) => session.ticketRef).length;

  const onEnd = useCallback((session: ImpersonationSession) => end.mutate(session), [end]);

  const exportSessions = () =>
    exportCsv('impersonation-sessions.csv', sessions, [
      { header: 'Admin', value: (s) => s.adminName },
      { header: 'Viewed as', value: (s) => s.target.fullName },
      { header: 'Role', value: (s) => s.target.roleName },
      { header: 'Reason', value: (s) => s.reason },
      { header: 'Ticket', value: (s) => s.ticketRef },
      { header: 'Started', value: (s) => s.startedAt },
      { header: 'Allowed (minutes)', value: (s) => s.durationMinutes },
      { header: 'Ran (minutes)', value: (s) => sessionMinutes(s, now) },
      { header: 'Status', value: (s) => SESSION_STATUS_META[sessionStatus(s, now)].label },
      { header: 'Actions recorded', value: (s) => s.actionsCount },
    ]);

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="See the product exactly as an employee does to troubleshoot. Sessions are read-only, time-boxed and recorded, and the employee is told."
        actions={
          sessions.length > 0 && (
            <Button variant="outline" onClick={exportSessions}>
              <Download aria-hidden />
              Export log
            </Button>
          )
        }
      />

      {mySession && (
        <ActiveSessionBanner
          key={mySession.id}
          session={mySession}
          ending={end.isPending}
          onEnd={() => end.mutate(mySession)}
        />
      )}

      <StatGrid>
        <KpiCard
          label="Sessions this month"
          value={String(thisMonth.length)}
          icon={Eye}
          tone="primary"
          footnote={`${mine} by you · ${ticketed} linked to a ticket`}
        />
        <KpiCard
          label="Active now"
          value={String(activeNow)}
          icon={Activity}
          tone={activeNow ? 'warning' : 'success'}
          footnote="Expire automatically at the end of their time"
        />
        <KpiCard
          label="Average duration"
          value={average ? formatDuration(average) : '—'}
          icon={Hourglass}
          tone="info"
          footnote="Ended or expired sessions this month"
        />
        <KpiCard
          label="Users impersonated"
          value={String(impersonated)}
          suffix="this month"
          icon={Users}
          tone="violet"
          footnote="Each one notified by email"
        />
      </StatGrid>

      <QueryState query={query} loading={<LoadingState rows={6} />}>
        {(loaded) => (
          <div className="space-y-5">
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]">
              <UserPicker
                targets={loaded.targets}
                selectedId={target?.id}
                onSelect={(item) => setTargetId(item.id)}
              />
              <StartSessionCard
                target={target}
                activeWith={mySession?.target.fullName}
                canStart={can(PERMISSIONS.ACCESS.IMPERSONATE)}
                onStarted={() => setTargetId(undefined)}
              />
            </div>
            <section aria-labelledby="impersonation-log" className="space-y-3">
              <h2 id="impersonation-log" className="text-base font-semibold">
                Session log
              </h2>
              <SessionsTable sessions={loaded.sessions} now={now} onEnd={onEnd} />
            </section>
          </div>
        )}
      </QueryState>
    </PageTransition>
  );
}
