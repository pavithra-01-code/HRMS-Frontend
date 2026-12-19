import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Briefcase } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { StackField } from '@/components/forms/StackField';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { PageNotice } from '@/components/feedback/PageNotice';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { internalCareersApi, internalCareersKeys } from '@/services/hrms/internalCareers';
import { notify } from '@/services/notification/toast.service';

import { memberOnly } from '../components/memberOnly';
import { MemberScreen } from '../components/MemberScreen';

import { fileToBase64 } from './careers.utils';

function ApplyInternallyScreen() {
  const { jobPostingId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [skills, setSkills] = useState('');
  const [currentDesignation, setCurrentDesignation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [resume, setResume] = useState<File | null>(null);

  const detail = useQuery({
    queryKey: internalCareersKeys.detail(jobPostingId),
    queryFn: () => internalCareersApi.opportunity(jobPostingId),
    enabled: Boolean(jobPostingId),
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!detail.data?.allowInternalApplications) {
        throw new Error('Internal applications are disabled for this posting.');
      }
      let resumeBase64: string | undefined;
      if (resume) resumeBase64 = await fileToBase64(resume);
      return internalCareersApi.apply({
        jobPostingId,
        phone: phone || undefined,
        experienceYears: experienceYears ? Number(experienceYears) : null,
        skills: skills || detail.data.skills || undefined,
        currentDesignation: currentDesignation || undefined,
        remarks: remarks || undefined,
        resumeBase64,
        resumeFileName: resume?.name,
      });
    },
    onSuccess: async () => {
      notify.success('Application submitted');
      await queryClient.invalidateQueries({ queryKey: internalCareersKeys.all });
      navigate('/me/careers/applications');
    },
    onError: (error) => notify.error(error, 'Could not submit application'),
  });

  const job = detail.data;

  return (
    <MemberScreen
      title="Apply Internally"
      titleAdornment={<Briefcase className="size-5 text-primary" aria-hidden />}
      description={
        job ? `${job.title} · ${job.jobCode}` : 'Submit your internal application for this role.'
      }
      actions={
        <Button asChild variant="outline">
          <Link to={`/me/careers/jobs/${jobPostingId}`}>
            <ArrowLeft />
            Back
          </Link>
        </Button>
      }
    >
      {detail.isLoading ? <LoadingState variant="rows" /> : null}
      {detail.isError ? <PageNotice tone="danger">{getErrorMessage(detail.error)}</PageNotice> : null}
      {!detail.isLoading && !job ? (
        <EmptyState
          icon={Briefcase}
          title="Opportunity not available"
          description="This posting cannot accept internal applications."
        />
      ) : null}

      {job ? (
        <form
          className="mx-auto max-w-2xl space-y-4 rounded-xl border border-border/70 bg-card/70 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            submit.mutate();
          }}
        >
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

          <div className="flex justify-end gap-2">
            <Button asChild type="button" variant="outline">
              <Link to={`/me/careers/jobs/${jobPostingId}`}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={submit.isPending || job.hasApplied || !job.allowInternalApplications}>
              {submit.isPending ? 'Submitting…' : 'Submit Application'}
            </Button>
          </div>
        </form>
      ) : null}
    </MemberScreen>
  );
}

export default memberOnly(ApplyInternallyScreen);
