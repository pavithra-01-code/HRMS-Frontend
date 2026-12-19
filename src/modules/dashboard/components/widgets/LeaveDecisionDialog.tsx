import { Check, X } from 'lucide-react';
import { useId, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useFormatters } from '@/hooks/ui/useFormatters';

import type { LeaveDecision } from '../../constants/dashboard.constants';
import type { LeaveRequest } from '../../types/dashboard.types';

interface LeaveDecisionDialogProps {
  leave: LeaveRequest | null;
  /** The button that opened the dialog; Reject starts in the comment box. */
  intent: LeaveDecision;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onDecide: (decision: LeaveDecision) => void;
}

/** Review a leave request before approving or rejecting it. */
export function LeaveDecisionDialog({
  leave,
  intent: _intent,
  pending,
  onOpenChange,
  onDecide,
}: LeaveDecisionDialogProps) {
  const format = useFormatters();
  const commentId = useId();
  const [comment, setComment] = useState('');
  const [missingComment, setMissingComment] = useState(false);

  const close = (open: boolean) => {
    if (!open) {
      setComment('');
      setMissingComment(false);
    }
    onOpenChange(open);
  };

  const reject = () => {
    if (!comment.trim()) {
      setMissingComment(true);
      document.getElementById(commentId)?.focus();
      return;
    }
    onDecide('REJECTED');
  };

  const rows: [string, string][] = leave
    ? [
        ['Employee', `${leave.employee.code} · ${leave.employee.designation}`],
        ['Days', String(leave.days)],
        ['From', format.pattern(leave.from, 'EEE, d MMM yyyy')],
        ['To', format.pattern(leave.to, 'EEE, d MMM yyyy')],
        ...(leave.reason ? [['Reason', leave.reason] as [string, string]] : []),
        ...(leave.stage ? [['Approval stage', leave.stage] as [string, string]] : []),
      ]
    : [];

  return (
    <CompactFormSheet
      open={leave !== null}
      onOpenChange={close}
      title={leave?.employee.fullName ?? ''}
      description={leave?.leaveType}
      footer={
        leave ? (
          <div className="grid w-full grid-cols-2 gap-3">
            <Button
              type="button"
              className="h-10"
              disabled={pending}
              onClick={() => onDecide('APPROVED')}
            >
              <Check />
              Approve
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 border-destructive/40 bg-destructive/8 text-destructive hover:bg-destructive/15 hover:text-destructive"
              disabled={pending}
              onClick={reject}
            >
              <X />
              Reject
            </Button>
          </div>
        ) : null
      }
    >
      {leave ? (
        <>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border bg-muted/40 px-3.5 py-3 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="line-clamp-2 font-medium tabular-nums" title={value}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="space-y-1">
            <Label htmlFor={commentId} className="text-xs text-muted-foreground">
              Comment for reject
            </Label>
            <Textarea
              id={commentId}
              value={comment}
              onChange={(event) => {
                setComment(event.target.value);
                if (event.target.value.trim()) setMissingComment(false);
              }}
              placeholder="Visible to the employee"
              rows={2}
              className="min-h-14 resize-none"
              aria-invalid={missingComment}
              aria-describedby={missingComment ? `${commentId}-error` : undefined}
            />
            {missingComment && (
              <p id={`${commentId}-error`} className="text-xs text-destructive">
                Add a comment so the employee knows why.
              </p>
            )}
          </div>
        </>
      ) : null}
    </CompactFormSheet>
  );
}
