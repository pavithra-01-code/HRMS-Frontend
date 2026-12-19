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
  GlobalPayrollTemplateDetail,
  SaveGlobalPayrollConfigurationTemplate,
} from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollCountries,
  useGlobalPayrollCountryPack,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizations,
  useSaveGlobalPayrollTemplate,
} from '../hooks/useGlobalPayroll';

const FREQUENCIES = ['Monthly', 'BiWeekly', 'Weekly', 'SemiMonthly'] as const;

type FormState = {
  code: string;
  name: string;
  description: string;
  organizationId: string;
  legalEntityId: string;
  countryCode: string;
  countryPackId: string;
  countryPackVersionId: string;
  currencyCode: string;
  defaultPayrollFrequency: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
};

const EMPTY: FormState = {
  code: '',
  name: '',
  description: '',
  organizationId: '',
  legalEntityId: '',
  countryCode: 'IN',
  countryPackId: '',
  countryPackVersionId: '',
  currencyCode: 'INR',
  defaultPayrollFrequency: 'Monthly',
  effectiveFrom: '',
  effectiveTo: '',
  status: 'Draft',
};

interface AddConfigurationTemplateFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: GlobalPayrollTemplateDetail | null;
  onSaved: (template: GlobalPayrollTemplateDetail) => void;
}

