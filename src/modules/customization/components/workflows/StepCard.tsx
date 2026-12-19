import {
  ArrowDown,
  ArrowUp,
  Building2,
  Filter,
  Landmark,
  Pencil,
  ShieldCheck,
  Timer,
  Trash2,
  TriangleAlert,
  UserRound,
  UserRoundCog,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import { APPROVER_TYPE_LABELS, type ApproverType } from '../../constants/workflows.constants';
import type { WorkflowStep } from '../../types/workflows.types';
import { approverLabel, describeCondition, formatHours } from '../../utils/workflows';

const APPROVER_ICONS: Record<ApproverType, LucideIcon> = {
  REPORTING_MANAGER: UserRound,
  DEPARTMENT_HEAD: Building2,
  HR_ADMIN: ShieldCheck,
  SPECIFIC_ROLE: UserRoundCog,
  FINANCE: Landmark,
};

const CHIP = 'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium';

interface StepCardProps {
  step: WorkflowStep;
  index: number;
  count: number;
  issues: readonly string[];
  editable: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}

export function StepCard({
  step,
  index,
  count,
  issues,
  editable,
  onEdit,
  onRemove,
  onMove,
}: StepCardProps) {
  const format = useFormatters();
  const Icon = APPROVER_ICONS[step.approverType];
  const label = approverLabel(step);

  return (
    <div
      className={cn(
        'w-full rounded-xl border bg-card p-3 shadow-xs sm:p-4',
        issues.length > 0 && 'border-destructive/60',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="relative flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-[18px]" aria-hidden />
          <span className="absolute -top-1.5 -left-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
            {index + 1}
          </span>
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="text-sm font-semibold">{label}</p>
            <p className="text-xs text-muted-foreground">
              {step.approverType === 'SPECIFIC_ROLE' ? 'Specific role' : 'Approver'} · step{' '}
              {index + 1} of {count}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <span className={cn(CHIP, 'bg-muted text-foreground')}>
              <Timer className="size-3" aria-hidden />
              SLA {formatHours(step.slaHours)}
            </span>
            {step.escalateTo && step.escalateAfterHours !== undefined && (
              <span className={cn(CHIP, 'bg-warning/15 text-warning')}>
                <TriangleAlert className="size-3" aria-hidden />
                Escalate after {formatHours(step.escalateAfterHours)} to{' '}
                {APPROVER_TYPE_LABELS[step.escalateTo]}
              </span>
            )}
            {step.condition && (
              <span className={cn(CHIP, 'bg-info/12 text-info')}>
                <Filter className="size-3" aria-hidden />
                Only if {describeCondition(step.condition, format.currency)}
              </span>
            )}
          </div>
          {issues.length > 0 && (
            <ul className="space-y-0.5">
              {issues.map((issue) => (
                <li key={issue} className="text-xs font-medium text-destructive">
                  {issue}
                </li>
              ))}
            </ul>
          )}
        </div>
        {editable && (
          <div className="flex shrink-0 flex-col gap-0.5 sm:flex-row">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Move ${label} up`}
              disabled={index === 0}
              onClick={() => onMove(-1)}
            >
              <ArrowUp aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Move ${label} down`}
              disabled={index === count - 1}
              onClick={() => onMove(1)}
            >
              <ArrowDown aria-hidden />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${label}`} onClick={onEdit}>
              <Pencil aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${label}`}
              className="text-destructive hover:text-destructive"
              onClick={onRemove}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
