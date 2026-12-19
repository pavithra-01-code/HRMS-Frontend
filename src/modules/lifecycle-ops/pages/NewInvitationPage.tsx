import { MailPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { CompactFormSheet, CompactSummaryCard } from '@/components/common/CompactFormSheet';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  candidateOnboardingApi,
  candidateOnboardingKeys,
} from '@/services/hrms/candidateOnboardings';
import { notify } from '@/services/notification/toast.service';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LifecycleOpsShell } from '../components/LifecycleOpsShell';

const nameRe = /^[A-Za-z]+(?:[ '\-][A-Za-z]+)*$/;
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_INVITE_FORM = {
  firstName: '',
  lastName: '',
  personalEmail: '',
  templateId: '',
  expiresInDays: 14,
  remarks: '',
};

export default function NewInvitationPage() {
  const navigate = useNavigate();
  return (
    <LifecycleOpsShell
      title="Candidate invitations"
      description="Invite candidates, review submissions, approve, and convert to employees."
    >
      <InvitationFormSheet open onOpenChange={(open) => !open && navigate('/ops/onboard/invitations')} />
    </LifecycleOpsShell>
  );
}

export function InvitationFormSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const templates = useQuery({
    queryKey: candidateOnboardingKeys.templates,
    queryFn: candidateOnboardingApi.templates,
    enabled: open,
  });
  const [form, setForm] = useState(EMPTY_INVITE_FORM);

  useEffect(() => {
    if (open) setForm(EMPTY_INVITE_FORM);
  }, [open]);

  const save = useMutation({
    mutationFn: async () => {
      if (!nameRe.test(form.firstName.trim()) || !nameRe.test(form.lastName.trim())) {
        throw new Error('Letters, spaces, hyphens, and apostrophes only.');
      }
      if (!emailRe.test(form.personalEmail.trim())) throw new Error('Enter a valid email address.');
      if (!form.templateId) throw new Error('Select an onboarding template.');
      const created = await candidateOnboardingApi.createInvitation({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        personalEmail: form.personalEmail.trim().toLowerCase(),
        templateGuid: form.templateId,
        expiresInDays: form.expiresInDays,
        remarks: form.remarks,
        sendImmediately: false,
      });
      return candidateOnboardingApi.sendInvitation(created.id);
    },
    onSuccess: async (result) => {
      notify.success(`Invitation email sent to ${result.invitation.personalEmail}.`);
      await queryClient.invalidateQueries({ queryKey: candidateOnboardingKeys.all });
      onOpenChange(false);
      return result;
    },
    onError: (error) => notify.error(error, 'Could not create invitation'),
  });

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="New invitation"
      description="Create a candidate invitation linked to an onboarding template."
      summary={
        <CompactSummaryCard
          icon={<MailPlus className="size-5" />}
          title="Candidate invitation"
          subtitle="Onboarding template"
        />
      }
      width="md"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Saving…' : 'Create & send'}
          </Button>
        </>
      }
    >
      {templates.isLoading ? <LoadingState variant="rows" rows={2} /> : null}
      <div className="space-y-1.5">
        <Label>
          First name <span className="text-destructive">*</span>
        </Label>
        <Input
          maxLength={50}
          value={form.firstName}
          onChange={(e) => setForm((c) => ({ ...c, firstName: e.target.value }))}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          Last name <span className="text-destructive">*</span>
        </Label>
        <Input
          maxLength={50}
          value={form.lastName}
          onChange={(e) => setForm((c) => ({ ...c, lastName: e.target.value }))}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          Personal email <span className="text-destructive">*</span>
        </Label>
        <Input
          type="email"
          maxLength={200}
          value={form.personalEmail}
          onChange={(e) => setForm((c) => ({ ...c, personalEmail: e.target.value }))}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          Template <span className="text-destructive">*</span>
        </Label>
        <Select
          value={form.templateId || '__none'}
          onValueChange={(value) =>
            setForm((c) => ({ ...c, templateId: value === '__none' ? '' : value }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select template" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none">-- Select template --</SelectItem>
            {(templates.data ?? [])
              .filter((template) => template.isActive)
              .map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Expires in (days)</Label>
        <Input
          type="number"
          min={1}
          max={90}
          value={form.expiresInDays}
          onChange={(e) =>
            setForm((c) => ({
              ...c,
              expiresInDays: Math.min(90, Math.max(1, Number(e.target.value) || 1)),
            }))
          }
        />
      </div>
      <div className="space-y-1.5">
        <Label>Remarks</Label>
        <Textarea
          value={form.remarks}
          onChange={(e) => setForm((c) => ({ ...c, remarks: e.target.value }))}
          rows={2}
          maxLength={500}
        />
      </div>
    </CompactFormSheet>
  );
}
