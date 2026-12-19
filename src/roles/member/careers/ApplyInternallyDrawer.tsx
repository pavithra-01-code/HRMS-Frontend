import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Briefcase } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { PageNotice } from '@/components/feedback/PageNotice';
import { StackField } from '@/components/forms/StackField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import {
  type InternalOpportunityDetail,
  internalCareersApi,
  internalCareersKeys,
} from '@/services/hrms/internalCareers';
import { notify } from '@/services/notification/toast.service';

import { fileToBase64 } from './careers.utils';

interface ApplyInternallyDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: InternalOpportunityDetail;
}

export function ApplyInternallyDrawer({
  open,
  onOpenChange,
  job,
}: ApplyInternallyDrawerProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [phone, setPhone] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [skills, setSkills] = useState('');
  const [currentDesignation, setCurrentDesignation] = useState('');
  const [remarks, setRemarks] = useState('');
  const [resume, setResume] = useState<File | null>(null);

  useEffect(() => {
    if (!open) {
      setPhone('');
      setExperienceYears('');
      setSkills('');
      setCurrentDesignation('');
      setRemarks('');
      setResume(null);
    }
  }, [open, job.id]);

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
      onOpenChange(false);
      navigate('/me/careers/applications');
    },
    onError: (error) => notify.error(error, 'Could not submit application'),
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg">
        <form
          className="flex h-full flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            submit.mutate();
          }}
        >
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Briefcase className="size-4 text-primary" aria-hidden />
              Apply Internally
            </SheetTitle>
            <SheetDescription>
              {job.title} · {job.jobCode}
            </SheetDescription>
          </SheetHeader>

          <SheetBody className="space-y-4">
            {job.hasApplied ? (
              <PageNotice tone="warning">
                You already have an active application for this Job ID.
              </PageNotice>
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
          </SheetBody>

          <SheetFooter className="flex-row justify-end gap-2">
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
              disabled={submit.isPending || job.hasApplied || !job.allowInternalApplications}
            >
              {submit.isPending ? 'Submitting…' : 'Submit Application'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
