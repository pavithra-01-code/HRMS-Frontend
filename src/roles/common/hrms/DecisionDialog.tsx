import { useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export type DecisionTone = 'success' | 'danger' | 'info';

interface DecisionDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  tone?: DecisionTone;
  requireRemarks?: boolean;
  showEnableWebPunch?: boolean;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (remarks: string, enableWebPunch?: boolean) => void;
}

const CONFIRM_CLASS: Record<DecisionTone, string> = {
  success: '',
  danger: '',
  info: '',
};

export function DecisionDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = 'success',
  requireRemarks = false,
  showEnableWebPunch = false,
  busy = false,
  onClose,
  onSubmit,
}: DecisionDialogProps) {
  const [remarks, setRemarks] = useState('');
  const [enableWebPunch, setEnableWebPunch] = useState(true);

  function submit() {
    if (requireRemarks && !remarks.trim()) return;
    onSubmit(remarks.trim(), showEnableWebPunch ? enableWebPunch : undefined);
  }

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setRemarks('');
          setEnableWebPunch(true);
          onClose();
        }
      }}
      title={title}
      description={description}
      footer={
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={tone === 'danger' ? 'destructive' : 'default'}
            className={CONFIRM_CLASS[tone]}
            disabled={busy || (requireRemarks && !remarks.trim())}
            onClick={submit}
          >
            {busy ? 'Working…' : confirmLabel}
          </Button>
        </>
      }
    >
      {showEnableWebPunch ? (
        <Label className="flex items-start gap-2 font-normal">
          <Checkbox
            checked={enableWebPunch}
            onCheckedChange={(checked) => setEnableWebPunch(checked === true)}
            className="mt-0.5"
          />
          <span>
            <span className="block text-sm">Enable web check-in / check-out</span>
            <span className="block text-xs text-muted-foreground">
              The employee will only see Check in / Check out when this is selected.
            </span>
          </span>
        </Label>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor="decision-remarks">
          {requireRemarks ? 'Remarks' : 'Remarks (optional)'}
          {requireRemarks ? <span className="text-destructive"> *</span> : null}
        </Label>
        <Textarea
          id="decision-remarks"
          rows={3}
          value={remarks}
          onChange={(event) => setRemarks(event.target.value)}
        />
      </div>
    </CompactFormSheet>
  );
}
