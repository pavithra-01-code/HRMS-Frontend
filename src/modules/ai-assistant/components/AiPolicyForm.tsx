import { Loader2, Save } from 'lucide-react';
import { FormProvider } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useFormatters } from '@/hooks/ui/useFormatters';

import { AI_POLICY_FORM_ID } from '../constants/aiPolicies.constants';
import { useSaveAiPolicy } from '../hooks/useAiPolicies';
import {
  aiPolicySchema,
  type AiPolicyInput,
  type AiPolicyValues,
} from '../schemas/aiPolicies.schema';
import type { AiPolicy, AiPolicyVersion } from '../types/aiPolicies.types';

import { DataScopesCard } from './DataScopesCard';
import { FeatureAccessCard } from './FeatureAccessCard';
import { GuardrailsCard } from './GuardrailsCard';
import { UsageLimitsCard } from './UsageLimitsCard';

interface AiPolicyFormProps {
  policy: AiPolicy;
  current: AiPolicyVersion | undefined;
  tokensUsed: number;
  canManage: boolean;
}

/** The whole policy is saved as one new version. Remount (key by version) after a save. */
export function AiPolicyForm({ policy, current, tokensUsed, canManage }: AiPolicyFormProps) {
  const format = useFormatters();
  const save = useSaveAiPolicy();
  const form = useZodForm<AiPolicyInput, AiPolicyValues>(aiPolicySchema, {
    defaultValues: policy,
  });
  const applyServerErrors = useServerErrors(form);
  const { isDirty } = form.formState;
  const disabled = !canManage || save.isPending;

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync(values);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form id={AI_POLICY_FORM_ID} onSubmit={submit} noValidate className="min-w-0 space-y-5">
        <FeatureAccessCard disabled={disabled} />
        <DataScopesCard disabled={disabled} />
        <GuardrailsCard disabled={disabled} />
        <UsageLimitsCard tokensUsed={tokensUsed} disabled={disabled} />

        <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur sm:px-4">
          <p className="min-w-0 text-[13px] text-muted-foreground">
            {isDirty ? (
              <span className="font-medium text-warning">Unsaved changes</span>
            ) : current ? (
              <>
                <span className="font-medium text-foreground">Version {current.version}</span> ·
                Last updated by {current.updatedBy} on {format.dateTime(current.updatedAt)}
              </>
            ) : (
              'Not saved yet'
            )}
          </p>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty || save.isPending}
                onClick={() => form.reset()}
              >
                Discard
              </Button>
              <Button type="submit" disabled={!isDirty || save.isPending}>
                {save.isPending ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Save aria-hidden />
                )}
                Save policies
              </Button>
            </div>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
