import { Send } from 'lucide-react';
import { FormProvider, useWatch } from 'react-hook-form';

import { SwitchField } from '@/components/forms/SwitchField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/button';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { cn } from '@/utils/cn';

import { useReplyToTicket } from '../hooks/useHelpdesk';
import { replySchema, type ReplyInput, type ReplyValues } from '../schemas/reply.schema';
import type { Ticket } from '../types/helpdesk.types';

/** Remount with `key={ticket.id}` so a draft never carries over to another ticket. */
export function ReplyComposer({ ticket }: { ticket: Ticket }) {
  const reply = useReplyToTicket();
  const form = useZodForm<ReplyInput, ReplyValues>(replySchema, {
    defaultValues: { internal: false },
  });
  const applyServerErrors = useServerErrors(form);
  const internal = useWatch({ control: form.control, name: 'internal' });

  const submit = form.handleSubmit(async (values) => {
    try {
      await reply.mutateAsync({ ticket, ...values });
      form.reset({ body: undefined, internal: values.internal });
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) void submit();
        }}
        noValidate
        className="space-y-2"
      >
        <TextField
          name="body"
          label={internal ? 'Internal note' : `Reply to ${ticket.requester.fullName}`}
          multiline
          placeholder={
            internal ? 'Only the HR team sees notes' : 'Write a reply… (Ctrl + Enter to send)'
          }
          className={cn(
            'gap-1.5 [&_textarea]:max-h-32 [&_textarea]:min-h-14',
            internal && '[&_textarea]:border-warning/60 [&_textarea]:bg-warning/5',
          )}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SwitchField
            name="internal"
            label="Internal note"
            className="flex flex-row-reverse items-center gap-2"
          />
          <Button
            type="submit"
            size="sm"
            disabled={reply.isPending}
            variant={internal ? 'outline' : 'default'}
          >
            <Send aria-hidden />
            {internal ? 'Add note' : 'Send reply'}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
