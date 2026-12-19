import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FormProvider, useWatch, type FieldErrors } from 'react-hook-form';

import { CircularProgress } from '@/components/common/CircularProgress';
import { UnsavedChangesDialog } from '@/components/dialogs/UnsavedChangesDialog';
import { DateField } from '@/components/forms/DateField';
import { DynamicField } from '@/components/forms/DynamicField';
import { FormActions } from '@/components/forms/FormActions';
import { FormSection } from '@/components/forms/FormSection';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/button';
import { useServerErrors } from '@/hooks/forms/useServerErrors';
import { useUnsavedChangesGuard } from '@/hooks/forms/useUnsavedChangesGuard';
import { employeeKeys, employeesApi, type DirectoryOption } from '@/services/hrms/employees';
import { useAuthStore } from '@/stores/auth/auth.store';
import type { CustomFieldDefinition } from '@/types/client/client.types';
import type { Option } from '@/types/common/common.types';
import { cn } from '@/utils/cn';

import {
  BLOOD_GROUPS,
  EMPLOYEE_STATUSES,
  EMPLOYEE_STATUS_META,
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_LABELS,
} from '../constants/employee.constants';
import { useEmployeeForm } from '../hooks/useEmployeeForm';
import type { EmployeeFormValues } from '../schemas/employee.schema';
import type { Employee } from '../types/employee.types';

const STATUS_OPTIONS: Option[] = EMPLOYEE_STATUSES.map((value) => ({
  value,
  label: EMPLOYEE_STATUS_META[value].label,
}));
const EMPLOYMENT_TYPE_OPTIONS: Option[] = EMPLOYMENT_TYPES.map((value) => ({
  value,
  label: EMPLOYMENT_TYPE_LABELS[value],
}));
const BLOOD_GROUP_OPTIONS: Option[] = BLOOD_GROUPS.map((value) => ({ value, label: value }));

const CUSTOM_FIELD_PREFIX = 'customFields';

function toOptions(items: DirectoryOption[] | undefined, organizationId?: string): Option[] {
  const rows = items ?? [];
  const scoped = organizationId
    ? rows.filter((item) => !item.organizationId || item.organizationId === organizationId)
    : rows;
  return scoped.map((item) => ({ value: item.id, label: item.name }));
}

function CustomFields({ definitions }: { definitions: CustomFieldDefinition[] }) {
  return definitions.map((definition) => (
    <DynamicField key={definition.key} definition={definition} namePrefix={CUSTOM_FIELD_PREFIX} />
  ));
}

interface EmployeeFormProps {
  employee?: Employee;
  submitLabel: string;
  pending: boolean;
  onSubmit: (values: EmployeeFormValues) => Promise<unknown>;
  onCancel: () => void;
}

interface Step {
  id: string;
  title: string;
  description: string;
  /** Paths checked for completion and validated before leaving the step. */
  required: string[];
  content: ReactNode;
}

const hasValue = (value: unknown) => {
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.trim().length > 0;
  return value !== undefined && value !== null;
};

const readPath = (values: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, values);

function collectMessages(node: unknown): string[] {
  if (!node || typeof node !== 'object') return [];
  if ('message' in node && 'type' in node && typeof node.message === 'string') return [node.message];
  return Object.values(node).flatMap(collectMessages);
}