export function AddConfigurationTemplateForm({
  open,
  onOpenChange,
  editing,
  onSaved,
}: AddConfigurationTemplateFormProps) {
  const save = useSaveGlobalPayrollTemplate();
  const organizations = useGlobalPayrollOrganizations();
  const legalEntities = useGlobalPayrollLegalEntities();
  const countries = useGlobalPayrollCountries();
  const countryPacks = useGlobalPayrollCountryPacks();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const selectedPackId = form.countryPackId || null;
  const packDetail = useGlobalPayrollCountryPack(open && selectedPackId ? selectedPackId : null);

  const filteredPacks = useMemo(() => {
    const rows = countryPacks.data ?? [];
    if (!form.countryCode) return rows;
    return rows.filter((p) => p.countryCode === form.countryCode);
  }, [countryPacks.data, form.countryCode]);

  const filteredLegalEntities = useMemo(() => {
    const rows = legalEntities.data ?? [];
    if (!form.organizationId) return [];
    return rows.filter((e) => e.organizationId === form.organizationId);
  }, [legalEntities.data, form.organizationId]);

  const versionOptions = useMemo(() => {
    const pack = packDetail.data;
    if (!pack?.versions?.length) {
      if (pack?.currentVersionId && pack.currentVersionLabel) {
        return [
          {
            id: pack.currentVersionId,
            label: pack.currentVersionLabel,
          },
        ];
      }
      return [];
    }
    return pack.versions.map((v) => ({ id: v.id, label: v.versionLabel }));
  }, [packDetail.data]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editing) {
      setForm({
        code: editing.code,
        name: editing.name,
        description: editing.description ?? '',
        organizationId: editing.organizationId,
        legalEntityId: editing.legalEntityId ?? '',
        countryCode: editing.countryCode,
        countryPackId: editing.countryPackId,
        countryPackVersionId: editing.countryPackVersionId ?? '',
        currencyCode: editing.currencyCode,
        defaultPayrollFrequency: editing.defaultPayrollFrequency ?? 'Monthly',
        effectiveFrom: editing.effectiveFrom?.slice(0, 10) ?? '',
        effectiveTo: editing.effectiveTo?.slice(0, 10) ?? '',
        status: editing.status || 'Draft',
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, editing]);

  useEffect(() => {
    if (!form.countryPackId || !packDetail.data) return;
    const currency = packDetail.data.currencyCode;
    const frequency = packDetail.data.defaultPayrollFrequency ?? form.defaultPayrollFrequency;
    const versionId =
      form.countryPackVersionId ||
      packDetail.data.currentVersionId ||
      versionOptions[0]?.id ||
      '';
    setForm((prev) => ({
      ...prev,
      currencyCode: currency,
      defaultPayrollFrequency: frequency,
      countryPackVersionId: versionId,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync when pack detail loads
  }, [packDetail.data?.id, packDetail.data?.currencyCode]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function onCountryChange(countryCode: string) {
    setForm((prev) => ({
      ...prev,
      countryCode,
      countryPackId: '',
      countryPackVersionId: '',
    }));
  }

  function onPackChange(countryPackId: string) {
    const pack = (countryPacks.data ?? []).find((p) => p.id === countryPackId);
    setForm((prev) => ({
      ...prev,
      countryPackId,
      countryPackVersionId: '',
      currencyCode: pack?.currencyCode ?? prev.currencyCode,
      defaultPayrollFrequency: pack?.defaultPayrollFrequency ?? prev.defaultPayrollFrequency,
    }));
  }

  async function onSubmit() {
    setError(null);
    if (!form.organizationId || !form.countryPackId || !form.code.trim() || !form.name.trim()) {
      setError('Code, name, organization and country pack are required.');
      return;
    }

    const payload: SaveGlobalPayrollConfigurationTemplate = {
      id: editing?.id,
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      organizationId: form.organizationId,
      legalEntityId: form.legalEntityId || null,
      countryCode: form.countryCode,
      countryPackId: form.countryPackId,
      countryPackVersionId: form.countryPackVersionId || null,
      currencyCode: form.currencyCode,
      defaultPayrollFrequency: form.defaultPayrollFrequency,
      effectiveFrom: form.effectiveFrom || null,
      effectiveTo: form.effectiveTo || null,
      status: form.status,
    };

    try {
      const result = await save.mutateAsync(payload);
      onSaved(result);
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-[460px]"
        overlayClassName="bg-black/40"
      >
        <SheetHeader className="space-y-1 border-b px-6 py-4">
          <SheetTitle className="text-base">
            {editing ? 'Edit Configuration Template' : 'Add Configuration Template'}
          </SheetTitle>
          <SheetDescription className="text-xs">
            Templates reference country pack versions and do not modify country packs.
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {error ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs">
              {error}
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="tpl-code">Code</Label>
            <Input
              id="tpl-code"
              value={form.code}
              onChange={(e) => setField('code', e.target.value)}
              placeholder="IN_STANDARD"
              className="h-8 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tpl-name">Name</Label>
            <Input
              id="tpl-name"
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="India Standard Payroll"
              className="h-8 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tpl-desc">Description</Label>
            <Textarea
              id="tpl-desc"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={2}
              className="text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Organization</Label>
            <Select value={form.organizationId} onValueChange={(v) => setField('organizationId', v)}>
              <SelectTrigger className="h-8 text-sm">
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
          </div>

          <div className="space-y-1.5">
            <Label>Legal Entity (optional)</Label>
            <Select
              value={form.legalEntityId || 'none'}
              onValueChange={(v) => setField('legalEntityId', v === 'none' ? '' : v)}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue placeholder="Optional scope" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {filteredLegalEntities.map((le) => (
                  <SelectItem key={le.id} value={le.id}>
                    {le.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Country</Label>
            <Select value={form.countryCode} onValueChange={onCountryChange}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(countries.data ?? []).map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Country Pack</Label>
            <Select value={form.countryPackId} onValueChange={onPackChange}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue placeholder="Select country pack" />
              </SelectTrigger>
              <SelectContent>
                {filteredPacks.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.currentVersionLabel})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Country Pack Version</Label>
            <Select
              value={form.countryPackVersionId || undefined}
              onValueChange={(v) => setField('countryPackVersionId', v)}
              disabled={!form.countryPackId}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue placeholder="Select version" />
              </SelectTrigger>
              <SelectContent>
                {versionOptions.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Input value={form.currencyCode} readOnly className="h-8 bg-muted/40 text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label>Payroll Frequency</Label>
              <Select
                value={form.defaultPayrollFrequency}
                onValueChange={(v) => setField('defaultPayrollFrequency', v)}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FREQUENCIES.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="eff-from">Effective From</Label>
              <Input
                id="eff-from"
                type="date"
                value={form.effectiveFrom}
                onChange={(e) => setField('effectiveFrom', e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eff-to">Effective To</Label>
              <Input
                id="eff-to"
                type="date"
                value={form.effectiveTo}
                onChange={(e) => setField('effectiveTo', e.target.value)}
                className="h-8 text-sm"
              />
            </div>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Configuration templates reference a country pack version for statutory defaults. They do
            not change the underlying country pack.
          </p>
        </div>

        <SheetFooter className="flex-row gap-2 border-t px-6 py-4">
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" size="sm" disabled={save.isPending} onClick={onSubmit}>
            {editing ? 'Save Changes' : 'Create Template'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}