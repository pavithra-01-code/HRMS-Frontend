import { BellRing, Check, Circle, Eye, X } from 'lucide-react';

import { DetailList } from '@/components/common/DetailList';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PreviewableEmployeeAvatar } from '@/modules/employee/components/PreviewableEmployeeAvatar';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { cn } from '@/utils/cn';

import {
  ENVELOPE_STATUS_META,
  SIGNER_STATUS_META,
  type SignerStatus,
} from '../constants/documents.constants';
import type { Envelope } from '../types/documents.types';
import { signedCount } from '../utils/envelopes';

const SIGNER_ICONS: Record<SignerStatus, typeof Check> = {
  PENDING: Circle,
  VIEWED: Eye,
  SIGNED: Check,
  DECLINED: X,
};
const SIGNER_ICON_CLASSES: Record<SignerStatus, string> = {
  PENDING: 'bg-muted text-muted-foreground',
  VIEWED: 'bg-info/15 text-info',
  SIGNED: 'bg-success text-success-foreground',
  DECLINED: 'bg-destructive text-white',
};

interface EnvelopeSheetProps {
  envelope: Envelope | null;
  onOpenChange: (open: boolean) => void;
  onRemind: (envelope: Envelope) => void;
  reminding: boolean;
}

/** Signing order with each signer's state, and the request's audit trail. */
export function EnvelopeSheet({ envelope, onOpenChange, onRemind, reminding }: EnvelopeSheetProps) {
  const format = useFormatters();

  return (
    <SideSheet
      open={envelope !== null}
      onOpenChange={onOpenChange}
      title={envelope?.title}
      description={envelope?.documentName}
      header={
        envelope && (
          <StatusBadge
            tone={ENVELOPE_STATUS_META[envelope.status].tone}
            label={ENVELOPE_STATUS_META[envelope.status].label}
            className="w-fit"
          />
        )
      }
      footer={
        envelope?.status === 'OUT_FOR_SIGNATURE' && (
          <Button onClick={() => onRemind(envelope)} disabled={reminding}>
            <BellRing aria-hidden />
            Remind pending signers
          </Button>
        )
      }
    >
      {envelope && (
        <>
          <DetailList
            items={[
              { label: 'Sent by', value: envelope.sentBy },
              { label: 'Sent on', value: format.dateTime(envelope.sentAt) },
              { label: 'Due', value: format.date(envelope.dueOn) },
              {
                label: 'Progress',
                value: `${signedCount(envelope)} of ${envelope.signers.length} signed`,
              },
            ]}
          />

          <SheetSection title="Signing order">
            <ol className="space-y-3">
              {envelope.signers.map((signer, index) => {
                const Icon = SIGNER_ICONS[signer.status];
                return (
                  <li key={signer.id} className="flex items-center gap-3 rounded-lg border p-3">
                    <span className="w-4 text-center text-xs font-semibold text-muted-foreground">
                      {index + 1}
                    </span>
                    <PreviewableEmployeeAvatar
                      name={signer.fullName}
                      src={signer.avatarUrl}
                      designation={signer.role}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{signer.fullName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {signer.role}
                        {signer.actedAt && ` · ${format.dateTime(signer.actedAt)}`}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-full',
                        SIGNER_ICON_CLASSES[signer.status],
                      )}
                      title={SIGNER_STATUS_META[signer.status].label}
                    >
                      <Icon className="size-3.5" aria-hidden />
                      <span className="sr-only">{SIGNER_STATUS_META[signer.status].label}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </SheetSection>

          <SheetSection title="Audit trail">
            <ol className="relative space-y-4 border-l pl-5">
              {[...envelope.events].reverse().map((event) => (
                <li key={`${event.at}-${event.label}`} className="relative">
                  <span
                    className="absolute top-1 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary"
                    aria-hidden
                  />
                  <p className="text-sm">{event.label}</p>
                  <p className="text-xs text-muted-foreground">{format.dateTime(event.at)}</p>
                </li>
              ))}
            </ol>
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
