import { Loader2 } from 'lucide-react';
import { useState } from 'react';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { notify } from '@/services/notification/toast.service';

import { PROBATION_EXTENSION_MONTHS } from '../../constants/lifecycle.constants';

interface ExtendProbationDialogProps {
  fullName?: string;
  designation?: string;
  probationEndsOn?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExtend: (months: number, comment: string) => Promise<unknown>;
}

export function ExtendProbationDialog({
  fullName,
  designation,
  probationEndsOn,
  open,
  onOpenChange,
  onExtend,
}: ExtendProbationDialogProps) {
  const format = useFormatters();
  const [months, setMonths] = useState<string>(String(PROBATION_EXTENSION_MONTHS[0]));
  const [comment, setComment] = useState('');
  const [pending, setPending] = useState(false);

  async function handleExtend() {
    if (!comment.trim()) {
      notify.warning('Add feedback before extending probation');
      return;
    }
    setPending(true);
    try {
      await onExtend(Number(months), comment.trim());
      setComment('');
      onOpenChange(false);
    } catch {
      // The mutation reports the error; keep the dialog open to retry.
    } finally {
      setPending(false);
    }
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={(next) => !pending && onOpenChange(next)}
      title="Extend probation"
      description={`How much longer should ${fullName ?? 'this employee'} stay on probation?`}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          <Button onClick={handleExtend} disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            Extend probation
          </Button>
        </>
      }
    >
      {(designation || probationEndsOn) && (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          {designation && (
            <div>
              <dt className="text-xs text-muted-foreground">Role</dt>
              <dd>{designation}</dd>
            </div>
          )}
          {probationEndsOn && (
            <div>
              <dt className="text-xs text-muted-foreground">Current end date</dt>
              <dd>{format.date(probationEndsOn)}</dd>
            </div>
          )}
        </dl>
      )}
      <RadioGroup value={months} onValueChange={setMonths} className="grid-cols-3">
        {PROBATION_EXTENSION_MONTHS.map((option) => (
          <Label
            key={option}
            className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5"
          >
            <RadioGroupItem value={String(option)} />
            {option} month{option === 1 ? '' : 's'}
          </Label>
        ))}
      </RadioGroup>
      <div className="space-y-2">
        <Label htmlFor="probation-feedback">Feedback</Label>
        <Textarea
          id="probation-feedback"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="What should change during the extension?"
          required
        />
      </div>
    </FormDialog>
  );
}
