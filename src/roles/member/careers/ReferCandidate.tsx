import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Users } from 'lucide-react';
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

const RELATIONSHIPS = ['Colleague', 'Friend', 'Former coworker', 'Relative', 'Other'] as const;

function ReferCandidateScreen() {
  const { jobPostingId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [relationshipOther, setRelationshipOther] = useState('');
  const [location, setLocation] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [skills, setSkills] = useState('');
  const [currentCompany, setCurrentCompany] = useState('');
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
      if (!detail.data?.allowEmployeeReferrals) {
        throw new Error('Employee referrals are disabled for this posting.');
      }
      if (!firstName.trim() || !email.trim() || !phone.trim() || !relationship) {
        throw new Error('First name, email, mobile and relationship are required.');
      }
      if (relationship === 'Other' && !relationshipOther.trim()) {
        throw new Error('Please specify the relationship when Other is selected.');
      }
      let resumeBase64: string | undefined;
      if (resume) resumeBase64 = await fileToBase64(resume);
      return internalCareersApi.refer({
        jobPostingId,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        location: location || undefined,
        experienceYears: experienceYears ? Number(experienceYears) : null,
        skills: skills || undefined,
        currentCompany: currentCompany || undefined,
        currentDesignation: currentDesignation || undefined,
        relationship: relationship === 'Other' ? relationshipOther.trim() : relationship,
        remarks: remarks || undefined,
        resumeBase64,
        resumeFileName: resume?.name,
      });
    },
    onSuccess: async () => {
      notify.success('Referral submitted');
      await queryClient.invalidateQueries({ queryKey: internalCareersKeys.all });
      navigate('/me/careers/referrals');
    },
    onError: (error) => notify.error(error, 'Could not submit referral'),
  });

  const job = detail.data;

  return (
    <MemberScreen
      title="Refer a Candidate"
      titleAdornment={<Users className="size-5 text-primary" aria-hidden />}
      description={
        job ? `${job.title} · ${job.jobCode}` : 'Refer an external candidate for this internal opening.'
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
          icon={Users}
          title="Opportunity not available"
          description="This posting cannot accept referrals."
        />
      ) : null}

      {job ? (
        <form
          className="mx-auto grid max-w-3xl gap-4 rounded-xl border border-border/70 bg-card/70 p-5 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            submit.mutate();
          }}
        >
          <StackField label="First name">
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </StackField>
          <StackField label="Last name">
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </StackField>
          <StackField label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </StackField>
          <StackField label="Mobile">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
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
          <StackField label="Location">
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </StackField>
          <StackField label="Experience (years)">
            <Input
              type="number"
              min="0"
              step="0.1"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
            />
          </StackField>
          <StackField label="Current company">
            <Input value={currentCompany} onChange={(e) => setCurrentCompany(e.target.value)} />
          </StackField>
          <StackField label="Current designation">
            <Input value={currentDesignation} onChange={(e) => setCurrentDesignation(e.target.value)} />
          </StackField>
          <div className="sm:col-span-2">
            <StackField label="Skills">
              <Input value={skills} onChange={(e) => setSkills(e.target.value)} />
            </StackField>
          </div>
          <div className="sm:col-span-2">
            <StackField label="Notes">
              <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} />
            </StackField>
          </div>
          <div className="sm:col-span-2">
            <StackField label="Resume">
              <Input
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={(e) => setResume(e.target.files?.[0] ?? null)}
              />
            </StackField>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button asChild type="button" variant="outline">
              <Link to={`/me/careers/jobs/${jobPostingId}`}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={submit.isPending || !job.allowEmployeeReferrals}>
              {submit.isPending ? 'Submitting…' : 'Submit Referral'}
            </Button>
          </div>
        </form>
      ) : null}
    </MemberScreen>
  );
}

export default memberOnly(ReferCandidateScreen);
