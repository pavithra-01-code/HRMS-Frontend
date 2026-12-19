import { useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { DeleteIconButton } from '@/components/common/EditDeleteIconButtons';
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { AddressDto, ProfileLookups, UpdateProfile } from '@/services/hrms/profile';
import { cn } from '@/utils/cn';

import { FormField } from './profileUi';
import { nativeFieldClass, toISODate } from './profileFormat';
import type { ProfileFieldDef, RecordSection } from './profileSections';

const emptyAddress = (): AddressDto => ({});

const GENDERS = ['', 'Male', 'Female', 'Other'];
const MARITAL = ['', 'Single', 'Married', 'Divorced', 'Widowed'];
const BLOOD = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const EMPLOYMENT_TYPES = ['FullTime', 'PartTime', 'Contract', 'Intern'];
const EMPLOYMENT_STATUSES = ['Active', 'Probation', 'Confirmed', 'Resigned', 'Terminated'];

function NativeSelect({
  value,
  onChange,
  options,
  labels,
}: {
  value?: string | null;
  onChange: (value: string) => void;
  options: string[];
  labels?: Record<string, string>;
}) {
  return (
    <select className={nativeFieldClass} value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <option key={option || 'blank'} value={option}>
          {labels?.[option] ?? (option || 'Select…')}
        </option>
      ))}
    </select>
  );
}

