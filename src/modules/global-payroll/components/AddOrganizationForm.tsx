import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  GlobalPayrollOrganization,
  GlobalPayrollOrganizationDetail,
} from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollCountries,
  useGlobalPayrollOrganizations,
  useSaveGlobalPayrollOrganization,
} from '../hooks/useGlobalPayroll';

const ORG_TYPES = ['Corporate', 'Subsidiary', 'Branch Group', 'Joint Venture'] as const;

type FormState = {
  code: string;
  name: string;
  organizationType: string;
  parentOrganizationId: string;
  primaryContact: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  defaultCurrencyCode: string;
  defaultTimeZoneId: string;
  status: string;
};

const EMPTY: FormState = {
  code: '',
  name: '',
  organizationType: 'Corporate',
  parentOrganizationId: 'none',
  primaryContact: '',
  contactEmail: '',
  contactPhone: '',
  address: '',
  defaultCurrencyCode: 'INR',
  defaultTimeZoneId: 'Asia/Kolkata',
  status: 'Active',
};

interface AddOrganizationFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Stable id while detail query loads — keeps the sheet in edit mode. */
  editingId?: string | null;
  editing?: GlobalPayrollOrganizationDetail | null;
  onSaved: (org: GlobalPayrollOrganizationDetail) => void;
}

export function AddOrganizationForm({
  open,
  onOpenChange,
  editingId = null,
  editing,
  onSaved,
}: AddOrganizationFormProps) {
  const save = useSaveGlobalPayrollOrganization();
  const countries = useGlobalPayrollCountries();
  const organizations = useGlobalPayrollOrganizations();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [codeTouched, setCodeTouched] = useState(false);
  const isEdit = Boolean(editingId || editing?.id);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        code: editing.code,
        name: editing.name,
        organizationType: editing.organizationType || 'Corporate',
        parentOrganizationId: editing.parentOrganizationId || 'none',
        primaryContact: editing.primaryContact ?? '',
        contactEmail: editing.contactEmail ?? '',
        contactPhone: editing.contactPhone ?? '',
        address: editing.address ?? '',
        defaultCurrencyCode: editing.defaultCurrencyCode || 'INR',
        defaultTimeZoneId: editing.defaultTimeZoneId || 'Asia/Kolkata',
        status: editing.status || 'Active',
      });
      setCodeTouched(true);
    } else if (!editingId) {
      // Create mode only — do not wipe an in-flight edit while detail loads.
      setForm(EMPTY);
      setCodeTouched(false);
    }
    setError(null);
  }, [open, editing, editingId]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function suggestCode(name: string): string {
    const slug = name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
    return slug || '';
  }

  function onNameChange(value: string) {
    setForm((prev) => ({
      ...prev,
      name: value,
      code: !isEdit && !codeTouched ? suggestCode(value) : prev.code,
    }));
  }

  function onCurrencyChange(currency: string) {
    const match = (countries.data ?? []).find((c) => c.defaultCurrency === currency);
    setForm((prev) => ({
      ...prev,
      defaultCurrencyCode: currency,
      defaultTimeZoneId: match?.defaultTimeZone ?? prev.defaultTimeZoneId,
    }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const saved = await save.mutateAsync({
        id: editing?.id ?? editingId ?? undefined,
        code: form.code.trim(),
        name: form.name.trim(),
        organizationType: form.organizationType,
        parentOrganizationId:
          form.parentOrganizationId === 'none' ? null : form.parentOrganizationId,
        primaryContact: form.primaryContact.trim() || null,
        contactEmail: form.contactEmail.trim() || null,
        contactPhone: form.contactPhone.trim() || null,
        address: form.address.trim() || null,
        defaultCurrencyCode: form.defaultCurrencyCode.trim().toUpperCase() || null,
        defaultTimeZoneId: form.defaultTimeZoneId.trim() || null,
        status: form.status,
      });
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const parentOptions = (organizations.data ?? []).filter(
    (org: GlobalPayrollOrganization) => org.id !== (editing?.id ?? editingId),
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[460px]">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle className="text-base">
            {isEdit ? 'Edit Organization' : 'Add Organization'}
          </SheetTitle>
          <SheetDescription className="text-xs">
            {isEdit
              ? 'Update the corporate organization that owns one or more legal entities.'
              : 'Create a corporate organization that can own one or more legal entities.'}
          </SheetDescription>
        </SheetHeader>

        <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
            <Field label="Organization Name *">
              <Input
                value={form.name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="ABC Technologies"
                required
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Organization Code *">
                <Input
                  value={form.code}
                  onChange={(e) => {
                    setCodeTouched(true);
                    patch('code', e.target.value);
                  }}
                  placeholder="ABC-TECH"
                  required
                />
              </Field>
              <Field label="Status">
                <Select value={form.status} onValueChange={(value) => patch('status', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Organization Type">
                <Select
                  value={form.organizationType}
                  onValueChange={(value) => patch('organizationType', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORG_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Parent Organization">
                <Select
                  value={form.parentOrganizationId}
                  onValueChange={(value) => patch('parentOrganizationId', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {parentOptions.map((org) => (
                      <SelectItem key={org.id} value={org.id}>
                        {org.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Primary Contact">
              <Input
                value={form.primaryContact}
                onChange={(e) => patch('primaryContact', e.target.value)}
                placeholder="Mr. Ravi Kumar"
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Contact Email">
                <Input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => patch('contactEmail', e.target.value)}
                  placeholder="ravi.kumar@abctech.com"
                />
              </Field>
              <Field label="Contact Phone">
                <Input
                  value={form.contactPhone}
                  onChange={(e) => patch('contactPhone', e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Default Reporting Currency">
                <Select
                  value={form.defaultCurrencyCode}
                  onValueChange={onCurrencyChange}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(countries.data ?? []).map((country) => (
                      <SelectItem key={country.code} value={country.defaultCurrency}>
                        {country.defaultCurrency} ({country.name})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Default Time Zone">
                <Input
                  value={form.defaultTimeZoneId}
                  onChange={(e) => patch('defaultTimeZoneId', e.target.value)}
                  placeholder="Asia/Kolkata"
                />
              </Field>
            </div>

            <Field label="Address">
              <Textarea
                value={form.address}
                onChange={(e) => patch('address', e.target.value)}
                rows={3}
              />
            </Field>

            {error ? (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
                {error}
              </p>
            ) : null}
          </div>

          <SheetFooter className="flex-row justify-end gap-2 border-t px-4 py-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Saving…' : isEdit ? 'Save changes' : 'Create organization'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </label>
  );
}
