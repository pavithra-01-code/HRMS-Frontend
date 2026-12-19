import { ArrowRight, Check, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { ChartCard } from '@/components/charts/ChartCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { toneFor } from '@/components/common/tones';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { DASHBOARD_LINKS, type LeaveDecision } from '../../constants/dashboard.constants';
import { useLeaveDecision, useOrganisationOverview } from '../../hooks/useDashboardData';
import type { LeaveRequest } from '../../types/dashboard.types';
import { LeaveDecisionDialog } from './LeaveDecisionDialog';

export default function LeaveRequestsWidget() {
  const overview = useOrganisationOverview();
  const decide = useLeaveDecision();
  const format = useFormatters();
  const pending = overview.data?.leaveRequests.length;
  const [reviewing, setReviewing] = useState<{
    leave: LeaveRequest;
    intent: LeaveDecision;
  } | null>(null);

  const review = (leave: LeaveRequest, intent: LeaveDecision) => setReviewing({ leave, intent });

  return (
    <ChartCard
      title="Leave Requests"
      action={
        pending !== undefined &&
        pending > 0 && <StatusBadge tone="danger" dot={false} label={`${pending} pending`} />
      }
    >
      <QueryState
        query={overview}
        loading={<LoadingState rows={3} />}
        isEmpty={(data) => data.leaveRequests.length === 0}
        empty={
          <EmptyState
            title="All caught up"
            description="No leave requests waiting."
            className="my-auto"
          />
        }
      >
        {({ leaveRequests }) => (
          <div className="@container flex flex-1 flex-col gap-3">
            <ul className="space-y-2">
              {leaveRequests.map((leave) => {
                const deciding = decide.isPending && decide.variables.id === leave.id;
                const days = `${leave.days} ${leave.days === 1 ? 'day' : 'days'}`;
                const dates = `${format.pattern(leave.from, 'd MMM')} – ${format.pattern(leave.to, 'd MMM')}`;
                return (
                  <li
                    key={leave.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border bg-card/40 px-3 py-2.5"
                  >
                    <PreviewableEmployeeAvatar
                      name={leave.employee.fullName}
                      src={leave.employee.avatarUrl}
                      className="size-10 shrink-0"
                      employee={leave.employee}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-sm font-semibold">{leave.employee.fullName}</p>
                      <div className="flex min-w-0 items-center gap-2">
                        <StatusBadge
                          tone={toneFor(leave.leaveType)}
                          label={leave.leaveType}
                          className="h-5 shrink-0 px-2 text-[11px]"
                        />
                        <span className="truncate text-xs text-muted-foreground">
                          {leave.employee.designation}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-muted-foreground">
                        {dates} · {days}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <Button
                        size="icon-sm"
                        disabled={deciding}
                        title="Approve"
                        aria-label={`Approve leave for ${leave.employee.fullName}`}
                        onClick={() => review(leave, 'APPROVED')}
                      >
                        <Check />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive dark:border-destructive/50"
                        disabled={deciding}
                        title="Reject"
                        aria-label={`Reject leave for ${leave.employee.fullName}`}
                        onClick={() => review(leave, 'REJECTED')}
                      >
                        <X />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Button asChild variant="link" size="sm" className="mt-auto w-full font-semibold">
              <Link to={DASHBOARD_LINKS.approvals}>
                View all {leaveRequests.length} requests <ArrowRight />
              </Link>
            </Button>
          </div>
        )}
      </QueryState>
      <LeaveDecisionDialog
        leave={reviewing?.leave ?? null}
        intent={reviewing?.intent ?? 'APPROVED'}
        pending={decide.isPending}
        onOpenChange={(open) => !open && setReviewing(null)}
        onDecide={(decision) => {
          if (!reviewing) return;
          decide.mutate(
            { id: reviewing.leave.id, decision },
            { onSuccess: () => setReviewing(null) },
          );
        }}
      />
    </ChartCard>
  );
}