export function EmployeeForm({
  employee,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: EmployeeFormProps) {
  const { form, fieldRules, showSalary } = useEmployeeForm(employee);
  const lookups = useQuery({ queryKey: employeeKeys.lookups, queryFn: employeesApi.lookups });
  const sessionUser = useAuthStore((state) => state.user);
  const organizationId = (useWatch({ control: form.control, name: 'organizationId' }) as string) || '';
  const legalEntityId = (useWatch({ control: form.control, name: 'legalEntityId' }) as string) || '';
  const bloodGroup = (useWatch({ control: form.control, name: 'bloodGroup' }) as string) || '';
  const companyOrganizationId =
    (useWatch({ control: form.control, name: 'companyOrganizationId' }) as string) || '';
  const applyServerErrors = useServerErrors(form);
  const { isEnabled, isRequired, labelFor, customFields } = fieldRules;
  const { isDirty, isSubmitting, isSubmitSuccessful, errors, submitCount } = form.formState;
  const blocker = useUnsavedChangesGuard(isDirty && !isSubmitting && !isSubmitSuccessful);
  const values = useWatch({ control: form.control });
  const [stepIndex, setStepIndex] = useState(0);

  const bySection = (section: string) => customFields.filter((field) => field.section === section);
  const otherCustomFields = customFields.filter(
    (field) => field.section !== 'personal' && field.section !== 'job',
  );
  const personalCustom = bySection('personal');
  const jobCustom = bySection('job');

  const countryRegions = lookups.data?.countryRegions ?? [];
  const legalEntities = lookups.data?.legalEntities ?? [];
  const useHierarchy = countryRegions.length > 0 && legalEntities.length > 0;

  const orgOptions = useMemo(
    () => toOptions(useHierarchy ? countryRegions : lookups.data?.organizations),
    [countryRegions, lookups.data?.organizations, useHierarchy],
  );
  const legalEntityOptions = useMemo(() => {
    if (!useHierarchy) return [];
    const scoped = organizationId
      ? legalEntities.filter(
          (item) => !item.organizationId || item.organizationId === organizationId,
        )
      : legalEntities;
    return scoped.map((item) => ({ value: item.id, label: item.name }));
  }, [legalEntities, organizationId, useHierarchy]);
  const scopeCompanyId = useMemo(() => {
    if (!useHierarchy) return organizationId;
    if (companyOrganizationId) return companyOrganizationId;
    const selected = legalEntities.find((item) => item.id === legalEntityId);
    return selected?.companyId ?? '';
  }, [companyOrganizationId, legalEntities, legalEntityId, organizationId, useHierarchy]);
  const departmentOptions = useMemo(
    () => toOptions(lookups.data?.departments, scopeCompanyId || undefined),
    [lookups.data?.departments, scopeCompanyId],
  );
  const designationOptions = useMemo(
    () => toOptions(lookups.data?.designations, scopeCompanyId || undefined),
    [lookups.data?.designations, scopeCompanyId],
  );
  const locationOptions = useMemo(
    () => toOptions(lookups.data?.locations, scopeCompanyId || undefined),
    [lookups.data?.locations, scopeCompanyId],
  );
  const shiftOptions = useMemo(
    () => toOptions(lookups.data?.shifts, scopeCompanyId || undefined),
    [lookups.data?.shifts, scopeCompanyId],
  );
  const managerOptions = useMemo(
    () =>
      toOptions(lookups.data?.managers, scopeCompanyId || undefined).filter(
        (item) => item.value !== employee?.id,
      ),
    [lookups.data?.managers, scopeCompanyId, employee?.id],
  );
  const roleOptions = useMemo(() => {
    const raw = lookups.data as (typeof lookups.data & { Roles?: DirectoryOption[] }) | undefined;
    return toOptions(raw?.roles ?? raw?.Roles, scopeCompanyId || undefined);
  }, [lookups.data, scopeCompanyId]);
  const isCreate = !employee;

  const clearJobScopedFields = useCallback(() => {
    form.setValue('departmentId', '');
    form.setValue('designationId', '');
    form.setValue('designation', '');
    form.setValue('shiftId', '');
    form.setValue('locationId', '');
    form.setValue('reportingManagerId', '');
  }, [form]);

  useEffect(() => {
    const designationId = form.getValues('designationId');
    const label = designationOptions.find((item) => item.value === designationId)?.label;
    if (label) form.setValue('designation', label);
  }, [designationOptions, form]);

  // Prefill / re-sync Organization + Legal entity when the sidebar switcher changes (create only).
  const appliedSessionLe = useRef<string | null>(null);
  const previousOrganizationId = useRef(organizationId);
  useEffect(() => {
    if (!isCreate || !useHierarchy || !lookups.isSuccess) return;
    const sessionLe = sessionUser?.legalEntityId ?? null;
    if (!sessionLe || appliedSessionLe.current === sessionLe) return;
    const match = legalEntities.find((item) => item.id === sessionLe);
    if (!match) return;
    appliedSessionLe.current = sessionLe;
    form.setValue('organizationId', match.organizationId ?? '');
    form.setValue('legalEntityId', match.id);
    form.setValue('companyOrganizationId', match.companyId ?? '');
    previousOrganizationId.current = match.organizationId ?? '';
    clearJobScopedFields();
  }, [
    clearJobScopedFields,
    form,
    isCreate,
    legalEntities,
    lookups.isSuccess,
    sessionUser?.legalEntityId,
    useHierarchy,
  ]);

  // On edit, restore region + company from the saved legal entity once lookups are ready.
  useEffect(() => {
    if (isCreate || !useHierarchy || !lookups.isSuccess) return;
    const leId = form.getValues('legalEntityId');
    if (!leId) return;
    const match = legalEntities.find((item) => item.id === leId);
    if (!match) return;
    if (!form.getValues('organizationId') && match.organizationId) {
      form.setValue('organizationId', match.organizationId, { shouldDirty: false });
      previousOrganizationId.current = match.organizationId;
    }
    if (!form.getValues('companyOrganizationId') && match.companyId) {
      form.setValue('companyOrganizationId', match.companyId, { shouldDirty: false });
    }
  }, [form, isCreate, legalEntities, lookups.isSuccess, useHierarchy]);

  const steps = useMemo<Step[]>(() => {
    const requiredCustom = (fields: CustomFieldDefinition[]) =>
      fields.filter((field) => field.required).map((field) => `customFields.${field.key}`);
    const list: Step[] = [
      {
        id: 'basic',
        title: 'Basic information',
        description: 'Name as it should appear on records.',
        required: isCreate ? ['firstName', 'lastName', 'roleId'] : ['firstName', 'lastName'],
        content: (
          <>
            <TextField name="firstName" label="First name" required autoComplete="off" />
            <TextField name="lastName" label="Last name" required autoComplete="off" />
            {isCreate ? (
              <>
                <TextField
                  name="password"
                  type="password"
                  label="Password"
                  placeholder="Default: atm@123"
                  autoComplete="new-password"
                />
                <SelectField
                  name="roleId"
                  label="Role permission"
                  options={roleOptions}
                  required
                />
              </>
            ) : null}
          </>
        ),
      },
    ];

    const personalRequired = [
      ...(isEnabled('bloodGroup') && isRequired('bloodGroup') ? ['bloodGroup'] : []),
      ...(isEnabled('bloodGroup') && bloodGroup === 'Other' ? ['bloodGroupOther'] : []),
      ...requiredCustom(personalCustom),
    ];
    if (isEnabled('bloodGroup') || personalCustom.length > 0) {
      list.push({
        id: 'personal',
        title: 'Personal information',
        description: 'Details that stay on the employee record.',
        required: personalRequired,
        content: (
          <>
            {isEnabled('bloodGroup') && (
              <>
                <SelectField
                  name="bloodGroup"
                  label={labelFor('bloodGroup', 'Blood group')}
                  options={BLOOD_GROUP_OPTIONS}
                  required={isRequired('bloodGroup')}
                  onValueChange={(value) => {
                    if (value !== 'Other') form.setValue('bloodGroupOther', '');
                  }}
                />
                {bloodGroup === 'Other' ? (
                  <TextField
                    name="bloodGroupOther"
                    label="Specify blood group"
                    required
                    autoComplete="off"
                  />
                ) : null}
              </>
            )}
            <CustomFields definitions={personalCustom} />
          </>
        ),
      });
    }

    const contactRequired = [
      ...(isEnabled('personalEmail') && isRequired('personalEmail') ? ['personalEmail'] : []),
      ...(isEnabled('phone') && isRequired('phone') ? ['phone'] : []),
    ];
    if (isEnabled('personalEmail') || isEnabled('phone')) {
      list.push({
        id: 'contact',
        title: 'Contact information',
        description: 'How to reach the employee outside work systems.',
        required: contactRequired,
        content: (
          <>
            {isEnabled('personalEmail') && (
              <TextField
                name="personalEmail"
                type="email"
                label={labelFor('personalEmail', 'Personal email')}
                required={isRequired('personalEmail')}
              />
            )}
            {isEnabled('phone') && (
              <TextField
                name="phone"
                type="tel"
                label={labelFor('phone', 'Phone')}
                required={isRequired('phone')}
              />
            )}
          </>
        ),
      });
    }

    list.push({
      id: 'employment',
      title: 'Employment information',
      description: 'How this person is employed.',
      required: ['employmentType', 'status', 'dateOfJoining'],
      content: (
        <>
          <SelectField
            name="employmentType"
            label="Employment type"
            options={EMPLOYMENT_TYPE_OPTIONS}
            required
          />
          <SelectField name="status" label="Status" options={STATUS_OPTIONS} required />
          <DateField name="dateOfJoining" label="Date of joining" required />
        </>
      ),
    });

    list.push({
      id: 'job',
      title: 'Job & department',
      description: 'Role and where they sit in the organisation.',
      required: [
        'workEmail',
        'organizationId',
        ...(useHierarchy ? ['legalEntityId'] : []),
        'departmentId',
        'designationId',
        'shiftId',
        ...requiredCustom(jobCustom),
      ],
      content: (
        <>
          <TextField name="workEmail" type="email" label="Work email" required />
          <SelectField
            name="organizationId"
            label="Organization"
            options={orgOptions}
            required
            onValueChange={(value) => {
              const previous = previousOrganizationId.current;
              previousOrganizationId.current = value;
              // Only clear dependents when the user changes region — not on initial hydrate.
              if (!previous || previous === value) return;
              form.setValue('legalEntityId', '');
              form.setValue('companyOrganizationId', '');
              clearJobScopedFields();
            }}
          />
          {useHierarchy ? (
            <SelectField
              name="legalEntityId"
              label="Legal entity"
              options={legalEntityOptions}
              required
              onValueChange={(value) => {
                const selected = legalEntities.find((item) => item.id === value);
                form.setValue('companyOrganizationId', selected?.companyId ?? '');
                if (selected?.organizationId) {
                  form.setValue('organizationId', selected.organizationId);
                }
                clearJobScopedFields();
              }}
            />
          ) : null}
          <SelectField name="departmentId" label="Department" options={departmentOptions} required />
          <SelectField
            name="designationId"
            label="Designation"
            options={designationOptions}
            required
            onValueChange={(value) => {
              form.setValue(
                'designation',
                designationOptions.find((item) => item.value === value)?.label ?? '',
              );
            }}
          />
          <SelectField name="shiftId" label="Shift" options={shiftOptions} required />
          <SelectField name="locationId" label="Location" options={locationOptions} />
          <SelectField
            name="reportingManagerId"
            label="Reporting manager"
            options={managerOptions}
          />
          <CustomFields definitions={jobCustom} />
        </>
      ),
    });

    if (showSalary) {
      list.push({
        id: 'pay',
        title: 'Compensation',
        description: 'Pay recorded on the employee profile.',
        required: isRequired('salary') ? ['salary'] : [],
        content: (
          <TextField
            name="salary"
            type="number"
            label={labelFor('salary', 'Annual salary')}
            required={isRequired('salary')}
          />
        ),
      });
    }

    if (otherCustomFields.length > 0) {
      list.push({
        id: 'more',
        title: 'Additional information',
        description: 'Extra fields configured for this company.',
        required: requiredCustom(otherCustomFields),
        content: <CustomFields definitions={otherCustomFields} />,
      });
    }

    list.push({
      id: 'review',
      title: 'Review & submit',
      description: 'Check the record, then save it.',
      required: [],
      content: null,
    });

    return list;
  }, [
    bloodGroup,
    clearJobScopedFields,
    departmentOptions,
    designationOptions,
    isCreate,
    isEnabled,
    isRequired,
    jobCustom,
    labelFor,
    legalEntities,
    legalEntityOptions,
    locationOptions,
    managerOptions,
    orgOptions,
    otherCustomFields,
    roleOptions,
    personalCustom,
    shiftOptions,
    showSalary,
    form,
    useHierarchy,
  ]);

  const current = steps[stepIndex] ?? steps[0];
  const tracked = steps.filter((step) => step.id !== 'review').flatMap((step) => step.required);
  const completedFields = tracked.filter((path) => hasValue(readPath(values, path))).length;
  const percent = tracked.length === 0 ? 0 : Math.round((completedFields / tracked.length) * 100);
  const messages = submitCount > 0 ? collectMessages(errors as FieldErrors) : [];

  const submit = form.handleSubmit(async (payload) => {
    try {
      await onSubmit(payload);
    } catch (error) {
      applyServerErrors(error);
    }
  });

  const goNext = async () => {
    if (!current) return;
    if (current.id === 'job' && useHierarchy && !String(form.getValues('legalEntityId') ?? '').trim()) {
      form.setError('legalEntityId', { type: 'manual', message: 'Choose a legal entity' });
      return;
    }
    if (current.required.length > 0) {
      const valid = await form.trigger(current.required as never);
      if (!valid) return;
    }
    setStepIndex((index) => Math.min(index + 1, steps.length - 1));
  };

  if (!current) return null;

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
          <CircularProgress value={percent} />
          <ol className="grid flex-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const done =
                step.id !== 'review' &&
                step.required.every((path) => hasValue(readPath(values, path)));
              return (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => setStepIndex(index)}
                    className={cn(
                      'flex w-full flex-col rounded-lg border px-3 py-2 text-left text-sm',
                      index === stepIndex && 'border-primary bg-primary/5',
                    )}
                  >
                    <span className="text-[11px] text-muted-foreground">
                      Step {index + 1}
                      {done ? ' · Done' : index === stepIndex ? ' · Current' : ' · Pending'}
                    </span>
                    <span className="font-medium">{step.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {current.id === 'review' ? (
          <FormSection title="Review & submit" description={current.description}>
            <div className="space-y-2 text-sm sm:col-span-2">
              <p>
                {completedFields} of {tracked.length} required fields are filled ({percent}%).
              </p>
              <p className="text-muted-foreground">
                Documents are added from the employee profile after this record is saved.
              </p>
              {messages.length > 0 && (
                <ul className="list-disc space-y-1 pl-4 text-destructive">
                  {messages.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              )}
            </div>
          </FormSection>
        ) : (
          <FormSection title={current.title} description={current.description}>
            {current.content}
          </FormSection>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setStepIndex((index) => Math.max(0, index - 1))}
            disabled={stepIndex === 0}
          >
            Previous
          </Button>
          {current.id === 'review' ? (
            <FormActions submitLabel={submitLabel} pending={pending} onCancel={onCancel} />
          ) : (
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="button" onClick={() => void goNext()}>
                Next
              </Button>
            </div>
          )}
        </div>
      </form>
      <UnsavedChangesDialog blocker={blocker} />
    </FormProvider>
  );
}
