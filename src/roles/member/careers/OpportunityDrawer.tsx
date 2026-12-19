import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Laptop,
  MapPin,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { StackField } from '@/components/forms/StackField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage, isRequestCancelled } from '@/services/api/apiErrorHandler';
import {
  internalCareersApi,
  internalCareersKeys,
  type OpportunityDetail,
} from '@/services/hrms/internalCareers';
import { notify } from '@/services/notification/toast.service';

import { fileToBase64, formatApplyBy, openingsLabel } from './careers.utils';

export type OpportunityDrawerView = 'details' | 'apply' | 'refer';

const RELATIONSHIPS = ['Colleague', 'Friend', 'Former coworker', 'Relative', 'Other'] as const;

export function OpportunityDrawer({
  jobPostingId,
  view,
  onViewChange,
  onClose,
  allowBackToDetails = true,
}: {
  jobPostingId: string | null;
  view: OpportunityDrawerView;
  onViewChange: (next: OpportunityDrawerView) => void;
  onClose: () => void;
  allowBackToDetails?: boolean;
}) {
  const detail = useQuery({
    queryKey: internalCareersKeys.detail(jobPostingId ?? ''),
    queryFn: ({ signal }) => internalCareersApi.opportunity(jobPostingId!, signal),
    enabled: Boolean(jobPostingId),
  });

  const job = detail.data;

  return (
    <Sheet
      open={Boolean(jobPostingId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" showCloseButton={false} className="w-full overflow-y-auto p-0 sm:max-w-xl">
        {detail.isLoading ? (
          <div className="p-6">
            <LoadingState variant="rows" />
          </div>
        ) : detail.isError && !isRequestCancelled(detail.error) ? (
          <div className="p-4">
            <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice>
          </div>
        ) : !job ? (
          <div className="p-6">
            <EmptyState
              icon={Briefcase}
              title="Opportunity not found"
              description="This posting may have closed or is outside your eligible audience."
            />
          </div>
        ) : view === 'details' ? (
          <JobDetailsDrawerContent
            job={job}
            onApply={() => onViewChange('apply')}
            onRefer={() => onViewChange('refer')}
            onClose={onClose}
          />
        ) : view === 'apply' ? (
          <ApplyInternallyDrawerContent
            job={job}
            onBack={allowBackToDetails ? () => onViewChange('details') : onClose}
            onClose={onClose}
          />
        ) : (
          <ReferCandidateDrawerContent
            job={job}
            onBack={allowBackToDetails ? () => onViewChange('details') : onClose}
            onClose={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function JobDetailsDrawerContent({
  job,
  onApply,
  onRefer,
  onClose,
}: {
  job: OpportunityDetail;
  onApply: () => void;
  onRefer: () => void;
  onClose: () => void;
}) {
  const tags = (job.skills || job.requirements || '')
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-border/60 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
            <Briefcase className="size-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-semibold text-foreground">{job.title}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {job.jobCode}
              {job.department ? ` | ${job.department}` : ''}
            </p>
          </div>
        </div>
        <Button type="button" size="icon" variant="ghost" onClick={onClose} aria-label="Close details">
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        <div className="flex flex-wrap items-center gap-3 border-b border-border/60 pb-4 text-xs text-muted-foreground">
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

        <div className="grid grid-cols-2 gap-3 rounded-lg border border-border/60 bg-muted/20 p-3 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Employment</p>
            <p className="mt-0.5 font-medium text-foreground">{job.employmentType || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Designation</p>
            <p className="mt-0.5 font-medium text-foreground">{job.designation || '—'}</p>
          </div>
        </div>

        {job.hasApplied ? (
          <PageNotice tone="info">You already applied for this Job ID.</PageNotice>
        ) : null}

        <div className="divide-y divide-border/50">
          <Section title="Role Overview" body={job.description} />
          {job.responsibilities?.trim() &&
          job.responsibilities.trim() !== job.description?.trim() ? (
            <Section title="Key Responsibilities" body={job.responsibilities} />
          ) : null}
          {job.requirements?.trim() && job.requirements.trim() !== job.skills?.trim() ? (
            <Section title="Requirements" body={job.requirements} />
          ) : null}
          <section className="py-4 last:pb-0">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Skills
            </h3>
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Not published for this posting.</p>
            )}
          </section>
        </div>
      </div>

      {(job.allowInternalApplications || job.allowEmployeeReferrals) ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 bg-card/80 p-4">
          {job.allowEmployeeReferrals ? (
            <Button type="button" variant="outline" onClick={onRefer}>
              <Share2 className="size-4" />
              Refer a Candidate
            </Button>
          ) : null}
          {job.allowInternalApplications ? (
            <Button type="button" onClick={onApply} disabled={job.hasApplied}>
              Apply Internally
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ApplyInternallyDrawerContent({
  job,
  onBack,
  onClose,
}: {
  job: OpportunityDetail;
  onBack: () => void;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [skills, setSkills] = useState('');
  const [currentDesignation, setCurrentDesignation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [resume, setResume] = useState<File | null>(null);

  const submit = useMutation({
    mutationFn: async () => {
      if (!job.allowInternalApplications) {
        throw new Error('Internal applications are disabled for this posting.');
      }
      let resumeBase64: string | undefined;
      if (resume) resumeBase64 = await fileToBase64(resume);
      return internalCareersApi.apply({
        jobPostingId: job.id,
        phone: phone || undefined,
        experienceYears: experienceYears ? Number(experienceYears) : null,
        skills: skills || job.skills || undefined,
        currentDesignation: currentDesignation || undefined,
        remarks: remarks || undefined,
        resumeBase64,
        resumeFileName: resume?.name,
      });
    },
    onSuccess: async () => {
      notify.success('Application submitted');
      await queryClient.invalidateQueries({ queryKey: internalCareersKeys.all });
      onClose();
      navigate('/me/careers/applications');
    },
    onError: (error) => notify.error(error, 'Could not submit application'),
  });

  return (
    <form
      className="flex h-full flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        submit.mutate();
      }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border/60 p-4">
        <div className="flex items-start gap-2.5">
          <Button type="button" size="icon" variant="ghost" onClick={onBack} aria-label="Back to job details">
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Apply Internally</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {job.title} · {job.jobCode}
            </p>
          </div>
        </div>
        <Button type="button" size="icon" variant="ghost" onClick={onClose} aria-label="Close">
          <X className="size-4" />
        </Button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {job.hasApplied ? (
          <PageNotice tone="warning">You already have an active application for this Job ID.</PageNotice>
        ) : null}

        <StackField label="Phone" hint="Required for ATS candidate master.">
          <Input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number"
            required
          />
        </StackField>
        <StackField label="Total experience (years)" hint="Required by Applicant Manager.">
          <Input
            type="number"
            min="0"
            step="0.1"
            value={experienceYears}
            onChange={(e) => setExperienceYears(e.target.value)}
            required
          />
        </StackField>
        <StackField label="Current designation">
          <Input
            value={currentDesignation}
            onChange={(e) => setCurrentDesignation(e.target.value)}
            placeholder="Your current role"
          />
        </StackField>
        <StackField label="Skills">
          <Input
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder={job.skills || 'Relevant skills'}
          />
        </StackField>
        <StackField label="Cover note">
          <Textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Why are you a fit for this role?"
            rows={4}
          />
        </StackField>
        <StackField label="Resume">
          <Input
            type="file"
            accept=".pdf,.doc,.docx"
            onChange={(e) => setResume(e.target.files?.[0] ?? null)}
          />
        </StackField>
      </div>

      <div className="flex justify-end gap-2 border-t border-border/60 bg-card/80 p-4">
        <Button type="button" variant="outline" onClick={onBack}>
          Cancel
        </Button>
        <Button type="submit" disabled={submit.isPending || job.hasApplied || !job.allowInternalApplications}>
          {submit.isPending ? 'Submitting…' : 'Submit Application'}
        </Button>
      </div>
    </form>
  );
}

function ReferCandidateDrawerContent({
  job,
  onBack,
  onClose,
}: {
  job: OpportunityDetail;
  onBack: () => void;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [relationshipOther, setRelationshipOther] = useState('');
  const [remarks, setRemarks] = useState('');
  const [issuedUrl, setIssuedUrl] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: async () => {
      if (!job.allowEmployeeReferrals) {
        throw new Error('Employee referrals are disabled for this posting.');
      }
      const parts = fullName.trim().split(/\s+/).filter(Boolean);
      if (parts.length === 0 || !email.trim() || !phone.trim() || !relationship) {
        throw new Error('Full name, email, mobile and relationship are required.');
      }
      if (relationship === 'Other' && !relationshipOther.trim()) {
        throw new Error('Please specify the relationship when Other is selected.');
      }
      const relationshipValue =
        relationship === 'Other' ? relationshipOther.trim() : relationship;
      return internalCareersApi.refer({
        jobPostingId: job.id,
        firstName: parts[0]!,
        lastName: parts.slice(1).join(' '),
        email: email.trim(),
        phone: phone.trim(),
        relationship: relationshipValue,
        remarks: remarks.trim() || undefined,
      });
    },
    onSuccess: async (row) => {
      await queryClient.invalidateQueries({ queryKey: internalCareersKeys.all });
      if (row.invitationUrl) {
        setIssuedUrl(row.invitationUrl);
        notify.success('Referral saved. Share the application link below.');
        return;
      }
      notify.success('Referral submitted. The candidate has been invited to apply.');
      onClose();
      navigate('/me/careers/referrals');
    },
    onError: (error) => notify.error(error, 'Could not submit referral'),
  });

  if (issuedUrl) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-border/60 p-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Refer a Candidate</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {job.title} · {job.jobCode}
            </p>
          </div>
          <Button type="button" size="icon" variant="ghost" onClick={onClose} aria-label="Close">
            <X className="size-4" />
          </Button>
        </div>
        <div className="flex-1 space-y-3 p-5">
          <PageNotice tone="success">
            The referral is saved. Copy this link and send it to the candidate. It expires according to the invitation setting, and a resend replaces it.
          </PageNotice>
          <Input readOnly value={issuedUrl} onFocus={(event) => event.currentTarget.select()} />
        </div>
        <div className="flex justify-end gap-2 border-t border-border/60 bg-card/80 p-4">
          <Button
            type="button"
            onClick={() => {
              onClose();
              navigate('/me/careers/referrals');
            }}
          >
            Go to My Referrals
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="flex h-full flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        submit.mutate();
      }}
    >
      <div className="flex items-start justify-between gap-3 border-b border-border/60 p-4">
        <div className="flex items-start gap-2.5">
          <Button type="button" size="icon" variant="ghost" onClick={onBack} aria-label="Back to job details">
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Refer a Candidate</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {job.title} · {job.jobCode}
            </p>
          </div>
        </div>
        <Button type="button" size="icon" variant="ghost" onClick={onClose} aria-label="Close">
          <X className="size-4" />
        </Button>
      </div>

      <div className="grid flex-1 content-start gap-4 overflow-y-auto p-5 sm:grid-cols-2">
        <StackField label="Candidate full name">
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </StackField>
        <StackField label="Relationship">
          <select
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={relationship}
            required
            onChange={(event) => {
              const next = event.target.value;
              setRelationship(next);
              if (next !== 'Other') setRelationshipOther('');
            }}
          >
            <option value="">Select</option>
            {RELATIONSHIPS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </StackField>
        {relationship === 'Other' ? (
          <StackField label="Specify relationship">
            <Input
              value={relationshipOther}
              onChange={(e) => setRelationshipOther(e.target.value)}
              placeholder="e.g. Mentor, Vendor contact, Alumni"
              required
            />
          </StackField>
        ) : null}
        <StackField label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </StackField>
        <StackField label="Mobile">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </StackField>
        <div className="sm:col-span-2">
          <StackField label="Referral note (optional)">
            <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} />
          </StackField>
        </div>
        <p className="text-sm text-muted-foreground sm:col-span-2">
          The candidate receives a secure link and completes the application. This does not create an employee or hire them.
        </p>
      </div>

      <div className="flex justify-end gap-2 border-t border-border/60 bg-card/80 p-4">
        <Button type="button" variant="outline" onClick={onBack}>
          Cancel
        </Button>
        <Button type="submit" disabled={submit.isPending || !job.allowEmployeeReferrals}>
          {submit.isPending ? 'Submitting…' : 'Submit Referral'}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, body }: { title: string; body?: string | null }) {
  return (
    <section className="py-4 first:pt-2 last:pb-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
        {body?.trim() || 'Not published for this posting.'}
      </p>
    </section>
  );
}

function Meta({ icon: Icon, label }: { icon: typeof MapPin; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-3.5 text-primary" aria-hidden />
      <span>{label}</span>
    </span>
  );
}
