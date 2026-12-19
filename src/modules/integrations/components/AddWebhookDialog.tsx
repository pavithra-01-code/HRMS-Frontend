import { ShieldCheck } from 'lucide-react';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { FormField } from '@/components/forms/FormField';
import { TextField } from '@/components/forms/TextField';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import {
  WEBHOOK_EVENT_LABELS,
  WEBHOOK_EVENTS,
  type WebhookEvent,
} from '../constants/integrations.constants';
import { useAddWebhook } from '../hooks/useIntegrations';
import {
  webhookSchema,
  type WebhookInput,
  type WebhookValues,
} from '../schemas/integrations.schema';

interface AddWebhookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddWebhookDialog({ open, onOpenChange }: AddWebhookDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add webhook"
      description="We POST a JSON payload to this endpoint whenever one of the selected events happens."
    >
      {open && <AddWebhookForm onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function AddWebhookForm({ onClose }: { onClose: () => void }) {
  const add = useAddWebhook();
  const form = useZodForm<WebhookInput, WebhookValues>(webhookSchema, {
    defaultValues: { events: [] },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(async (values) => {
    try {
      await add.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <TextField
          name="url"
          label="Endpoint URL"
          type="url"
          required
          placeholder="https://hooks.yourcompany.com/hrms"
          autoComplete="off"
        />
        <TextField
          name="description"
          label="Description"
          placeholder="e.g. Provision laptops for new joiners"
        />
        <FormField name="events" label="Events" required>
          {(field, a11y) => {
            const selected: WebhookEvent[] = Array.isArray(field.value) ? field.value : [];
            const toggle = (event: WebhookEvent, checked: boolean) =>
              field.onChange(
                checked ? [...selected, event] : selected.filter((item) => item !== event),
              );
            return (
              <div
                id={a11y.id}
                role="group"
                aria-label="Webhook events"
                aria-describedby={a11y['aria-describedby']}
                aria-invalid={a11y['aria-invalid']}
                className="grid gap-2 rounded-lg border p-3 sm:grid-cols-2"
              >
                {WEBHOOK_EVENTS.map((event) => {
                  const id = `${a11y.id}-${event}`;
                  return (
                    <div key={event} className="flex items-center gap-2">
                      <Checkbox
                        id={id}
                        checked={selected.includes(event)}
                        onCheckedChange={(checked) => toggle(event, checked === true)}
                        onBlur={field.onBlur}
                      />
                      <Label htmlFor={id} className="min-w-0 font-normal">
                        <span className="truncate">{WEBHOOK_EVENT_LABELS[event]}</span>
                        <code className="hidden text-[11px] text-muted-foreground sm:inline">
                          {event}
                        </code>
                      </Label>
                    </div>
                  );
                })}
              </div>
            );
          }}
        </FormField>
        <p className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <ShieldCheck className="mt-px size-4 shrink-0 text-success" aria-hidden />
          Every delivery is signed with HMAC-SHA256. The signing secret is generated and stored on
          the server and is never shown on this page.
        </p>
        <FormActions submitLabel="Add webhook" onCancel={onClose} pending={add.isPending} />
      </form>
    </FormProvider>
  );
}
