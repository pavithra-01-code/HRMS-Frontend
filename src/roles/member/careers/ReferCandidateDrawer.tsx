import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { useState } from 'react';

import { StackField } from '@/components/forms/StackField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import {
  internalCareersApi,
  internalCareersKeys,
  type InternalOpportunityDetail,
} from '@/services/hrms/internalCareers';
import { notify } from '@/services/notification/toast.service';

import { fileToBase64 } from './careers.utils';

const RELATIONSHIPS = ['Colleague', 'Friend', 'Former coworker', 'Relative', 'Other'] as const;

type ReferCandidateDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: InternalOpportunityDetail;
};

export function ReferCandidateDrawer({
  open,
  onOpenChange,
  job,
}: ReferCandidateDrawerProps) {
  const queryClient = useQueryClient();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [skills, setSkills] = useState('');
  const [currentCompany, setCurrentCompany] = useState('');
  const [currentDesignation, setCurrentDesignation] = useState('');
  const [relationship, setRelationship] = useState('');
  const [relationshipOther, setRelationshipOther] = useState('');
  const [remarks, setRemarks] = useState('');
  const [resume, setResume] = useState<File | null>(null);

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setLocation('');
    setExperienceYears('');
    setSkills('');
    setCurrentCompany('');
    setCurrentDesignation('');
    setRelationship('');
    setRelationshipOther('');
    setRemarks('');
    setResume(null);
  };

  const submit = useMutation({
    mutationFn: async () => {
      if (!job.allowEmployeeReferrals) {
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
        jobPostingId: job.id,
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
      resetForm();
      onOpenChange(false);
    },
    onError: (error) => notify.error(error, 'Could not submit referral'),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-[560px]"
      >
        <SheetHeader className="border-b border-border/80 bg-card px-5 py-4 text-left">
          <div className="flex items-start gap-3 pr-6">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
              <Users className="size-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <SheetTitle className="truncate text-base font-semibold text-foreground">
                Refer a Candidate
              </SheetTitle>
              <SheetDescription className="mt-0.5 text-xs text-muted-foreground">
                {job.title} · {job.jobCode}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <form
          id="refer-candidate-drawer-form"
          className="flex-1 overflow-y-auto px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit.mutate();
          }}
        >
          <div className="grid gap-3.5 sm:grid-cols-2">
            <StackField label="First name">
              <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </StackField>
            <StackField label="Last name">
              <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </StackField>
            <StackField label="Email">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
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
              <Input
                value={currentCompany}
                onChange={(e) => setCurrentCompany(e.target.value)}
              />
            </StackField>
            <StackField label="Current designation">
              <Input
                value={currentDesignation}
                onChange={(e) => setCurrentDesignation(e.target.value)}
              />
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
          </div>
        </form>

        <div className="flex items-center justify-end gap-2 border-t border-border/80 bg-card px-5 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submit.isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="refer-candidate-drawer-form"
            disabled={submit.isPending || !job.allowEmployeeReferrals}
          >
            {submit.isPending ? 'Submitting…' : 'Submit Referral'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
