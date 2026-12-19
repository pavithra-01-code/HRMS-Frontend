import { useEffect } from 'react';
import { FormProvider, useWatch } from 'react-hook-form';

import { FormDialog } from '@/components/dialogs/FormDialog';
import { FormActions } from '@/components/forms/FormActions';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useZodForm } from '@/hooks/forms/useZodForm';
import type { Option } from '@/types/common/common.types';

import {
  GEOFENCE_LIMITS,
  HOLIDAY_CALENDAR_OPTIONS,
  INDIAN_STATE_OPTIONS,
  INDIAN_STATES,
  TIMEZONE_OPTIONS,
  WORK_WEEK_OPTIONS,
  type IndianState,
} from '../constants/entities.constants';
import { useSaveLocation } from '../hooks/useEntities';
import {
  locationSchema,
  type LocationFormInput,
  type LocationFormValues,
} from '../schemas/entity.schema';
import type { WorkLocation } from '../types/entities.types';
import { calendarForState } from '../utils/entityStats';
import { locationCodeFrom } from '../utils/statutoryIds';

const DEFAULT_TIMEZONE = 'Asia/Kolkata';

interface LocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Null to add a new location. */
  location: WorkLocation | null;
  entities: Option[];
  defaultEntityId?: string;
  takenCodes: string[];
}

export function LocationDialog({ open, onOpenChange, location, ...rest }: LocationDialogProps) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={location ? `Edit ${location.name}` : 'Add location'}
      description="Offices drive attendance geo-fencing, the work week, holidays and the state for professional tax."
      className="sm:max-w-2xl"
    >
      {open && <LocationForm location={location} onClose={() => onOpenChange(false)} {...rest} />}
    </FormDialog>
  );
}

const isIndianState = (state: string): state is IndianState =>
  INDIAN_STATES.some((item) => item === state);

function LocationForm({
  location,
  entities,
  defaultEntityId,
  takenCodes,
  onClose,
}: Omit<LocationDialogProps, 'open' | 'onOpenChange'> & { onClose: () => void }) {
  const save = useSaveLocation();
  const form = useZodForm<LocationFormInput, LocationFormValues>(locationSchema, {
    defaultValues: location
      ? {
          entityId: location.entityId,
          name: location.name,
          code: location.code,
          city: location.city,
          state: isIndianState(location.state) ? location.state : undefined,
          pincode: location.pincode,
          address: location.address,
          timezone: location.timezone,
          geofenceRadius: location.geofenceRadius,
          workWeek: location.workWeek,
          holidayCalendar: location.holidayCalendar,
        }
      : {
          entityId: defaultEntityId,
          timezone: DEFAULT_TIMEZONE,
          geofenceRadius: GEOFENCE_LIMITS.default,
          workWeek: 'FIVE_DAY',
        },
  });
  const applyServerErrors = useServerErrors(form);
  const name = useWatch({ control: form.control, name: 'name' });

  useEffect(() => {
    if (location || form.getFieldState('code').isDirty) return;
    form.setValue('code', locationCodeFrom(name ?? '', takenCodes));
  }, [name, location, form, takenCodes]);

  const prefillCalendar = (state: string) => {
    if (form.getFieldState('holidayCalendar').isDirty) return;
    form.setValue('holidayCalendar', calendarForState(state), { shouldValidate: true });
  };

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ ...values, locationId: location?.id });
      onClose();
    } catch (error) {
      applyServerErrors(error);
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="name"
          label="Location name"
          required
          autoComplete="off"
          placeholder="e.g. Chennai Guindy"
        />
        <TextField
          name="code"
          label="Code"
          required
          autoComplete="off"
          description={location ? undefined : 'Generated from the name; you can change it.'}
        />
        <SelectField
          name="entityId"
          label="Legal entity"
          required
          options={entities}
          className="sm:col-span-2"
        />
        <TextField
          name="address"
          label="Address"
          required
          className="sm:col-span-2"
          placeholder="Building, street and area"
        />
        <TextField name="city" label="City" required autoComplete="address-level2" />
        <SelectField
          name="state"
          label="State"
          required
          options={INDIAN_STATE_OPTIONS}
          onValueChange={prefillCalendar}
        />
        <TextField
          name="pincode"
          label="Pincode"
          required
          autoComplete="postal-code"
          placeholder="560103"
        />
        <SelectField name="timezone" label="Timezone" required options={TIMEZONE_OPTIONS} />
        <TextField
          name="geofenceRadius"
          label="Geo-fence radius (m)"
          type="number"
          required
          description={`Mobile check-ins count within this distance (${GEOFENCE_LIMITS.min}–${GEOFENCE_LIMITS.max} m).`}
        />
        <SelectField name="workWeek" label="Work week" required options={WORK_WEEK_OPTIONS} />
        <SelectField
          name="holidayCalendar"
          label="Holiday calendar"
          required
          options={HOLIDAY_CALENDAR_OPTIONS}
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <FormActions
            submitLabel={location ? 'Save location' : 'Add location'}
            onCancel={onClose}
            pending={save.isPending}
          />
        </div>
      </form>
    </FormProvider>
  );
}
