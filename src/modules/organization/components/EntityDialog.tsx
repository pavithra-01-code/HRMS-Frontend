import { FormProvider } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';

import { HOME_COUNTRY, PAN_HOLDER_TYPE } from '../constants/entities.constants';
import { useUpdateEntity } from '../hooks/useEntities';
import {
  entitySchema,
  type EntityFormInput,
  type EntityFormValues,
} from '../schemas/entity.schema';
import type { LegalEntity } from '../types/entities.types';

interface EntityDialogProps {
  entity: LegalEntity | null;
  onOpenChange: (open: boolean) => void;
}

export function EntityDialog({ entity, onOpenChange }: EntityDialogProps) {
  return (
    <FormDialog
      open={entity !== null}
      onOpenChange={onOpenChange}
      title={entity ? `Edit ${entity.shortName}` : 'Edit entity'}
      description="Statutory identifiers are printed on payslips, Form 16 and challans; check them against the certificates."
      className="sm:max-w-2xl"
    >
      {entity && <EntityForm entity={entity} onClose={() => onOpenChange(false)} />}
    </FormDialog>
  );
}

function EntityForm({ entity, onClose }: { entity: LegalEntity; onClose: () => void }) {
  const update = useUpdateEntity();
  const domestic = entity.country === HOME_COUNTRY;
  const holder = PAN_HOLDER_TYPE[entity.type];
  const form = useZodForm<EntityFormInput, EntityFormValues>(entitySchema, {
    defaultValues: {
      domestic,
      panHolderType: holder?.letter,
      name: entity.name,
      registeredAddress: entity.registeredAddress,
      pan: entity.pan,
      tan: entity.tan,
      gstin: entity.gstin,
      pfCode: entity.pfCode,
      esicCode: entity.esicCode,
    },
  });
  const applyServerErrors = useServerErrors(form);

  const submit = form.handleSubmit(
    async ({ domestic: _domestic, panHolderType: _type, ...values }) => {
      try {
        await update.mutateAsync({ ...values, entityId: entity.id });
        onClose();
      } catch (error) {
        applyServerErrors(error);
      }
    },
  );

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField name="name" label="Legal name" required className="sm:col-span-2" />
        <TextField
          name="registeredAddress"
          label="Registered address"
          required
          multiline
          className="sm:col-span-2"
        />
        {domestic ? (
          <>
            <TextField
              name="pan"
              label="PAN"
              required
              autoComplete="off"
              placeholder="AAKCA1234F"
              description={holder && `4th character is ${holder.letter} for a ${holder.label}.`}
            />
            <TextField
              name="tan"
              label="TAN"
              required
              autoComplete="off"
              placeholder="BLRA12345C"
            />
            <TextField
              name="gstin"
              label="GSTIN"
              required
              autoComplete="off"
              placeholder="29AAKCA1234F1Z5"
              className="sm:col-span-2"
              description="Characters 3–12 are the PAN; the first two are the state code."
            />
            <TextField name="pfCode" label="PF establishment code" autoComplete="off" />
            <TextField name="esicCode" label="ESIC employer code" autoComplete="off" />
          </>
        ) : (
          <p className="text-[13px] text-muted-foreground sm:col-span-2">
            Tax and social-security registrations for this entity are filed in {entity.country} by
            its payroll partner.
          </p>
        )}
        <div className="sm:col-span-2">
          <FormActions submitLabel="Save entity" onCancel={onClose} pending={update.isPending} />
        </div>
      </form>
    </FormProvider>
  );
}
