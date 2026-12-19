import { AlertTriangle, CheckCircle2, CircleCheckBig, XCircle } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { PersonCell } from '@/components/common/PersonCell';
import { ProgressBar } from '@/components/common/ProgressBar';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  REJECT_REASON_LABELS,
  REQUEST_STATUS_META,
  REQUEST_STEP_META,
  REQUEST_STEPS,
  REQUEST_TYPE_META,
  REQUESTER_KIND_LABELS,
  SLA_STATE_META,
  STATUTORY_RESPONSE_DAYS,
  type RequestStep,
} from '../constants/privacy.constants';
import { useUpdateRequestSteps } from '../hooks/usePrivacy';
import type { DataRequest } from '../types/privacy.types';
import { allStepsDone, isOpen, requestSla, slaCountdown } from '../utils/privacyRules';

interface DataRequestSheetProps {
  request: DataRequest | null;
  canManage: boolean;
  /** Set when an erasure would touch records that are under legal hold. */
  holdWarning?: string;
  onOpenChange: (open: boolean) => void;
  onComplete: (request: DataRequest) => void;
  onReject: (request: DataRequest) => void;
}

export function DataRequestSheet({
  request,
  canManage,
  holdWarning,
  onOpenChange,
  onComplete,
  onReject,
}: DataRequestSheetProps) {
  const format = useFormatters();
  const updateSteps = useUpdateRequestSteps();
  const editable = request !== null && canManage && isOpen(request);

  const toggle = (step: RequestStep, checked: boolean) => {
    if (!request) return;
    const completedSteps = checked
      ? REQUEST_STEPS.filter((item) => item === step || request.completedSteps.includes(item))
      : request.completedSteps.filter((item) => item !== step);
    updateSteps.mutate({ request, completedSteps });
  };

  const done = request?.completedSteps.length ?? 0;
  const state = request ? requestSla(request) : 'ON_TRACK';

  return (
    <SideSheet
      open={request !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={request && `${REQUEST_TYPE_META[request.type].label} request · ${request.reference}`}
      description={request && REQUEST_TYPE_META[request.type].description}
      header={
        request && (
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge
              tone={REQUEST_STATUS_META[request.status].tone}
              label={REQUEST_STATUS_META[request.status].label}
            />
            <StatusBadge tone={SLA_STATE_META[state].tone} label={slaCountdown(request)} />
          </div>
        )
      }
      footer={
        editable && (
          <>
            <Button variant="outline" onClick={() => onReject(request)}>
              <XCircle aria-hidden />
              Reject
            </Button>
            <Button disabled={!allStepsDone(request)} onClick={() => onComplete(request)}>
              <CircleCheckBig aria-hidden />
              Complete
            </Button>
          </>
        )
      }
    >
      {request && (
        <>
          <div className="rounded-xl border p-4">
            <PersonCell
              name={request.requester.fullName}
              avatarUrl={request.requester.avatarUrl}
              subtitle={`${REQUESTER_KIND_LABELS[request.requester.kind]} · ${request.requester.email}`}
            />
            {request.details && (
              <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-[13px]">“{request.details}”</p>
            )}
          </div>

          <DetailList
            items={[
              { label: 'Received', value: format.date(request.receivedOn) },
              {
                label: `Statutory due date (${STATUTORY_RESPONSE_DAYS} days)`,
                value: format.date(request.dueOn),
              },
              { label: 'Channel', value: request.channel },
              { label: 'Handled by', value: request.assignee },
            ]}
          />

          {holdWarning && isOpen(request) && (
            <p className="flex gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[13px]">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              {holdWarning}
            </p>
          )}

          <SheetSection title={`Processing checklist · ${done} of ${REQUEST_STEPS.length}`}>
            <ProgressBar
              value={(done / REQUEST_STEPS.length) * 100}
              label={`${request.reference} checklist progress`}
              barClassName="bg-success"
            />
            <ul className="divide-y rounded-xl border">
              {REQUEST_STEPS.map((step) => {
                const checked = request.completedSteps.includes(step);
                const id = `${request.id}-${step}`;
                return (
                  <li key={step} className="flex items-start gap-3 p-3">
                    <Checkbox
                      id={id}
                      className="mt-0.5"
                      checked={checked}
                      disabled={!editable || updateSteps.isPending}
                      onCheckedChange={(value) => toggle(step, value === true)}
                    />
                    <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                      <span
                        className={cn(
                          'block text-[13px] font-medium',
                          checked && 'text-muted-foreground line-through',
                        )}
                      >
                        {REQUEST_STEP_META[step].label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {REQUEST_STEP_META[step].description}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            {editable && !allStepsDone(request) && (
              <p className="text-xs text-muted-foreground">
                Complete every step to close the request.
              </p>
            )}
          </SheetSection>

          {!isOpen(request) && (
            <SheetSection title="Outcome">
              <div
                className={cn(
                  'rounded-xl border p-4 text-[13px]',
                  request.status === 'COMPLETED'
                    ? 'border-success/30 bg-success/5'
                    : 'border-border bg-muted/40',
                )}
              >
                <p className="flex items-center gap-1.5 font-medium">
                  {request.status === 'COMPLETED' ? (
                    <CheckCircle2 className="size-4 text-success" aria-hidden />
                  ) : (
                    <XCircle className="size-4 text-muted-foreground" aria-hidden />
                  )}
                  {request.rejectReason
                    ? REJECT_REASON_LABELS[request.rejectReason]
                    : REQUEST_STATUS_META[request.status].label}
                  {request.closedOn && ` · ${format.date(request.closedOn)}`}
                </p>
                {request.resolution && (
                  <p className="mt-1 text-muted-foreground">{request.resolution}</p>
                )}
              </div>
            </SheetSection>
          )}
        </>
      )}
    </SideSheet>
  );
}
