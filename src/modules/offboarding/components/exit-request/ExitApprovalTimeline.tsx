import { formatDay } from '@/roles/common/hrms/statusLabel';
import type { ExitHistory } from '@/services/hrms/workspace';
import { cn } from '@/utils/cn';

type Props = {
  caseNumber?: string | null;
  status?: string | null;
  history: ExitHistory[];
};

function labelFor(action: string) {
  switch (action) {
    case 'Submitted':
    case 'Resubmitted':
      return 'Request submitted';
    case 'ManagerApproved':
      return 'Manager approved';
    case 'ManagerRejected':
      return 'Manager rejected';
    case 'HrApproved':
      return 'HR approved';
    case 'HrRejected':
      return 'HR rejected';
    case 'ClarificationRequested':
      return 'Clarification requested';
    default:
      return action.replace(/([a-z])([A-Z])/g, '$1 $2');
  }
}

/** Employee-facing approval timeline from OffboardingHistory. */
export function ExitApprovalTimeline({ caseNumber, status, history }: Props) {
  if (!caseNumber && history.length === 0) return null;

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold">Request status &amp; timeline</p>
        {caseNumber ? <p className="text-xs text-muted-foreground">Case {caseNumber}</p> : null}
      </div>
      {status ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Current status: <span className="font-medium text-foreground">{status}</span>
        </p>
      ) : null}
      {history.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Submit your request to start the approval timeline.</p>
      ) : (
        <ol className="mt-3 space-y-3">
          {history.map((item, index) => (
            <li key={`${item.action}-${item.createdDate}-${index}`} className="flex gap-3">
              <span
                className={cn(
                  'mt-1 size-2.5 shrink-0 rounded-full',
                  index === history.length - 1 ? 'bg-primary' : 'bg-muted-foreground/40',
                )}
                aria-hidden
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">{labelFor(item.action)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDay(item.createdDate.slice(0, 10))}
                  {item.toStatus ? ` · ${item.toStatus}` : ''}
                </p>
                {item.remarks ? <p className="mt-1 text-xs text-muted-foreground">{item.remarks}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
