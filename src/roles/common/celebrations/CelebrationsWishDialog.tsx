import { useEffect, useState } from 'react';
import { Cake, Gift } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PersonAvatar } from '@/roles/common/PersonAvatar';

import { celebrationLabel, celebrationYearsLabel, dayHeading } from './celebrationCopy';
import type { CelebrationItem } from './celebrationTypes';

export function CelebrationsWishDialog({
  item,
  pending,
  onOpenChange,
  onSend,
}: {
  item: CelebrationItem | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onSend: (message: string) => void;
}) {
  const [message, setMessage] = useState('');

  useEffect(() => {
    setMessage(item?.defaultGreeting ?? '');
  }, [item?.eventId, item?.defaultGreeting]);

  const close = (open: boolean) => {
    if (!open) setMessage('');
    onOpenChange(open);
  };

  return (
    <Dialog open={item !== null} onOpenChange={close}>
      <DialogContent className="sm:max-w-md">
        {item ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {item.kind === 'Birthday' ? <Cake className="size-4" aria-hidden /> : <Gift className="size-4" aria-hidden />}
                Send wishes
              </DialogTitle>
              <DialogDescription>
                {celebrationLabel(item.kind)} · {dayHeading(item.eventDate)} · {celebrationYearsLabel(item)}
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-3 rounded-xl border bg-card/40 px-3 py-3">
              <PersonAvatar
                name={item.employeeName}
                src={item.photoUrl ?? undefined}
                size="lg"
                employeeId={item.employeeId}
                code={item.employeeCode}
                designation={item.designation ?? undefined}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{item.employeeName}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[item.employeeCode, item.designation, item.department].filter(Boolean).join(' · ')}
                </p>
                <StatusBadge
                  className="mt-1.5"
                  label={celebrationLabel(item.kind)}
                  tone={item.kind === 'Birthday' ? 'success' : 'primary'}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="celebration-greeting">Greeting</Label>
              <Textarea
                id="celebration-greeting"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                maxLength={1000}
              />
              <p className="text-xs text-muted-foreground">
                This message is sent to {item.employeeName} only.
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => close(false)}>
                Close
              </Button>
              <Button
                type="button"
                disabled={pending || item.wished || item.isSelf || !message.trim()}
                onClick={() => onSend(message.trim())}
              >
                {item.wished ? 'Already sent' : item.isSelf ? 'Your celebration' : pending ? 'Sending…' : 'Send wishes'}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
