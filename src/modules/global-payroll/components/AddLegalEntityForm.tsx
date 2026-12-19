import { useEffect, useMemo, useState } from 'react';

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
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { GlobalPayrollLegalEntityDetail } from '@/services/hrms/globalPayroll';

import {
  FINANCIAL_YEAR_OPTIONS,
  PAYROLL_FREQUENCIES,
} from '../constants/globalPayroll.constants';
import {
  useGlobalPayrollCountries,
  useGlobalPayrollOrganizations,
  useSaveGlobalPayrollLegalEntity,
} from '../hooks/useGlobalPayroll';

type FormState = {
  organizationId: string;
  code: string;
  name: string;
  countryCode: string;
  stateProvince: string;
  registrationNumber: string;
  currencyCode: string;
  timeZoneId: string;
  financialYear: string;
  payrollFrequency: string;
  address: string;
  status: string;
};

const EMPTY: FormState = {
  organizationId: '',
  code: '',
  name: '',
  countryCode: 'IN',
  stateProvince: '',
  registrationNumber: '',
  currencyCode: 'INR',
  timeZoneId: 'Asia/Kolkata',
  financialYear: 'April-March',
  payrollFrequency: 'Monthly',
  address: '',
  status: 'Active',
};

interface AddLegalEntityFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: GlobalPayrollLegalEntityDetail | null;
  onSaved: (entity: GlobalPayrollLegalEntityDetail) => void;
}

export function AddLegalEntityForm({
  open,
  onOpenChange,
  editing,
  onSaved,
}: AddLegalEntityFormProps) {
  const organizations = useGlobalPayrollOrganizations();
  const countries = useGlobalPayrollCountries();
  const save = useSaveGlobalPayrollLegalEntity();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        organizationId: editing.organizationId,
        code: editing.code,
        name: editing.name,
        countryCode: editing.countryCode,
        stateProvince: editing.stateProvince ?? '',
        registrationNumber: editing.registrationNumber ?? '',
        currencyCode: editing.currencyCode,
        timeZoneId: editing.timeZoneId ?? '',
        financialYear: editing.financialYear ?? 'April-March',
        payrollFrequency: editing.payrollFrequency ?? 'Monthly',
        address: editing.address ?? '',
        status: editing.status || 'Active',
      });
    } else {
      const firstOrg = organizations.data?.[0]?.id ?? '';
      setForm({ ...EMPTY, organizationId: firstOrg });
    }
    setError(null);
  }, [open, editing, organizations.data]);

  const countryOptions = useMemo(() => countries.data ?? [], [countries.data]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function onCountryChange(code: string) {
    const option = countryOptions.find((row) => row.code === code);
    setForm((prev) => ({
      ...prev,
      countryCode: code,
      currencyCode: option?.defaultCurrency ?? prev.currencyCode,
      timeZoneId: option?.defaultTimeZone ?? prev.timeZoneId,
    }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const saved = await save.mutateAsync({
        id: editing?.id,
        organizationId: form.organizationId,
        code: form.code.trim(),
        name: form.name.trim(),
        countryCode: form.countryCode,
        stateProvince: form.stateProvince.trim() || null,
        registrationNumber: form.registrationNumber.trim() || null,
        currencyCode: form.currencyCode,
        timeZoneId: form.timeZoneId.trim() || null,
        financialYear: form.financialYear || null,
        payrollFrequency: form.payrollFrequency || null,
        address: form.address.trim() || null,
        status: form.status,
      });
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[460px]">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle className="text-base">
            {editing ? 'Edit Legal Entity' : 'Add Legal Entity'}
          </SheetTitle>
          <SheetDescription className="text-xs">
            Create a legal entity under an organization. Configuration starts incomplete until
            mandatory sections are completed.
          </SheetDescription>
        </SheetHeader>

        <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
            <Field label="Organization">
              <Select
                value={form.organizationId}
                onValueChange={(value) => patch('organizationId', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select organization" />
                </SelectTrigger>
                <SelectContent>
                  {(organizations.data ?? []).map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Legal Entity Code">
                <Input
                  value={form.code}
                  onChange={(e) => patch('code', e.target.value)}
                  placeholder="LE-IND-003"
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

            <Field label="Legal Entity Name">
              <Input
                value={form.name}
                onChange={(e) => patch('name', e.target.value)}
                placeholder="ABC Tech India Pvt Ltd"
                required
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Country">
                <Select value={form.countryCode} onValueChange={onCountryChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {countryOptions.map((country) => (
                      <SelectItem key={country.code} value={country.code}>
                        {country.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="State / Province">
                <Input
                  value={form.stateProvince}
                  onChange={(e) => patch('stateProvince', e.target.value)}
                  placeholder="Karnataka"
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Payroll Currency">
                <Input
                  value={form.currencyCode}
                  onChange={(e) => patch('currencyCode', e.target.value.toUpperCase())}
                  maxLength={3}
                  required
                />
              </Field>
              <Field label="Time Zone">
                <Input
                  value={form.timeZoneId}
                  onChange={(e) => patch('timeZoneId', e.target.value)}
                  placeholder="Asia/Kolkata"
                />
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Financial Year">
                <Select
                  value={form.financialYear}
                  onValueChange={(value) => patch('financialYear', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FINANCIAL_YEAR_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Payroll Frequency">
                <Select
                  value={form.payrollFrequency}
                  onValueChange={(value) => patch('payrollFrequency', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYROLL_FREQUENCIES.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field label="Registration Number">
              <Input
                value={form.registrationNumber}
                onChange={(e) => patch('registrationNumber', e.target.value)}
              />
            </Field>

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
            <Button type="submit" disabled={save.isPending || !form.organizationId}>
              {save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create legal entity'}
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
