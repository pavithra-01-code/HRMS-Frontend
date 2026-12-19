import { addDays } from 'date-fns';
import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { SwitchField } from '@/components/forms/SwitchField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useEmployeeOptions } from '@/modules/employee';
import type { Option } from '@/types/common/common.types';
import { toISODate } from '@/utils/date/parseDate';

import { SIGNATURE_DUE_DAYS } from '../constants/documents.constants';
import { useRequestSignature } from '../hooks/useDocuments';
import {
  signatureRequestSchema,
  type SignatureRequestInput,
  type SignatureRequestValues,
} from '../schemas/documents.schema';
import type { HrDocument } from '../types/documents.types';

interface SignatureRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: HrDocument[];
  /** Pre-selected document, e.g. from a library row. */
  document?: HrDocument;
}

export function SignatureRequestDialog({
  open,
  onOpenChange,
  documents,
  document,
}: SignatureRequestDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Request e-signature"
      description="Signers get an email with a secure link; you can follow progress here."
    >
      {open && (
        <SignatureForm
          documents={documents}
          document={document}
          onClose={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}

function SignatureForm({
  documents,
  document,
  onClose,
}: Pick<SignatureRequestDialogProps, 'documents' | 'document'> & { onClose: () => void }) {
  const employees = useEmployeeOptions();
  const request = useRequestSignature();
  const form = useZodForm<SignatureRequestInput, SignatureRequestValues>(signatureRequestSchema, {
    defaultValues: {
      documentId: document?.id,
      signerId: document?.owner?.id,
      hrCountersign: true,
      dueOn: toISODate(addDays(new Date(), SIGNATURE_DUE_DAYS)),
    },
  });
  const applyServerErrors = useServerErrors(form);
  const documentOptions: Option[] = documents.map((item) => ({
    value: item.id,
    label: item.owner ? `${item.name} · ${item.owner.fullName}` : item.name,
  }));

  const submit = form.handleSubmit(async (values) => {
    try {
      await request.mutateAsync(values);
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="documentId"
          label="Document"
          required
          className="sm:col-span-2"
          options={documentOptions}
        />
        <SelectField
          name="signerId"
          label="Signer"
          required
          options={employees.data ?? []}
          placeholder={employees.isPending ? 'Loading…' : 'Choose an employee'}
        />
        <DateField name="dueOn" label="Sign by" required />
        <TextField
          name="message"
          label="Message"
          multiline
          className="sm:col-span-2"
          placeholder="Please review and sign at the earliest."
        />
        <SwitchField
          name="hrCountersign"
          label="HR countersignature after the employee signs"
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel="Send for signature"
            onCancel={onClose}
            pending={request.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
