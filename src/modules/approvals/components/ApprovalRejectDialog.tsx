import { useId, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export interface ApprovalRejectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  pending?: boolean;
  onConfirm: (reason: string) => void | Promise<void>;
}

/** Reject an approval with a required reason — shared by HR Tasks Inbox and Super Admin Approvals. */
export function ApprovalRejectDialog({
  open,
  onOpenChange,
  title = 'Reject this request?',
  description,
  pending = false,
  onConfirm,
}: ApprovalRejectDialogProps) {
  const reasonId = useId();
  const [reason, setReason] = useState('');
  const [missingReason, setMissingReason] = useState(false);

  function close(next: boolean) {
    if (!next) {
      setReason('');
      setMissingReason(false);
    }
    if (!pending) onOpenChange(next);
  }

  async function submit() {
    const trimmed = reason.trim();
    if (!trimmed) {
      setMissingReason(true);
      document.getElementById(reasonId)?.focus();
      return;
    }
    await onConfirm(trimmed);
    setReason('');
    setMissingReason(false);
  }

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={close}
      title={title}
      description={description}
      footer={
        <>
          <Button type="button" variant="outline" disabled={pending} onClick={() => close(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={() => void submit()}>
            Reject
          </Button>
        </>
      }
    >
      <div className="space-y-1.5">
        <Label htmlFor={reasonId}>Reason for rejection</Label>
        <Textarea
          id={reasonId}
          value={reason}
          onChange={(event) => {
            setReason(event.target.value);
            if (event.target.value.trim()) setMissingReason(false);
          }}
          placeholder="Visible to the employee — e.g. missing receipt, policy limit, incomplete details"
          rows={3}
          aria-invalid={missingReason}
          aria-describedby={missingReason ? `${reasonId}-error` : undefined}
        />
        {missingReason && (
          <p id={`${reasonId}-error`} className="text-xs text-destructive">
            Add a reason so the employee knows why this was rejected.
          </p>
        )}
      </div>
    </CompactFormSheet>
  );
}
