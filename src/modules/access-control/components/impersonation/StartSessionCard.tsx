import { Info, MousePointerClick } from 'lucide-react';
import { FormProvider } from 'react-hook-form';

import { PersonCell } from '@/components/common/PersonCell';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { FormActions } from '@/components/forms/FormActions';
import { FormField } from '@/components/forms/FormField';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { IMPERSONATION_DURATION_OPTIONS } from '../../constants/impersonation.constants';
import { useStartImpersonation } from '../../hooks/useImpersonation';
import {
  startSessionSchema,
  type StartSessionInput,
  type StartSessionValues,
} from '../../schemas/impersonation.schema';
import type { ImpersonationTarget } from '../../types/impersonation.types';

interface StartSessionCardProps {
  target: ImpersonationTarget | undefined;
  /** Name of the user in the admin's running session, which must end first. */
  activeWith: string | undefined;
  canStart: boolean;
  onStarted: () => void;
}

export function StartSessionCard({
  target,
  activeWith,
  canStart,
  onStarted,
}: StartSessionCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Start a read-only session</CardTitle>
        <CardDescription className="text-[13px]">
          See the product exactly as this person does to reproduce a problem. Nothing can be changed
          while impersonating.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {target ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 p-3">
              <PersonCell
                name={target.fullName}
                avatarUrl={target.avatarUrl}
                subtitle={target.email}
              />
              <StatusBadge
                tone="primary"
                label={target.roleName}
                dot={false}
                className="h-5 shrink-0 px-2 text-[11px]"
              />
            </div>
            {activeWith ? (
              <p className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs">
                End your session as {activeWith} before starting another one.
              </p>
            ) : (
              canStart && <StartSessionForm key={target.id} target={target} onStarted={onStarted} />
            )}
          </div>
        ) : (
          <EmptyState
            icon={MousePointerClick}
            title="Pick a user"
            description="Choose who to view the product as from the list."
            className="py-6"
          />
        )}
      </CardContent>
    </Card>
  );
}

function StartSessionForm({
  target,
  onStarted,
}: {
  target: ImpersonationTarget;
  onStarted: () => void;
}) {
  const start = useStartImpersonation();
  const form = useZodForm<StartSessionInput, StartSessionValues>(startSessionSchema, {
    defaultValues: { duration: '15', acknowledged: false },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async ({ duration, ...values }) => {
    try {
      await start.mutateAsync({
        ...values,
        targetUserId: target.id,
        durationMinutes: Number(duration),
      });
      onStarted();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="reason"
          label="Reason"
          required
          multiline
          className="sm:col-span-2"
          placeholder="e.g. Payslip shows HRA as zero; reproducing what the employee sees"
        />
        <TextField name="ticketRef" label="Ticket reference" placeholder="e.g. HD-1042" />
        <SelectField
          name="duration"
          label="Duration"
          required
          options={IMPERSONATION_DURATION_OPTIONS}
        />
        <FormField name="acknowledged" label="Acknowledgement" required className="sm:col-span-2">
          {(field, a11y) => (
            <div className="flex items-start gap-2.5 rounded-lg border p-3">
              <Checkbox
                {...a11y}
                ref={field.ref}
                className="mt-0.5"
                checked={Boolean(field.value)}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
              />
              <Label htmlFor={a11y.id} className="text-[13px] leading-snug font-normal">
                Session will be recorded and {target.fullName} notified by email. I will only use it
                for the reason above.
              </Label>
            </div>
          )}
        </FormField>
        <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground sm:col-span-2">
          <Info className="mt-px size-4 shrink-0 text-info" aria-hidden />
          With the production backend this opens {target.fullName}’s workspace in a separate,
          read-only tab. In this environment the session is started and logged, and you stay signed
          in as yourself.
        </p>
        <div className="sm:col-span-2">
          <FormActions submitLabel="Start read-only session" pending={start.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