function LookupSelect({
  value,
  options,
  onChange,
}: {
  value?: string | null;
  options: Array<{ id: string; name: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <select className={nativeFieldClass} value={value ?? ''} onChange={(event) => onChange(event.target.value)}>
          <option value="">Select…</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}

function AddressFields({
  value,
  onChange,
}: {
  value: AddressDto;
  onChange: (key: keyof AddressDto, next: string) => void;
}) {
  return (
    <>
      <FormField label="Address line 1" wide>
        <Input
          placeholder="House / street"
          value={value.line1 ?? ''}
          onChange={(event) => onChange('line1', event.target.value)}
        />
      </FormField>
      <FormField label="Address line 2" wide>
        <Input
          placeholder="Area / landmark"
          value={value.line2 ?? ''}
          onChange={(event) => onChange('line2', event.target.value)}
        />
      </FormField>
      <FormField label="City">
        <Input placeholder="City" value={value.city ?? ''} onChange={(event) => onChange('city', event.target.value)} />
      </FormField>
      <FormField label="State">
        <Input placeholder="State" value={value.state ?? ''} onChange={(event) => onChange('state', event.target.value)} />
      </FormField>
      <FormField label="Postal code">
        <Input
          placeholder="6-digit PIN"
          value={value.postalCode ?? ''}
          onChange={(event) => onChange('postalCode', event.target.value)}
        />
      </FormField>
      <FormField label="Country">
        <Input
          placeholder="e.g. India"
          value={value.country ?? ''}
          onChange={(event) => onChange('country', event.target.value)}
        />
      </FormField>
    </>
  );
}

export function PersonalEditDialog({
  open,
  busy,
  canEditHr,
  initial,
  lookups,
  onClose,
  onSave,
  onPhoto,
}: {
  open: boolean;
  busy: boolean;
  canEditHr: boolean;
  initial: UpdateProfile;
  lookups?: ProfileLookups;
  onClose: () => void;
  onSave: (value: UpdateProfile) => void;
  onPhoto: (file: File) => void;
}) {
  const [form, setForm] = useState(initial);

  function setPersonal<K extends keyof UpdateProfile>(key: K, value: UpdateProfile[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  function setPresent(key: keyof AddressDto, value: string) {
    setForm((current) => {
      const present = { ...current.presentAddress, [key]: value };
      return {
        ...current,
        presentAddress: present,
        permanentAddress: current.sameAsPresentAddress ? present : current.permanentAddress,
      };
    });
  }
  function setPermanent(key: keyof AddressDto, value: string) {
    setForm((current) => ({
      ...current,
      permanentAddress: { ...current.permanentAddress, [key]: value },
    }));
  }

  const married = form.maritalStatus === 'Married';

  return (
    <CompactFormSheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Edit personal details"
      description={
        canEditHr
          ? 'Update personal and organization fields.'
          : 'Job title and employee code stay with HR.'
      }
      width="2xl"
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={() =>
              onSave({
                ...form,
                weddingAnniversary: married ? form.weddingAnniversary : null,
              })
            }
          >
            {busy ? 'Saving…' : 'Save Changes'}
          </Button>
        </>
      }
    >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-6">
            <section className="space-y-3">
              <h4 className="text-sm font-semibold">Basic details</h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <FormField label="First name" required>
                  <Input
                    placeholder="First name"
                    value={form.firstName ?? ''}
                    onChange={(event) => setPersonal('firstName', event.target.value)}
                  />
                </FormField>
                <FormField label="Middle name">
                  <Input
                    placeholder="Middle name"
                    value={form.middleName ?? ''}
                    onChange={(event) => setPersonal('middleName', event.target.value)}
                  />
                </FormField>
                <FormField label="Last name" required>
                  <Input
                    placeholder="Last name"
                    value={form.lastName ?? ''}
                    onChange={(event) => setPersonal('lastName', event.target.value)}
                  />
                </FormField>
                <FormField label="Work email">
                  <Input
                    type="email"
                    placeholder="name@company.com"
                    value={form.email ?? ''}
                    onChange={(event) => setPersonal('email', event.target.value)}
                  />
                </FormField>
                <FormField label="Personal email">
                  <Input
                    type="email"
                    placeholder="name@email.com"
                    value={form.personalEmail ?? ''}
                    onChange={(event) => setPersonal('personalEmail', event.target.value)}
                  />
                </FormField>
                <FormField label="Phone">
                  <Input
                    placeholder="10-digit mobile"
                    value={form.phone ?? ''}
                    onChange={(event) => setPersonal('phone', event.target.value)}
                  />
                </FormField>
                <FormField label="Work phone">
                  <Input
                    placeholder="Work phone"
                    value={form.workPhone ?? ''}
                    onChange={(event) => setPersonal('workPhone', event.target.value)}
                  />
                </FormField>
                <FormField label="Extension">
                  <Input
                    placeholder="Ext."
                    value={form.workExtension ?? ''}
                    onChange={(event) => setPersonal('workExtension', event.target.value)}
                  />
                </FormField>
                <FormField label="Date of birth">
                  <Input
                    type="date"
                    placeholder="Select date of birth"
                    value={toISODate(form.dateOfBirth)}
                    onChange={(event) => setPersonal('dateOfBirth', event.target.value)}
                  />
                </FormField>
                <FormField label="Gender">
                  <NativeSelect
                    value={form.gender}
                    options={GENDERS}
                    onChange={(value) => setPersonal('gender', value)}
                  />
                </FormField>
                <FormField label="Marital status">
                  <NativeSelect
                    value={form.maritalStatus}
                    options={MARITAL}
                    onChange={(value) => setPersonal('maritalStatus', value)}
                  />
                </FormField>
                <FormField label="Nationality">
                  <Input
                    placeholder="e.g. Indian"
                    value={form.nationality ?? ''}
                    onChange={(event) => setPersonal('nationality', event.target.value)}
                  />
                </FormField>
                <FormField label="Blood group">
                  <NativeSelect
                    value={form.bloodGroup}
                    options={BLOOD}
                    onChange={(value) => setPersonal('bloodGroup', value)}
                  />
                </FormField>
                <FormField label="Wedding anniversary">
                  <Input
                    type="date"
                    placeholder="Select anniversary"
                    disabled={!married}
                    value={married ? toISODate(form.weddingAnniversary) : ''}
                    onChange={(event) => setPersonal('weddingAnniversary', event.target.value)}
                  />
                </FormField>
                <FormField label="Father / spouse name">
                  <Input
                    placeholder="Full name"
                    value={form.fatherOrSpouseName ?? ''}
                    onChange={(event) => setPersonal('fatherOrSpouseName', event.target.value)}
                  />
                </FormField>
                <FormField label="Upload photo">
                  <Input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) onPhoto(file);
                      event.target.value = '';
                    }}
                  />
                </FormField>
              </div>
            </section>

            <section className="space-y-3">
              <h4 className="text-sm font-semibold">Present address</h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <AddressFields value={form.presentAddress ?? emptyAddress()} onChange={setPresent} />
              </div>
              <label className="inline-flex h-9 cursor-pointer items-center gap-2.5 rounded-md border border-input bg-background px-3 text-sm dark:bg-input/30">
                <Checkbox
                  checked={form.sameAsPresentAddress}
                  onCheckedChange={(checked) => {
                    const same = checked === true;
                    setForm((current) => ({
                      ...current,
                      sameAsPresentAddress: same,
                      permanentAddress: same ? current.presentAddress : current.permanentAddress,
                    }));
                  }}
                />
                Same as present address
              </label>
            </section>

            {form.sameAsPresentAddress ? null : (
              <section className="space-y-3">
                <h4 className="text-sm font-semibold">Permanent address</h4>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <AddressFields value={form.permanentAddress ?? emptyAddress()} onChange={setPermanent} />
                </div>
              </section>
            )}

            {canEditHr ? (
              <section className="space-y-3">
                <h4 className="text-sm font-semibold">Organization</h4>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label="Department">
                    <LookupSelect
                      value={form.departmentId}
                      options={lookups?.departments ?? []}
                      onChange={(value) => setPersonal('departmentId', value)}
                    />
                  </FormField>
                  <FormField label="Designation">
                    <LookupSelect
                      value={form.designationId}
                      options={lookups?.designations ?? []}
                      onChange={(value) => setPersonal('designationId', value)}
                    />
                  </FormField>
                  <FormField label="Branch">
                    <LookupSelect
                      value={form.branchId}
                      options={lookups?.branches ?? []}
                      onChange={(value) => setPersonal('branchId', value)}
                    />
                  </FormField>
                  <FormField label="Shift">
                    <LookupSelect
                      value={form.shiftId}
                      options={lookups?.shifts ?? []}
                      onChange={(value) => setPersonal('shiftId', value)}
                    />
                  </FormField>
                  <FormField label="Reporting manager">
                    <LookupSelect
                      value={form.reportingManagerId}
                      options={lookups?.managers ?? []}
                      onChange={(value) => setPersonal('reportingManagerId', value)}
                    />
                  </FormField>
                  <FormField label="Secondary manager">
                    <LookupSelect
                      value={form.secondaryManagerId}
                      options={lookups?.managers ?? []}
                      onChange={(value) => setPersonal('secondaryManagerId', value)}
                    />
                  </FormField>
                  <FormField label="Location">
                    <Input
                      placeholder="e.g. Chennai"
                      value={form.location ?? ''}
                      onChange={(event) => setPersonal('location', event.target.value)}
                    />
                  </FormField>
                  <FormField label="Join date">
                    <Input
                      type="date"
                      placeholder="Select join date"
                      value={toISODate(form.joinDate)}
                      onChange={(event) => setPersonal('joinDate', event.target.value)}
                    />
                  </FormField>
                  <FormField label="Confirmation date">
                    <Input
                      type="date"
                      placeholder="Select confirmation date"
                      value={toISODate(form.confirmationDate)}
                      onChange={(event) => setPersonal('confirmationDate', event.target.value)}
                    />
                  </FormField>
                  <FormField label="Probation end">
                    <Input
                      type="date"
                      placeholder="Select probation end"
                      value={toISODate(form.probationEndDate)}
                      onChange={(event) => setPersonal('probationEndDate', event.target.value)}
                    />
                  </FormField>
                  <FormField label="Employment type">
                    <NativeSelect
                      value={form.employmentType}
                      options={['', ...EMPLOYMENT_TYPES]}
                      onChange={(value) => setPersonal('employmentType', value)}
                    />
                  </FormField>
                  <FormField label="Employment status">
                    <NativeSelect
                      value={form.employmentStatus}
                      options={['', ...EMPLOYMENT_STATUSES]}
                      onChange={(value) => setPersonal('employmentStatus', value)}
                    />
                  </FormField>
                </div>
              </section>
            ) : (
              <p className="text-sm text-muted-foreground">Employment details can only be changed by HR.</p>
            )}
          </div>
        </div>
    </CompactFormSheet>
  );
}

