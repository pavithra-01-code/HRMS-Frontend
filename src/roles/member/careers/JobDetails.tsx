import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Laptop,
  MapPin,
  Share2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { internalCareersApi, internalCareersKeys } from '@/services/hrms/internalCareers';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

import { formatApplyBy, openingsLabel } from './careers.utils';
import { OpportunityDrawer, type OpportunityDrawerView } from './OpportunityDrawer';

function JobDetailsScreen() {
  const { jobPostingId = '' } = useParams();
  const [drawerView, setDrawerView] = useState<OpportunityDrawerView | null>(null);
  const location = useLocation();
  const returnSearch =
    typeof location.state === 'object' && location.state && 'returnSearch' in location.state
      ? String((location.state as { returnSearch?: string }).returnSearch ?? '')
      : '';
  const backTo = returnSearch ? `/me/careers?${returnSearch}` : '/me/careers';

  const detail = useQuery({
    queryKey: internalCareersKeys.detail(jobPostingId),
    queryFn: () => internalCareersApi.opportunity(jobPostingId),
    enabled: Boolean(jobPostingId),
  });

  const job = detail.data;

  return (
    <MemberScreen
      title={job?.title ?? 'Job Details'}
      titleAdornment={<Briefcase className="size-5 text-primary" aria-hidden />}
      description={
        job
          ? `${job.jobCode}${job.department ? ` | ${job.department}` : ''}`
          : 'Review the role and choose apply or refer.'
      }
      actions={
        <Button asChild variant="outline">
          <Link to={backTo}>
            <ArrowLeft />
            Back to Opportunities
          </Link>
        </Button>
      }
    >
      {detail.isLoading ? <LoadingState variant="rows" /> : null}
      {detail.isError ? <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice> : null}
      {!detail.isLoading && !detail.isError && !job ? (
        <EmptyState
          icon={Briefcase}
          title="Opportunity not found"
          description="This posting may have closed or is outside your eligible audience."
          action={
            <Button asChild>
              <Link to="/me/careers">Back to Opportunities</Link>
            </Button>
          }
        />
      ) : null}

      {job ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <div className="rounded-xl border border-border/70 bg-card/70 p-6">
            <div className="flex flex-wrap items-center gap-2 border-b border-border/60 pb-4 text-xs text-muted-foreground">
              {job.location ? <Meta icon={MapPin} label={job.location} /> : null}
              {job.experienceRange ? <Meta icon={Briefcase} label={job.experienceRange} /> : null}
              {job.workMode ? <Meta icon={Laptop} label={job.workMode} /> : null}
              <Meta icon={Users} label={openingsLabel(job.openings)} />
              <Meta
                icon={CalendarDays}
                label={
                  formatApplyBy(job.closingDate)
                    ? `Apply by ${formatApplyBy(job.closingDate)}`
                    : 'Open until filled'
                }
              />
            </div>

            <div className="divide-y divide-border/50">
              <Section title="Role Overview" body={job.description} />
              {job.responsibilities?.trim() &&
              job.responsibilities.trim() !== job.description?.trim() ? (
                <Section title="Key Responsibilities" body={job.responsibilities} />
              ) : null}
              {job.requirements?.trim() &&
              job.requirements.trim() !== job.skills?.trim() ? (
                <Section title="Requirements" body={job.requirements} />
              ) : null}
              <SkillsSection skills={job.skills || job.requirements} />
            </div>
          </div>

          <aside className="space-y-3 rounded-xl border border-border/70 bg-card/70 p-4">
            <div className="text-sm text-muted-foreground">
              <div>
                <span className="font-medium text-foreground">Employment:</span>{' '}
                {job.employmentType || '—'}
              </div>
              <div className="mt-1">
                <span className="font-medium text-foreground">Designation:</span>{' '}
                {job.designation || '—'}
              </div>
            </div>

            {job.hasApplied ? (
              <PageNotice tone="info">You already applied for this Job ID.</PageNotice>
            ) : null}

            {job.allowInternalApplications ? (
              <Button
                type="button"
                className="w-full"
                disabled={job.hasApplied}
                onClick={() => setDrawerView('apply')}
              >
                Apply Internally
              </Button>
            ) : null}

            {job.allowEmployeeReferrals ? (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => setDrawerView('refer')}
              >
                <Share2 />
                Refer a Candidate
              </Button>
            ) : null}
          </aside>
        </div>
      ) : null}

      <OpportunityDrawer
        jobPostingId={drawerView ? jobPostingId : null}
        view={drawerView ?? 'details'}
        onViewChange={setDrawerView}
        onClose={() => setDrawerView(null)}
        allowBackToDetails={false}
      />
    </MemberScreen>
  );
}

function Section({ title, body }: { title: string; body?: string | null }) {
  return (
    <section className="py-4 first:pt-4 last:pb-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
        {body?.trim() || 'Not published for this posting.'}
      </p>
    </section>
  );
}

function SkillsSection({ skills }: { skills?: string | null }) {
  const tags = (skills ?? '')
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (tags.length === 0) return null;
  return (
    <section className="py-4 last:pb-0">
      <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Skills &amp; Competencies
      </h3>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center rounded-md border border-border/70 bg-background/60 px-2.5 py-1 text-xs font-medium text-foreground"
          >
            {tag}
          </span>
        ))}
      </div>
    </section>
  );
}

function Meta({
  icon: Icon,
  label,
}: {
  icon: typeof Briefcase;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/50 px-2.5 py-1 font-medium text-foreground/90">
      <Icon className="size-3.5 text-primary" aria-hidden />
      {label}
    </span>
  );
}

export default memberOnly(JobDetailsScreen);
