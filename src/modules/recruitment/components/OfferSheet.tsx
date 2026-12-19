import { Download } from 'lucide-react';
import { useMemo } from 'react';

import { DetailList } from '@/components/common/DetailList';
import { DocumentFrame } from '@/components/common/DocumentFrame';
import { SheetSection, SideSheet } from '@/components/common/SideSheet';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { useClientConfig } from '@/stores/client/client.store';

import {
  OFFER_ACTION_META,
  OFFER_STATUS_META,
  type OfferAction,
} from '../constants/recruitment.constants';
import type { Offer } from '../types/recruitment.types';
import { computeCtcBreakup } from '../utils/ctcBreakup';
import { actionsFor } from '../utils/offerActions';
import { CtcBreakupTable } from './CtcBreakupTable';

interface OfferSheetProps {
  offer: Offer | null;
  onOpenChange: (open: boolean) => void;
  onAction: (offer: Offer, action: OfferAction) => void;
  onDownload: (offer: Offer) => void;
  pending: boolean;
}

/** Offer summary with a preview of the letter the candidate receives. */
export function OfferSheet({
  offer,
  onOpenChange,
  onAction,
  onDownload,
  pending,
}: OfferSheetProps) {
  const format = useFormatters();
  const { branding } = useClientConfig();
  const breakup = useMemo(() => offer && computeCtcBreakup(offer.ctc, offer.variablePct), [offer]);

  return (
    <SideSheet
      open={offer !== null}
      onOpenChange={onOpenChange}
      width="lg"
      title={offer && `Offer for ${offer.candidate.fullName}`}
      description={offer && `${offer.code} · ${offer.jobTitle}`}
      header={
        offer && (
          <StatusBadge
            tone={OFFER_STATUS_META[offer.status].tone}
            label={OFFER_STATUS_META[offer.status].label}
            className="w-fit"
          />
        )
      }
      footer={
        offer && (
          <>
            <Button variant="outline" onClick={() => onDownload(offer)}>
              <Download aria-hidden />
              Download PDF
            </Button>
            {actionsFor(offer).map((action) => {
              const meta = OFFER_ACTION_META[action];
              const Icon = meta.icon;
              return (
                <Button
                  key={action}
                  variant={meta.destructive ? 'outline' : 'default'}
                  className={meta.destructive ? 'text-destructive' : undefined}
                  disabled={pending}
                  onClick={() => onAction(offer, action)}
                >
                  <Icon aria-hidden />
                  {meta.label}
                </Button>
              );
            })}
          </>
        )
      }
    >
      {offer && breakup && (
        <>
          <DetailList
            items={[
              { label: 'Department', value: offer.departmentName },
              { label: 'Location', value: offer.location },
              { label: 'Grade', value: offer.grade },
              { label: 'Reporting to', value: offer.reportingTo },
              { label: 'Annual CTC', value: format.currency(offer.ctc) },
              { label: 'Joining date', value: format.date(offer.joiningDate) },
              {
                label: 'Prepared by',
                value: `${offer.createdBy}, ${format.date(offer.createdAt)}`,
              },
              {
                label: offer.respondedAt ? 'Responded on' : 'Valid until',
                value: offer.respondedAt
                  ? format.date(offer.respondedAt)
                  : offer.expiresOn
                    ? format.date(offer.expiresOn)
                    : 'Set when sent',
              },
            ]}
          />

          <SheetSection title="Letter preview">
            <DocumentFrame>
              <div className="text-right text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">{branding.companyName}</p>
                <p>{format.date(offer.sentAt ?? offer.createdAt)}</p>
                <p>Ref: {offer.code}</p>
              </div>
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Private &amp; confidential
              </p>
              <p>Dear {offer.candidate.fullName.split(' ')[0]},</p>
              <p>
                We are delighted to offer you the position of <strong>{offer.jobTitle}</strong> in
                our {offer.departmentName} team at {branding.companyName}, based in {offer.location}
                . You will report to {offer.reportingTo}, at grade {offer.grade}.
              </p>
              <p>
                Your annual cost to company will be <strong>{format.currency(offer.ctc)}</strong>,
                structured as set out in Annexure A. We look forward to welcoming you on{' '}
                <strong>{format.pattern(offer.joiningDate, 'EEEE, d MMMM yyyy')}</strong>.
              </p>
              <p>
                {offer.expiresOn
                  ? `Please accept this offer by ${format.date(offer.expiresOn)}.`
                  : 'Please accept this offer within the validity period.'}{' '}
                This offer is subject to satisfactory background verification and the terms of your
                employment agreement.
              </p>
              <div>
                <p>Warm regards,</p>
                <p className="mt-6 font-semibold">{offer.createdBy}</p>
                <p className="text-muted-foreground">People Operations, {branding.companyName}</p>
              </div>
              <div className="space-y-2 border-t pt-4">
                <p className="font-semibold">Annexure A · Compensation structure</p>
                <CtcBreakupTable breakup={breakup} />
              </div>
            </DocumentFrame>
          </SheetSection>
        </>
      )}
    </SideSheet>
  );
}
