import { useQueryClient } from '@tanstack/react-query';
import { Plus, Shield, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { EditIconButton } from '@/components/common/EditDeleteIconButtons';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useEssBank,
  useEssIdentity,
  useEssSaveBank,
  useEssSaveIdentity,
  useEssSection,
} from '@/modules/ess/hooks/useEssProfile';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { profileKeys, type AddressDto, type BankProfile, type IdentityProfile, type LanguageRow, type MyProfile } from '@/services/hrms/profile';

import {
  ageFrom,
  cellValue,
  displayDate,
  displayDateTime,
  displayText,
  nativeFieldClass,
  show,
  toISODate,
} from './profileFormat';
import type { RecordSection } from './profileSections';
import { FieldGroup, FormField, ProfileField, ProfilePanel } from './profileUi';

function addressOf(address?: AddressDto) {
  return address;
}

export function PersonalTab({
  profile,
  canEdit,
  onEdit,
}: {
  profile: MyProfile;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const person = profile.personal;
  if (!person) return <ProfilePanel empty={{ title: 'Personal details are not available yet.' }}>{null}</ProfilePanel>;
  const name = [person.firstName, person.middleName, person.lastName].filter(Boolean).join(' ');
  return (
    <ProfilePanel
      title="Personal details"
      description="How we reach you day to day"
      action={
        canEdit ? (
          <EditIconButton title="Edit details" aria-label="Edit details" onClick={onEdit} />
        ) : null
      }
    >
      <FieldGroup title="Contact">
        <ProfileField label="Full name" value={name} />
        <ProfileField label="Work email" value={person.email} href={person.email ? `mailto:${person.email}` : undefined} />
        <ProfileField
          label="Personal email"
          value={person.personalEmail}
          href={person.personalEmail ? `mailto:${person.personalEmail}` : undefined}
        />
        <ProfileField label="Phone" value={person.phone} href={person.phone ? `tel:${person.phone}` : undefined} />
        <ProfileField label="Work phone" value={person.workPhone} />
        <ProfileField label="Extension" value={person.workExtension} />
      </FieldGroup>
      <FieldGroup title="About you">
        <ProfileField label="Date of birth" value={displayDate(person.dateOfBirth)} />
        <ProfileField label="Age" value={ageFrom(person.dateOfBirth)} />
        <ProfileField label="Gender" value={person.gender} />
        <ProfileField label="Marital status" value={person.maritalStatus} />
        <ProfileField label="Nationality" value={person.nationality} />
        <ProfileField label="Blood group" value={person.bloodGroup} />
        <ProfileField label="Wedding anniversary" value={displayDate(person.weddingAnniversary)} />
        <ProfileField label="Father / spouse" value={person.fatherOrSpouseName} />
      </FieldGroup>
      <AddressBlock title="Present address" address={addressOf(person.presentAddress)} />
      {person.sameAsPresentAddress ? (
        <FieldGroup title="Permanent address">
          <ProfileField label="Same as present" value="Yes" />
        </FieldGroup>
      ) : (
        <AddressBlock title="Permanent address" address={addressOf(person.permanentAddress)} />
      )}
    </ProfilePanel>
  );
}

function AddressBlock({ title, address }: { title: string; address?: AddressDto }) {
  return (
    <FieldGroup title={title}>
      <ProfileField label="Address line 1" value={address?.line1} />
      <ProfileField label="Address line 2" value={address?.line2} />
      <ProfileField label="City" value={address?.city} />
      <ProfileField label="State" value={address?.state} />
      <ProfileField label="Postal code" value={address?.postalCode} />
      <ProfileField label="Country" value={address?.country} />
    </FieldGroup>
  );
}

export function WorkTab({ profile }: { profile: MyProfile }) {
  const job = profile.professional;
  const header = profile.header;
  if (!job && !header) return <ProfilePanel empty={{ title: 'Work details are not available yet.' }}>{null}</ProfilePanel>;
  return (
    <ProfilePanel
      title="Work details"
      description="Managed by HR — you can view, not change"
      action={<StatusBadge label="Read only" tone="neutral" dot={false} />}
    >
      <FieldGroup title="Role & organization">
        <ProfileField label="Employee code" value={job?.employeeCode || header?.employeeCode} />
        <ProfileField label="Designation" value={job?.designationName || header?.designation} />
        <ProfileField label="Department" value={job?.departmentName || header?.department} />
        <ProfileField label="Branch" value={job?.branchName} />
        <ProfileField label="Shift" value={job?.shiftName} />
        <ProfileField label="Location" value={header?.location || job?.location} />
        <ProfileField label="Reporting manager" value={job?.reportingManagerName} />
        <ProfileField label="Secondary manager" value={job?.secondaryManagerName} />
      </FieldGroup>
      <FieldGroup title="Employment">
        <ProfileField label="Employment type" value={displayText(header?.employmentType || job?.employmentType)} />
        <ProfileField label="Status" value={displayText(job?.employmentStatus || header?.employmentStatus)} />
        <ProfileField label="Join date" value={displayDate(job?.joinDate || header?.joinDate)} />
        <ProfileField label="Confirmation" value={displayDate(job?.confirmationDate)} />
        <ProfileField label="Probation end" value={displayDate(job?.probationEndDate)} />
        <ProfileField label="Termination" value={displayDate(job?.terminationDate)} />
      </FieldGroup>
    </ProfilePanel>
  );
}

export function IdentityTab({ active }: { active: boolean }) {
  const [wantEdit, setWantEdit] = useState(false);
  const editing = active && wantEdit;
  const queryClient = useQueryClient();
  const query = useEssIdentity(editing, active);
  const save = useEssSaveIdentity();
  const form = query.data;

  function patch(next: IdentityProfile) {
    queryClient.setQueryData([...profileKeys.all, 'identity', true], next);
  }

  if (query.isLoading) return <ProfilePanel title="Identity"><LoadingState variant="spinner" /></ProfilePanel>;
  if (query.isError) {
    return (
      <ProfilePanel title="Identity" empty={{ title: getErrorMessage(query.error) }}>
        {null}
      </ProfilePanel>
    );
  }
  if (!form) return <ProfilePanel title="Identity" empty={{ title: 'Identity details are not available yet.' }}>{null}</ProfilePanel>;

  return (
    <ProfilePanel
      title="Identity"
      description="Government IDs used for payroll and compliance. Numbers stay masked until you edit."
      action={
        form.canEdit ? (
          editing ? (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  setWantEdit(false);
                  void queryClient.removeQueries({ queryKey: [...profileKeys.all, 'identity', true] });
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={save.isPending}
                onClick={async () => {
                  await save.mutateAsync({
                    ...form,
                    aadhaarNumber: form.aadhaarNumber || null,
                    panNumber: form.panNumber || null,
                    uanNumber: form.uanNumber || null,
                    passportNumber: form.passportNumber || null,
                    passportIssueDate: form.passportIssueDate || null,
                    passportExpiryDate: form.passportExpiryDate || null,
                    visaNumber: form.visaNumber || null,
                    visaExpiryDate: form.visaExpiryDate || null,
                    languages: (form.languages ?? []).filter((row) => row.name.trim()),
                  });
                  setWantEdit(false);
                }}
              >
                {save.isPending ? 'Saving…' : 'Save'}
              </Button>
            </div>
          ) : (
            <EditIconButton onClick={() => setWantEdit(true)} />
          )
        ) : null
      }
    >
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Shield className="size-3.5" aria-hidden />
        Sensitive fields are encrypted. Edit to reveal and change them.
      </p>
      {editing ? (
        <IdentityEditor form={form} onChange={patch} />
      ) : (
        <>
          <FieldGroup title="Government IDs">
            <ProfileField label="Aadhaar" value={form.aadhaarNumber} />
            <ProfileField label="PAN" value={form.panNumber} />
            <ProfileField label="UAN" value={form.uanNumber} />
            <ProfileField label="Passport" value={form.passportNumber} />
            <ProfileField label="Passport issued" value={displayDate(form.passportIssueDate)} />
            <ProfileField label="Passport expiry" value={displayDate(form.passportExpiryDate)} />
            <ProfileField label="Visa" value={form.visaNumber} />
            <ProfileField label="Visa expiry" value={displayDate(form.visaExpiryDate)} />
          </FieldGroup>
          <section className="space-y-3">
            <h4 className="text-sm font-semibold">Languages</h4>
            {(form.languages ?? []).length ? (
              <div className="space-y-2">
                {form.languages.map((row) => (
                  <div key={row.name} className="flex flex-wrap items-center gap-2">
                    <span className="min-w-24 text-sm font-medium">{row.name}</span>
                    <LanguageSkillPills read={row.read} write={row.write} speak={row.speak} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">—</p>
            )}
          </section>
        </>
      )}
    </ProfilePanel>
  );
}

function IdentityEditor({
  form,
  onChange,
}: {
  form: IdentityProfile;
  onChange: (next: IdentityProfile) => void;
}) {
  function set(key: keyof IdentityProfile, value: string) {
    onChange({ ...form, [key]: value });
  }
  const languages = form.languages?.length
    ? form.languages
    : [{ name: '', read: false, write: false, speak: false }];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Aadhaar">
          <Input
            placeholder="12-digit Aadhaar"
            value={form.aadhaarNumber ?? ''}
            maxLength={12}
            onChange={(event) => set('aadhaarNumber', event.target.value.replace(/\D/g, '').slice(0, 12))}
          />
        </FormField>
        <FormField label="PAN">
          <Input
            placeholder="ABCDE1234F"
            value={form.panNumber ?? ''}
            maxLength={10}
            onChange={(event) =>
              set('panNumber', event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 10))
            }
          />
        </FormField>
        <FormField label="UAN">
          <Input
            placeholder="12-digit UAN"
            value={form.uanNumber ?? ''}
            maxLength={12}
            onChange={(event) => set('uanNumber', event.target.value.replace(/\D/g, '').slice(0, 12))}
          />
        </FormField>
        <FormField label="Passport number">
          <Input
            placeholder="A1234567"
            value={form.passportNumber ?? ''}
            maxLength={8}
            onChange={(event) =>
              set('passportNumber', event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 8))
            }
          />
        </FormField>
        <FormField label="Passport issued">
          <Input
            type="date"
            placeholder="Select issued date"
            value={toISODate(form.passportIssueDate)}
            onChange={(event) => set('passportIssueDate', event.target.value)}
          />
        </FormField>
        <FormField label="Passport expiry">
          <Input
            type="date"
            placeholder="Select expiry date"
            value={toISODate(form.passportExpiryDate)}
            onChange={(event) => set('passportExpiryDate', event.target.value)}
          />
        </FormField>
        <FormField label="Visa number">
          <Input
            placeholder="Visa number"
            value={form.visaNumber ?? ''}
            maxLength={20}
            onChange={(event) =>
              set('visaNumber', event.target.value.replace(/[^A-Za-z0-9/-]/g, '').toUpperCase().slice(0, 20))
            }
          />
        </FormField>
        <FormField label="Visa expiry">
          <Input
            type="date"
            placeholder="Select expiry date"
            value={toISODate(form.visaExpiryDate)}
            onChange={(event) => set('visaExpiryDate', event.target.value)}
          />
        </FormField>
      </div>
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold">Languages</h4>
            <p className="text-xs text-muted-foreground">Name the language, then mark Read, Write or Speak.</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                ...form,
                languages: [...languages, { name: '', read: false, write: false, speak: false }],
              })
            }
          >
            <Plus />
            Add language
          </Button>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <div className="hidden grid-cols-[18rem_minmax(0,1fr)_2rem] gap-3 border-b bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground sm:grid">
            <span>Language</span>
            <span>Skills</span>
            <span className="sr-only">Remove</span>
          </div>
          <div className="divide-y">
            {languages.map((row, index) => (
              <LanguageEditor
                key={`${row.name}-${index}`}
                row={row}
                canRemove={languages.length > 1}
                onChange={(next) =>
                  onChange({
                    ...form,
                    languages: languages.map((item, itemIndex) => (itemIndex === index ? next : item)),
                  })
                }
                onRemove={() =>
                  onChange({ ...form, languages: languages.filter((_, itemIndex) => itemIndex !== index) })
                }
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const LANGUAGE_SKILLS = [
  { key: 'read', label: 'Read' },
  { key: 'write', label: 'Write' },
  { key: 'speak', label: 'Speak' },
] as const;

function LanguageSkillPills({
  read,
  write,
  speak,
}: {
  read?: boolean;
  write?: boolean;
  speak?: boolean;
}) {
  const active = LANGUAGE_SKILLS.filter((skill) => ({ read, write, speak }[skill.key]));
  if (!active.length) return <span className="text-sm text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {active.map((skill) => (
        <span
          key={skill.key}
          className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground"
        >
          {skill.label}
        </span>
      ))}
    </div>
  );
}

