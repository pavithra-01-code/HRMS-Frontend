import { FileCheck2 } from 'lucide-react';
import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { DateField } from '@/components/forms/DateField';
import { FileUpload } from '@/components/forms/FileUpload';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import { useEmployeeOptions } from '@/modules/employee';
import { formatFileSize } from '@/utils/format/formatFileSize';

import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_META,
  DOCUMENT_UPLOAD_ACCEPT,
} from '../constants/documents.constants';
import { useUploadDocument } from '../hooks/useDocuments';
import {
  uploadDocumentSchema,
  type UploadDocumentInput,
  type UploadDocumentValues,
} from '../schemas/documents.schema';

const COMPANY_WIDE = 'company-wide';
const CATEGORY_OPTIONS = DOCUMENT_CATEGORIES.map((category) => ({
  value: category,
  label: DOCUMENT_CATEGORY_META[category].label,
}));

interface UploadDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDocumentDialog({ open, onOpenChange }: UploadDocumentDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Upload document"
      description="Add a company policy or a file to an employee's record."
    >
      {open && <UploadForm onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function UploadForm({ onClose }: { onClose: () => void }) {
  const employees = useEmployeeOptions();
  const upload = useUploadDocument();
  const form = useZodForm<UploadDocumentInput, UploadDocumentValues>(uploadDocumentSchema, {
    defaultValues: { ownerId: COMPANY_WIDE, sizeBytes: 0 },
  });
  const applyServerErrors = useServerErrors(form);
  const [name, sizeBytes] = useWatch({ control: form.control, name: ['name', 'sizeBytes'] });
  const fileError = form.formState.errors.name?.message;

  const submit = form.handleSubmit(async ({ ownerId, ...values }) => {
    try {
      await upload.mutateAsync({
        ...values,
        ownerId: ownerId === COMPANY_WIDE ? undefined : ownerId,
      });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          {name ? (
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <FileCheck2 className="size-5 shrink-0 text-success" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(sizeBytes)}</p>
              </div>
              <button
                type="button"
                className="text-xs font-medium text-primary hover:underline"
                onClick={() => form.resetField('name')}
              >
                Change
              </button>
            </div>
          ) : (
            <FileUpload
              accept={DOCUMENT_UPLOAD_ACCEPT}
              onFilesSelected={([file]) => {
                if (!file) return;
                form.setValue('name', file.name, { shouldValidate: true });
                form.setValue('sizeBytes', file.size);
              }}
            />
          )}
          {fileError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {fileError}
            </p>
          )}
        </div>
        <SelectField name="category" label="Category" required options={CATEGORY_OPTIONS} />
        <DateField name="expiresOn" label="Expires on" description="Optional" />
        <SelectField
          name="ownerId"
          label="Belongs to"
          className="sm:col-span-2"
          options={[{ value: COMPANY_WIDE, label: 'Company-wide' }, ...(employees.data ?? [])]}
        />
        <div className="sm:col-span-2">
          <FormActions submitLabel="Upload" onCancel={onClose} pending={upload.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
