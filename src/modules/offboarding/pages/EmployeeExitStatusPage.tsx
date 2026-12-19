import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useEssExitCase, useEssExitContext } from '@/modules/ess/hooks/useEssExit';
import { ExitEmployeeCard } from '@/modules/offboarding/components/exit-request/ExitEmployeeCard';
import { ExitRequestStepper } from '@/modules/offboarding/components/exit-request/ExitRequestStepper';
import { ParallelApprovalPanel } from '@/modules/offboarding/components/exit-request/ParallelApprovalPanel';
import { exitGlass } from '@/modules/offboarding/components/exit-request/exitGlass';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

function formatShortDate(iso?: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso.slice(0, 10)).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

/** My Exit Status — parallel approval progress for the employee. */
export function EmployeeExitStatusPage() {
  usePageTitle('My Exit Status');
  const context = useEssExitContext();
  const open = context.data?.hasOpenExit === true;
  const exitCase = useEssExitCase(open || context.data?.available === true);
  const row = exitCase.data;
  const noticeDays = row?.noticePeriodDays ?? context.data?.defaultNoticeDays ?? 30;

  if (context.isLoading || exitCase.isLoading) return <LoadingState variant="page" />;
  if (context.isError) return <PageNotice tone="danger">{getErrorMessage(context.error)}</PageNotice>;
  if (!row) {
    return (
      <PageTransition>
        <PageNotice>No exit application found. Submit a resignation from Request Exit first.</PageNotice>
      </PageTransition>
    );
  }

  return (
    <PageTransition className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">My Exit Status</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track the progress of your exit request, approvals, clearance, and final settlement.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          {context.data ? (
            <ExitEmployeeCard context={context.data} noticeDays={noticeDays} />
          ) : null}

          <section className={cn(exitGlass, 'space-y-3 p-5')}>
            <h2 className="text-base font-semibold">Application details</h2>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Case number</dt>
                <dd className="font-medium">{row.caseNumber}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Separation type</dt>
                <dd className="font-medium">{row.separationType}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Proposed LWD</dt>
                <dd className="font-medium">{formatShortDate(row.proposedLastWorkingDate)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Notice / resignation date</dt>
                <dd className="font-medium">{formatShortDate(row.resignationDate)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Reason for leaving</dt>
                <dd className="font-medium">{row.reason || '—'}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Overall status</dt>
                <dd className="font-medium">{row.status}</dd>
              </div>
            </dl>
          </section>

          <ParallelApprovalPanel summary={row.parallelApprovals} />
        </div>

        <ExitRequestStepper
          status={row.status}
          history={row.history}
          nextAction={row.nextAction}
          confirmedLwd={formatShortDate(row.confirmedLastWorkingDate)}
          helpEmail={context.data?.helpEmail}
          helpPhone={context.data?.helpPhone}
          parallelApprovals={row.parallelApprovals}
        />
      </div>
    </PageTransition>
  );
}