function LanguageEditor({
  row,
  canRemove,
  onChange,
  onRemove,
}: {
  row: LanguageRow;
  canRemove: boolean;
  onChange: (row: LanguageRow) => void;
  onRemove: () => void;
}) {
  return (
    <div className="grid grid-cols-1 items-center gap-3 px-3 py-2.5 sm:grid-cols-[18rem_minmax(0,1fr)_2rem]">
      <Input
        aria-label="Language"
        placeholder="e.g. English"
        value={row.name}
        onChange={(event) =>
          onChange({ ...row, name: event.target.value.replace(/[^A-Za-z\s.-]/g, '').slice(0, 50) })
        }
      />
      <div className="flex flex-wrap gap-2">
        {LANGUAGE_SKILLS.map((skill) => {
          const checked = row[skill.key];
          return (
            <label
              key={skill.key}
              className={cn(
                'inline-flex h-9 cursor-pointer select-none items-center gap-2 rounded-md border px-2.5 text-sm transition-colors',
                checked
                  ? 'border-primary/40 bg-primary/10 text-foreground'
                  : 'border-input bg-background text-muted-foreground hover:bg-accent/60 hover:text-foreground dark:bg-input/20',
              )}
            >
              <Checkbox
                checked={checked}
                onCheckedChange={(value) => onChange({ ...row, [skill.key]: value === true })}
              />
              {skill.label}
            </label>
          );
        })}
      </div>
      {canRemove ? (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          className="justify-self-end text-muted-foreground hover:text-destructive"
          aria-label={`Remove ${row.name || 'language'}`}
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      ) : (
        <span className="hidden sm:block" />
      )}
    </div>
  );
}