export function RecordEditDialog({
  section,
  initial,
  busy,
  onClose,
  onSave,
  onDelete,
}: {
  section: RecordSection;
  initial: Record<string, unknown> | null;
  busy: boolean;
  onClose: () => void;
  onSave: (value: Record<string, unknown>) => void;
  onDelete?: () => void;
}) {
  const [form, setForm] = useState<Record<string, unknown>>(initial ?? {});
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <CompactFormSheet
        open
        onOpenChange={(next) => !next && onClose()}
        title={initial?.id ? `Edit ${section.title}` : `Add ${section.title}`}
        description={section.dialogHint}
        width="2xl"
        footer={
          <>
            {onDelete ? (
              <DeleteIconButton onClick={() => setConfirmDelete(true)} disabled={busy} />
            ) : null}
            <div className={cn('flex flex-1 flex-col-reverse gap-2 sm:flex-row sm:justify-end', onDelete && 'ml-auto')}>
              <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                Cancel
              </Button>
              <Button type="button" disabled={busy} onClick={() => onSave(form)}>
                {busy ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </>
        }
      >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {section.fields.map((field) => (
                <RecordField
                  key={field.id}
                  field={field}
                  value={form[field.id]}
                  existingFile={typeof initial?.fileUrl === 'string' ? String(initial.fileUrl) : null}
                  onChange={(value) => setForm((current) => ({ ...current, [field.id]: value }))}
                />
              ))}
            </div>
          </div>
      </CompactFormSheet>
      {onDelete ? (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Delete this record?"
          description="This removes the record from your profile."
          confirmLabel="Delete"
          destructive
          onConfirm={onDelete}
        />
      ) : null}
    </>
  );
}

