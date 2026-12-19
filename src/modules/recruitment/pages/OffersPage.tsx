import { addDays, isWithinInterval, startOfDay } from 'date-fns';
import { FilePlus2, Hourglass, PartyPopper, Send, TrendingUp } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatGrid } from '@/components/common/StatGrid';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { LoadingState } from '@/components/feedback/LoadingState';
import { QueryState } from '@/components/feedback/QueryState';
import { PageTransition } from '@/components/motion/PageTransition';
import { Button } from '@/components/ui/button';
import { useNavItemLabel } from '@/hooks/modules/useNavItemLabel';
import { useFormatters } from '@/hooks/ui/useFormatters';
import { usePageTitle } from '@/hooks/ui/usePageTitle';
import { notify } from '@/services/notification/toast.service';
import { useClientConfig } from '@/stores/client/client.store';
import { printDocument } from '@/utils/export/exportPdf';

import { CreateOfferDialog } from '../components/CreateOfferDialog';
import { OfferSheet } from '../components/OfferSheet';
import { OffersTable } from '../components/OffersTable';
import {
  LIVE_OFFER_STATUSES,
  OFFER_ACTION_META,
  RECRUITMENT_ROUTES,
  type OfferAction,
  type PipelineStage,
} from '../constants/recruitment.constants';
import { useOfferAction, useOffers, usePipeline } from '../hooks/useRecruitment';
import type { Offer } from '../types/recruitment.types';
import { computeCtcBreakup } from '../utils/ctcBreakup';
import { offerLetterBody } from '../utils/offerLetter';

/** Candidates far enough along to receive an offer. */
const OFFER_READY_STAGES: readonly PipelineStage[] = ['INTERVIEW', 'OFFER'];
const JOINING_WINDOW_DAYS = 45;

/** HR-8: offers from approval to acceptance, with the letter and salary structure. */
export default function OffersPage() {
  const title = useNavItemLabel(RECRUITMENT_ROUTES.offers, 'Offer Letters');
  usePageTitle(title);
  const format = useFormatters();
  const { branding } = useClientConfig();

  const offers = useOffers();
  const pipeline = usePipeline();
  const offerAction = useOfferAction();
  const [creating, setCreating] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<{ offer: Offer; action: OfferAction } | null>(null);

  const all = useMemo(() => offers.data?.offers ?? [], [offers.data]);
  const count = (status: Offer['status']) => all.filter((offer) => offer.status === status).length;
  const accepted = count('ACCEPTED');
  const decided = accepted + count('DECLINED') + count('EXPIRED');
  const today = startOfDay(new Date());
  const joiningSoon = all.filter(
    (offer) =>
      offer.status === 'ACCEPTED' &&
      isWithinInterval(new Date(offer.joiningDate), {
        start: today,
        end: addDays(today, JOINING_WINDOW_DAYS),
      }),
  ).length;

  const jobsById = useMemo(
    () => new Map((pipeline.data?.jobs ?? []).map((job) => [job.id, job])),
    [pipeline.data],
  );
  const shortlisted = useMemo(() => {
    const held = new Set(
      all
        .filter((offer) => LIVE_OFFER_STATUSES.includes(offer.status))
        .map((offer) => offer.candidate.id),
    );
    return (pipeline.data?.candidates ?? []).filter(
      (candidate) => OFFER_READY_STAGES.includes(candidate.stage) && !held.has(candidate.id),
    );
  }, [all, pipeline.data]);

  const runAction = useCallback(
    (offer: Offer, action: OfferAction) => {
      if (OFFER_ACTION_META[action].destructive) setConfirming({ offer, action });
      else offerAction.mutate({ offer, action });
    },
    [offerAction],
  );
  const download = useCallback(
    (offer: Offer) => {
      const first = offer.candidate.fullName.split(' ')[0] || offer.candidate.fullName;
      printDocument(
        `${offer.code}.pdf`,
        offerLetterBody({
          companyName: branding.companyName,
          date: format.date(offer.sentAt ?? offer.createdAt),
          code: offer.code,
          greetingName: first,
          jobTitle: offer.jobTitle,
          department: offer.departmentName,
          location: offer.location,
          reportingTo: offer.reportingTo,
          grade: offer.grade,
          ctc: format.currency(offer.ctc),
          joining: format.pattern(offer.joiningDate, 'EEEE, d MMMM yyyy'),
          expiry: offer.expiresOn
            ? `Please accept this offer by ${format.date(offer.expiresOn)}.`
            : 'Please accept this offer within the validity period.',
          createdBy: offer.createdBy,
          breakup: computeCtcBreakup(offer.ctc, offer.variablePct),
          money: format.currency,
        }),
      );
      notify.success(`${offer.code}.pdf is ready to print`);
    },
    [branding.companyName, format],
  );
  const openOffer = useCallback((offer: Offer) => setOpenedId(offer.id), []);
  const opened = all.find((offer) => offer.id === openedId) ?? null;

  return (
    <PageTransition className="space-y-5">
      <PageHeader
        title={title}
        description="Draft, approve and send offers, and see who has accepted."
        actions={
          <Button onClick={() => setCreating(true)} disabled={!offers.data || !pipeline.data}>
            <FilePlus2 aria-hidden />
            Create offer
          </Button>
        }
      />

      <StatGrid>
        <KpiCard
          label="Pending approval"
          value={String(count('PENDING_APPROVAL'))}
          icon={Hourglass}
          tone="warning"
          footnote="Waiting on an approver"
        />
        <KpiCard
          label="Awaiting response"
          value={String(count('SENT'))}
          icon={Send}
          tone="info"
          footnote="Sent to candidates"
        />
        <KpiCard
          label="Acceptance rate"
          value={decided ? `${Math.round((accepted / decided) * 100)}%` : '—'}
          icon={TrendingUp}
          tone="success"
          footnote={`${accepted} of ${decided} decided offers`}
        />
        <KpiCard
          label="Joining soon"
          value={String(joiningSoon)}
          icon={PartyPopper}
          tone="primary"
          footnote={`Accepted, joining in ${JOINING_WINDOW_DAYS} days`}
        />
      </StatGrid>

      <QueryState query={offers} loading={<LoadingState rows={6} />}>
        {(data) => (
          <OffersTable
            offers={data.offers}
            onOpen={openOffer}
            onAction={runAction}
            onDownload={download}
          />
        )}
      </QueryState>

      <OfferSheet
        offer={opened}
        onOpenChange={(open) => !open && setOpenedId(null)}
        onAction={runAction}
        onDownload={download}
        pending={offerAction.isPending}
      />
      <CreateOfferDialog
        open={creating}
        onOpenChange={setCreating}
        candidates={shortlisted}
        jobsById={jobsById}
        grades={offers.data?.grades ?? []}
      />
      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => !open && setConfirming(null)}
        title={confirming ? `${OFFER_ACTION_META[confirming.action].label}?` : ''}
        description={
          confirming &&
          `${confirming.offer.candidate.fullName}'s offer for ${confirming.offer.jobTitle} will be closed. This cannot be undone.`
        }
        confirmLabel={confirming ? OFFER_ACTION_META[confirming.action].label : 'Confirm'}
        destructive
        onConfirm={() => confirming && offerAction.mutateAsync(confirming)}
      />
    </PageTransition>
  );
}
