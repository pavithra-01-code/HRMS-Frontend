import { useQuery } from '@tanstack/react-query';
import { Briefcase, Share2 } from 'lucide-react';
import { useState } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { internalCareersApi, internalCareersKeys } from '@/services/hrms/internalCareers';

import { ApplyInternallyDrawer } from './ApplyInternallyDrawer';
import { formatApplyBy, openingsLabel } from './careers.utils';
import { ReferCandidateDrawer } from './ReferCandidateDrawer';

type JobDetailsDrawerProps = {
  jobPostingId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function JobDetailsDrawer({
  jobPostingId,
  open,
  onOpenChange,
}: JobDetailsDrawerProps) {
  const [applyOpen, setApplyOpen] = useState(false);
  const [referOpen, setReferOpen] = useState(false);

  const detail = useQuery({
    queryKey: internalCareersKeys.detail(jobPostingId ?? ''),
    queryFn: () => internalCareersApi.opportunity(jobPostingId!),
    enabled: Boolean(jobPostingId && open),
  });

  const job = detail.data;
  const applyBy = job ? formatApplyBy(job.closingDate) : null;

  const summaryRows: Array<{ label: string; value: string }> = job
    ? [
        { label: 'Job Code', value: job.jobCode || '—' },
        { label: 'Department', value: job.department || '—' },
        { label: 'Designation', value: job.designation || '—' },
        { label: 'Employment Type', value: job.employmentType || '—' },
        { label: 'Location', value: job.location || '—' },
        { label: 'Work Mode', value: job.workMode || '—' },
        { label: 'Experience', value: job.experienceRange || '—' },
        { label: 'Openings', value: openingsLabel(job.openings) },
        { label: 'Apply By', value: applyBy || 'Open' },
      ]
    : [];

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-[560px]"
        >
          {/* Sticky Header */}
          <SheetHeader className="border-b border-border/80 bg-card px-5 py-4 text-left">
            <div className="flex items-start gap-3 pr-6">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                <Briefcase className="size-5" aria-hidden />
              </div>
              <div className="min-w-0">
                <SheetTitle className="truncate text-base font-semibold text-foreground">
                  {job?.title ?? 'Job Details'}
                </SheetTitle>
                <SheetDescription className="mt-0.5 text-xs text-muted-foreground">
                  {job
                    ? `${job.jobCode}${job.department ? ` | ${job.department}` : ''}`
                    : 'Review the opportunity details and apply or refer a candidate.'}
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {detail.isLoading ? <LoadingState variant="rows" /> : null}
            {detail.isError ? (
              <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice>
            ) : null}
            {!detail.isLoading && !detail.isError && !job ? (
              <EmptyState
                icon={Briefcase}
                title="Opportunity not found"
                description="This posting may have closed or is outside your eligible audience."
              />
            ) : null}

            {job ? (
              <>
                {job.hasApplied ? (
                  <PageNotice tone="info">You already applied for this Job ID.</PageNotice>
                ) : null}

                {/* Formal Label / Value Summary Table */}
                <div className="overflow-hidden rounded-xl border border-border/70 bg-card/70">
                  <div className="border-b border-border/60 bg-muted/30 px-3.5 py-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Position Summary
                    </h3>
                  </div>
                  <dl className="divide-y divide-border/50 text-sm">
                    {summaryRows.map((row) => (
                      <div
                        key={row.label}
                        className="grid grid-cols-[140px_1fr] items-center gap-3 px-3.5 py-2.5"
                      >
                        <dt className="text-xs font-medium text-muted-foreground">
                          {row.label}
                        </dt>
                        <dd className="text-sm font-medium text-foreground">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Formal Labelled Detail Sections */}
                <div className="space-y-4 rounded-xl border border-border/70 bg-card/70 p-4">
                  <DetailSection label="Job Description" value={job.description} />
                  <DetailSection label="Responsibilities" value={job.responsibilities} />
                  <DetailSection label="Requirements" value={job.requirements} />
                  <DetailSection label="Skills" value={job.skills} />
                </div>
              </>
            ) : null}
          </div>

          {/* Sticky Footer Actions */}
          {job ? (
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/80 bg-card px-5 py-3">
              {job.allowEmployeeReferrals ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReferOpen(true)}
                >
                  <Share2 className="size-4" />
                  Refer a Candidate
                </Button>
              ) : null}

              {job.allowInternalApplications ? (
                <Button
                  type="button"
                  disabled={job.hasApplied}
                  onClick={() => setApplyOpen(true)}
                >
                  Apply Internally
                </Button>
              ) : null}
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      {job ? (
        <>
          <ApplyInternallyDrawer
            open={applyOpen}
            onOpenChange={setApplyOpen}
            job={job}
          />
          <ReferCandidateDrawer
            open={referOpen}
            onOpenChange={setReferOpen}
            job={job}
          />
        </>
      ) : null}
    </>
  );
}

function DetailSection({ label, value }: { label: string; value?: string | null }) {
  return (
    <section className="space-y-1">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-primary">{label}</h4>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
        {value?.trim() || 'Not published for this posting.'}
      </p>
    </section>
  );
}