function RecordField({
  field,
  value,
  existingFile,
  onChange,
}: {
  field: ProfileFieldDef;
  value: unknown;
  existingFile?: string | null;
  onChange: (value: unknown) => void;
}) {
  if (field.type === 'checkbox') {
    return (
      <div className="col-span-full rounded-lg border bg-muted/30 px-3 py-3">
        <label className="flex items-start gap-3 text-sm">
          <Checkbox
            className="mt-0.5"
            checked={value === true}
            onCheckedChange={(checked) => onChange(checked === true)}
          />
          <span>
            <span className="font-medium">{field.label}</span>
            {field.hint ? <span className="mt-0.5 block text-xs text-muted-foreground">{field.hint}</span> : null}
          </span>
        </label>
      </div>
    );
  }
  if (field.type === 'select') {
    return (
      <FormField label={field.label} required={field.required} wide={field.wide}>
        <NativeSelect
          value={typeof value === 'string' ? value : ''}
          options={field.options ?? ['']}
          onChange={onChange}
        />
      </FormField>
    );
  }
  if (field.type === 'textarea') {
    return (
      <FormField label={field.label} required={field.required} wide>
        <Textarea
          placeholder={field.placeholder ?? field.label}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
        />
      </FormField>
    );
  }
  if (field.type === 'file') {
    const file = value instanceof File ? value : null;
    return (
      <FormField label={field.label} wide>
        <label className="flex h-10 cursor-pointer items-center justify-between gap-3 rounded-md border border-dashed border-input bg-background px-3 text-sm dark:bg-input/30">
          <span className="min-w-0 truncate text-muted-foreground">
            {file?.name || (existingFile ? 'A file is already attached' : 'No file chosen')}
          </span>
          <span className="shrink-0 font-medium text-primary">Browse</span>
          <input
            type="file"
            className="sr-only"
            onChange={(event) => {
              const next = event.target.files?.[0];
              onChange(next ?? null);
            }}
          />
        </label>
        {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
      </FormField>
    );
  }
  return (
    <FormField label={field.label} required={field.required} wide={field.wide}>
      <Input
        type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
        placeholder={
          field.placeholder ??
          (field.type === 'date' ? `Select ${field.label.toLowerCase()}` : field.label)
        }
        value={field.type === 'date' ? toISODate(typeof value === 'string' ? value : '') : value == null ? '' : String(value)}
        onChange={(event) => onChange(event.target.value)}
      />
      {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
    </FormField>
  );
}
