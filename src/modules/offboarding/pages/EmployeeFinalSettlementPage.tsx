import { useQuery } from '@tanstack/react-query';

import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { PageTransition } from '@/components/motion/PageTransition';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { useEssExitCase, useEssExitContext } from '@/modules/ess/hooks/useEssExit';
import { exitGlass } from '@/modules/offboarding/components/exit-request/exitGlass';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { growthApi, workspaceKeys } from '@/services/hrms/workspace';
import { cn } from '@/utils/cn';

/** Final Settlement — employee read-only view when authorized/available. */
export function EmployeeFinalSettlementPage() {
  usePageTitle('Final Settlement');
  const context = useEssExitContext();
  const open = context.data?.hasOpenExit === true;
  const exitCase = useEssExitCase(open || context.data?.available === true);
  const settlement = useQuery({
    queryKey: [...workspaceKeys.exit, 'settlement'] as const,
    queryFn: growthApi.myExitSettlement,
    enabled: Boolean(context.data?.available),
  });

  if (context.isLoading || exitCase.isLoading || settlement.isLoading) {
    return <LoadingState variant="page" />;
  }
  if (settlement.isError) {
    return <PageNotice tone="danger">{getErrorMessage(settlement.error)}</PageNotice>;
  }

  const data = settlement.data;
  if (!data?.available) {
    return (
      <PageTransition>
        <PageNotice>
          {data?.message ||
            'Final settlement is not available yet. It will appear here when HR publishes it.'}
        </PageNotice>
      </PageTransition>
    );
  }

  const money = (value?: number | null) =>
    value == null
      ? '—'
      : value.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

  return (
    <PageTransition className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Final Settlement</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Read-only settlement summary for your exit case.
        </p>
      </div>

      <section className={cn(exitGlass, 'grid gap-3 p-5 text-sm sm:grid-cols-2')}>
        <div>
          <p className="text-muted-foreground">Settlement status</p>
          <p className="font-medium">{data.settlementStatus || '—'}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Payment status</p>
          <p className="font-medium">{data.paymentStatus || '—'}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Gross / salary settlement</p>
          <p className="font-medium">{money(data.grossAmount)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Approved deductions</p>
          <p className="font-medium">{money(data.deductionAmount)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Final settlement amount</p>
          <p className="font-medium">{money(data.netAmount)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Payment date</p>
          <p className="font-medium">{data.paymentDate || '—'}</p>
        </div>
      </section>

      {data.canAcknowledge ? (
        <PageNotice>Settlement acknowledgment will be enabled when HR opens that step.</PageNotice>
      ) : (
        <PageNotice>
          Exit acknowledgment is not open yet. Documents remain available under My Exit Documents when
          published.
        </PageNotice>
      )}
    </PageTransition>
  );
}