export function BankTab({ active }: { active: boolean }) {
  const [wantEdit, setWantEdit] = useState(false);
  const editing = active && wantEdit;
  const queryClient = useQueryClient();
  const query = useEssBank(editing, active);
  const save = useEssSaveBank();
  const form = query.data;

  function patch(next: Partial<BankProfile>) {
    queryClient.setQueryData<BankProfile>([...profileKeys.all, 'bank', true], (current) =>
      current ? { ...current, ...next } : current,
    );
  }

  if (query.isLoading) return <ProfilePanel title="Bank & tax"><LoadingState variant="spinner" /></ProfilePanel>;
  if (query.isError) {
    return (
      <ProfilePanel title="Bank & tax" empty={{ title: getErrorMessage(query.error) }}>
        {null}
      </ProfilePanel>
    );
  }
  if (!form) return <ProfilePanel title="Bank & tax" empty={{ title: 'Bank details are not available yet.' }}>{null}</ProfilePanel>;

  return (
    <ProfilePanel
      title="Bank & tax"
      description="Used for salary credit. Account number stays masked until you edit."
      action={
        form.canEdit ? (
          editing ? (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  setWantEdit(false);
                  void queryClient.removeQueries({ queryKey: [...profileKeys.all, 'bank', true] });
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={save.isPending}
                onClick={async () => {
                  await save.mutateAsync(form);
                  setWantEdit(false);
                }}
              >
                {save.isPending ? 'Saving…' : 'Save'}
              </Button>
            </div>
          ) : (
            <EditIconButton onClick={() => setWantEdit(true)} />
          )
        ) : null
      }
    >
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Shield className="size-3.5" aria-hidden />
        Account number and tax ID are encrypted.
      </p>
      {editing ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Account holder">
            <Input
              placeholder="Account holder name"
              value={form.accountHolderName ?? ''}
              onChange={(event) => patch({ accountHolderName: event.target.value })}
            />
          </FormField>
          <FormField label="Bank">
            <Input
              placeholder="e.g. HDFC Bank"
              value={form.bankName ?? ''}
              onChange={(event) => patch({ bankName: event.target.value })}
            />
          </FormField>
          <FormField label="Branch">
            <Input
              placeholder="Branch name"
              value={form.branch ?? ''}
              onChange={(event) => patch({ branch: event.target.value })}
            />
          </FormField>
          <FormField label="Account type">
            <select
              className={nativeFieldClass}
              value={form.accountType ?? ''}
              onChange={(event) => patch({ accountType: event.target.value })}
            >
              {['', 'Savings', 'Current', 'Salary'].map((option) => (
                <option key={option || 'blank'} value={option}>
                  {option || 'Select…'}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Account number">
            <Input
              placeholder="Account number"
              value={form.accountNumber ?? ''}
              onChange={(event) => patch({ accountNumber: event.target.value })}
            />
          </FormField>
          <FormField label="IFSC">
            <Input
              placeholder="HDFC0001234"
              value={form.ifsc ?? ''}
              onChange={(event) => patch({ ifsc: event.target.value.toUpperCase() })}
            />
          </FormField>
          <FormField label="Tax ID / PAN">
            <Input
              placeholder="ABCDE1234F"
              value={form.taxId ?? ''}
              onChange={(event) => patch({ taxId: event.target.value })}
            />
          </FormField>
        </div>
      ) : (
        <FieldGroup title="Salary account">
          <ProfileField label="Account holder" value={form.accountHolderName} />
          <ProfileField label="Bank" value={form.bankName} />
          <ProfileField label="Branch" value={form.branch} />
          <ProfileField label="Account type" value={form.accountType} />
          <ProfileField label="Account number" value={form.accountNumber} />
          <ProfileField label="IFSC" value={form.ifsc} />
          <ProfileField label="Tax ID" value={form.taxId} />
        </FieldGroup>
      )}
    </ProfilePanel>
  );
}

export function RecordTab({
  section,
  canEdit,
  active,
  onAdd,
  onEdit,
}: {
  section: RecordSection;
  canEdit: boolean;
  active: boolean;
  onAdd: () => void;
  onEdit: (row: Record<string, unknown>) => void;
}) {
  const query = useEssSection<Record<string, unknown>>(section.key, active);
  const rows = query.data ?? [];

  return (
    <ProfilePanel
      title={section.title}
      description={section.hint}
      action={
        canEdit ? (
          <Button type="button" size="sm" onClick={onAdd}>
            <Plus />
            Add {section.title.toLowerCase()}
          </Button>
        ) : null
      }
      empty={
        query.isLoading || query.isError || rows.length
          ? null
          : { title: section.empty, hint: canEdit ? 'Use Add to create the first record.' : undefined }
      }
    >
      {query.isLoading ? <LoadingState variant="spinner" /> : null}
      {query.isError ? <p className="text-sm text-destructive">{getErrorMessage(query.error)}</p> : null}
      {rows.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              {section.columns.map((column) => (
                <TableHead key={column.key}>{column.label}</TableHead>
              ))}
              {canEdit ? <TableHead className="w-20 text-right"> </TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={String(row.id ?? index)}>
                {section.columns.map((column) => (
                  <TableCell key={column.key} className="whitespace-normal">
                    {cellValue(row[column.key], column.kind)}
                  </TableCell>
                ))}
                {canEdit ? (
                  <TableCell className="text-right">
                    <EditIconButton variant="ghost" onClick={() => onEdit(row)} />
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </ProfilePanel>
  );
}

export function HistoryTab({ active }: { active: boolean }) {
  const query = useEssSection<{
    changeType: string;
    effectiveDate: string;
    remarks?: string | null;
    loggedAt: string;
  }>('history', active);
  const rows = query.data ?? [];

  return (
    <ProfilePanel
      title="Employment history"
      description="Job changes logged by HR."
      empty={
        query.isLoading || query.isError || rows.length
          ? null
          : { title: 'No history records found.', hint: 'Promotions and transfers will appear here.' }
      }
    >
      {query.isLoading ? <LoadingState variant="spinner" /> : null}
      {query.isError ? <p className="text-sm text-destructive">{getErrorMessage(query.error)}</p> : null}
      {rows.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Change</TableHead>
              <TableHead>Effective</TableHead>
              <TableHead>Remarks</TableHead>
              <TableHead>Logged</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={`${row.changeType}-${index}`}>
                <TableCell>{show(row.changeType)}</TableCell>
                <TableCell>{displayDate(row.effectiveDate) || '—'}</TableCell>
                <TableCell className="whitespace-normal">{show(row.remarks)}</TableCell>
                <TableCell className="text-muted-foreground">{displayDateTime(row.loggedAt) || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </ProfilePanel>
  );
}
