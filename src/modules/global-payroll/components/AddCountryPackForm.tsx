import { useEffect, useMemo, useRef, useState } from 'react';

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
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  GlobalPayrollCountryOption,
  GlobalPayrollCountryPackDetail,
  SaveGlobalPayrollCountryPack,
} from '@/services/hrms/globalPayroll';

import {
  useAssignCountryPack,
  useCreateCountryPackVersion,
  useGlobalPayrollCountries,
  useGlobalPayrollLegalEntities,
  useSaveGlobalPayrollCountryPack,
} from '../hooks/useGlobalPayroll';

const FREQUENCIES = ['Monthly', 'BiWeekly', 'Weekly', 'SemiMonthly'] as const;
const WEEK_STARTS = ['Monday', 'Sunday', 'Saturday'] as const;
const EDITABLE_VERSION_STATUSES = new Set(['Draft', 'Validation', 'Review']);

const CATALOG_DEFAULTS: Record<
  string,
  {
    region: string;
    currency: string;
    precision: number;
    timeZone: string;
    financialYear: string;
    frequency: string;
    weekStart: string;
  }
> = {
  IN: {
    region: 'Asia',
    currency: 'INR',
    precision: 2,
    timeZone: 'Asia/Kolkata',
    financialYear: 'April-March',
    frequency: 'Monthly',
    weekStart: 'Monday',
  },
  US: {
    region: 'Americas',
    currency: 'USD',
    precision: 2,
    timeZone: 'America/New_York',
    financialYear: 'January-December',
    frequency: 'Monthly',
    weekStart: 'Sunday',
  },
  GB: {
    region: 'Europe',
    currency: 'GBP',
    precision: 2,
    timeZone: 'Europe/London',
    financialYear: 'April-March',
    frequency: 'Monthly',
    weekStart: 'Monday',
  },
  AE: {
    region: 'Middle East',
    currency: 'AED',
    precision: 2,
    timeZone: 'Asia/Dubai',
    financialYear: 'January-December',
    frequency: 'Monthly',
    weekStart: 'Sunday',
  },
  LK: {
    region: 'Asia',
    currency: 'LKR',
    precision: 2,
    timeZone: 'Asia/Colombo',
    financialYear: 'January-December',
    frequency: 'Monthly',
    weekStart: 'Monday',
  },
  SG: {
    region: 'Asia',
    currency: 'SGD',
    precision: 2,
    timeZone: 'Asia/Singapore',
    financialYear: 'January-December',
    frequency: 'Monthly',
    weekStart: 'Monday',
  },
  CA: {
    region: 'Americas',
    currency: 'CAD',
    precision: 2,
    timeZone: 'America/Toronto',
    financialYear: 'January-December',
    frequency: 'Monthly',
    weekStart: 'Sunday',
  },
  AU: {
    region: 'Oceania',
    currency: 'AUD',
    precision: 2,
    timeZone: 'Australia/Sydney',
    financialYear: 'July-June',
    frequency: 'Monthly',
    weekStart: 'Monday',
  },
};

type FormState = {
  countryCode: string;
  packName: string;
  region: string;
  currencyCode: string;
  currencyPrecision: string;
  defaultTimeZoneId: string;
  defaultFinancialYear: string;
  defaultPayrollFrequency: string;
  defaultWeekStart: string;
  status: string;
};

const EMPTY: FormState = {
  countryCode: 'IN',
  packName: 'IN_STANDARD_DEMO',
  region: 'Asia',
  currencyCode: 'INR',
  currencyPrecision: '2',
  defaultTimeZoneId: 'Asia/Kolkata',
  defaultFinancialYear: 'April-March',
  defaultPayrollFrequency: 'Monthly',
  defaultWeekStart: 'Monday',
  status: 'Draft',
};

function suggestPackName(countryCode: string): string {
  return `${countryCode.trim().toUpperCase()}_STANDARD_DEMO`;
}

function resolveDefaults(
  countryCode: string,
  apiCountry?: GlobalPayrollCountryOption | null,
) {
  const fallback = CATALOG_DEFAULTS['IN']!;
  const catalog = CATALOG_DEFAULTS[countryCode] ?? fallback;
  return {
    region: catalog.region,
    currency: apiCountry?.defaultCurrency || catalog.currency,
    precision: catalog.precision,
    timeZone: apiCountry?.defaultTimeZone || catalog.timeZone,
    financialYear: catalog.financialYear,
    frequency: catalog.frequency || 'Monthly',
    weekStart: catalog.weekStart,
  };
}

function applyCountryDefaults(
  countryCode: string,
  apiCountry?: GlobalPayrollCountryOption | null,
  preserveStatus = 'Draft',
): FormState {
  const defaults = resolveDefaults(countryCode, apiCountry);
  return {
    countryCode,
    packName: suggestPackName(countryCode),
    region: defaults.region,
    currencyCode: defaults.currency,
    currencyPrecision: String(defaults.precision ?? 2),
    defaultTimeZoneId: defaults.timeZone,
    defaultFinancialYear: defaults.financialYear,
    defaultPayrollFrequency: defaults.frequency,
    defaultWeekStart: defaults.weekStart,
    status: preserveStatus || 'Draft',
  };
}

function hasEditableVersion(pack?: GlobalPayrollCountryPackDetail | null): boolean {
  if (!pack) return true;
  return (pack.versions ?? []).some(
    (v) => !v.isImmutable && EDITABLE_VERSION_STATUSES.has(v.status),
  );
}

function resolveAssignVersionId(pack?: GlobalPayrollCountryPackDetail | null): string | null {
  if (!pack) return null;
  const versions = pack.versions ?? [];
  const draft = versions.find(
    (v) => !v.isImmutable && EDITABLE_VERSION_STATUSES.has(v.status),
  );
  if (draft?.id) return draft.id;
  const published = versions.find((v) => v.status === 'Published');
  if (published?.id) return published.id;
  return pack.currentVersionId ?? null;
}

interface AddCountryPackFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create; undefined = edit detail still loading; object = edit */
  editing?: GlobalPayrollCountryPackDetail | null;
  onSaved: (pack: GlobalPayrollCountryPackDetail) => void;
}

export function AddCountryPackForm({
  open,
  onOpenChange,
  editing,
  onSaved,
}: AddCountryPackFormProps) {
  const save = useSaveGlobalPayrollCountryPack();
  const createVersion = useCreateCountryPackVersion();
  const assignPack = useAssignCountryPack();
  const countries = useGlobalPayrollCountries();
  const legalEntities = useGlobalPayrollLegalEntities();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [assignMessage, setAssignMessage] = useState<string | null>(null);
  const [assignLegalEntityId, setAssignLegalEntityId] = useState('');
  const [packNameTouched, setPackNameTouched] = useState(false);
  const [unlockedAfterVersion, setUnlockedAfterVersion] = useState(false);
  const formInitializedRef = useRef(false);
  const initKeyRef = useRef<string | null>(null);

  const isLocked = Boolean(editing && !hasEditableVersion(editing) && !unlockedAfterVersion);
  const assignVersionId = resolveAssignVersionId(editing);
  const canAssignNow = Boolean(!isLocked && (editing ? assignVersionId : true));

  const countryOptions = useMemo(() => {
    const fromApi = countries.data ?? [];
    if (fromApi.length > 0) return fromApi;
    return Object.keys(CATALOG_DEFAULTS).map((code) => ({
      code,
      name: code,
      defaultCurrency: CATALOG_DEFAULTS[code]?.currency ?? 'USD',
      defaultTimeZone: CATALOG_DEFAULTS[code]?.timeZone ?? 'UTC',
    }));
  }, [countries.data]);

  const assignableEntities = useMemo(() => {
    const assignedIds = new Set((editing?.legalEntities ?? []).map((e) => e.id));
    return (legalEntities.data ?? []).filter(
      (e) =>
        e.countryCode === form.countryCode &&
        e.currencyCode === form.currencyCode &&
        e.status === 'Active' &&
        !assignedIds.has(e.id),
    );
  }, [editing?.legalEntities, legalEntities.data, form.countryCode, form.currencyCode]);

  useEffect(() => {
    if (!open) {
      formInitializedRef.current = false;
      initKeyRef.current = null;
      return;
    }

    // Wait for edit detail before initializing so we don't wipe user edits on refetch.
    if (editing === undefined) return;
    const initKey = editing ? `edit:${editing.id}` : 'create';
    if (formInitializedRef.current && initKeyRef.current === initKey) return;

    // For create, prefer API country list when available; catalog fallback is fine immediately.
    setError(null);
    setAssignMessage(null);
    setAssignLegalEntityId('');
    setPackNameTouched(false);
    setUnlockedAfterVersion(false);

    if (editing) {
      const defaults = resolveDefaults(
        editing.countryCode,
        countryOptions.find((c) => c.code === editing.countryCode) ?? null,
      );
      setForm({
        countryCode: editing.countryCode,
        packName: editing.name || editing.code || suggestPackName(editing.countryCode),
        region: editing.region?.trim() || defaults.region,
        currencyCode: editing.currencyCode || defaults.currency,
        currencyPrecision: String(editing.currencyPrecision ?? defaults.precision ?? 2),
        defaultTimeZoneId: editing.defaultTimeZoneId?.trim() || defaults.timeZone,
        defaultFinancialYear: editing.defaultFinancialYear?.trim() || defaults.financialYear,
        defaultPayrollFrequency: editing.defaultPayrollFrequency || defaults.frequency,
        defaultWeekStart: editing.defaultWeekStart || defaults.weekStart,
        status: hasEditableVersion(editing) ? 'Draft' : editing.status === 'Published' ? 'Published' : 'Draft',
      });
      setPackNameTouched(true);
    } else {
      const apiCountry = countryOptions.find((c) => c.code === 'IN') ?? null;
      setForm(applyCountryDefaults('IN', apiCountry, 'Draft'));
    }

    formInitializedRef.current = true;
    initKeyRef.current = initKey;
  }, [open, editing, countryOptions]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function onCountryChange(code: string) {
    if (editing) return;
    const apiCountry = countryOptions.find((c) => c.code === code) ?? null;
    setAssignLegalEntityId('');
    setForm((prev) => {
      const next = applyCountryDefaults(code, apiCountry, prev.status);
      if (packNameTouched && prev.packName.trim()) {
        next.packName = prev.packName;
      }
      return next;
    });
  }

  async function onCreateNewVersion() {
    if (!editing) return;
    setError(null);
    try {
      await createVersion.mutateAsync({
        id: editing.id,
        payload: {
          notes: 'New draft version created to edit published country pack.',
          sourceVersionId: editing.currentVersionId,
        },
      });
      setUnlockedAfterVersion(true);
      setField('status', 'Draft');
      setAssignMessage('Draft version created. You can edit and save pack defaults now.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function assignToPack(
    packId: string,
    versionId: string | null | undefined,
    legalEntityId: string,
  ) {
    if (!versionId) {
      throw new Error('Country pack version is missing for assignment.');
    }
    await assignPack.mutateAsync({
      id: packId,
      payload: {
        legalEntityId,
        versionId,
        confirmReplaceExisting: true,
        notes: editing
          ? 'Assigned from Edit Country Pack form.'
          : 'Assigned during country pack create.',
      },
    });
  }

  async function onAssignLegalEntity() {
    if (!editing || !assignLegalEntityId) return;
    const versionId = resolveAssignVersionId(editing);
    if (!versionId) {
      setError('A draft or published pack version is required before assigning.');
      return;
    }
    const entity = assignableEntities.find((e) => e.id === assignLegalEntityId);
    setError(null);
    setAssignMessage(null);
    try {
      await assignToPack(editing.id, versionId, assignLegalEntityId);
      setAssignMessage(entity ? `Assigned to ${entity.name}.` : 'Legal entity assigned.');
      setAssignLegalEntityId('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isLocked) {
      setError('Only draft/review versions can be edited. Create a new version first.');
      return;
    }
    setError(null);
    setAssignMessage(null);
    const packName = form.packName.trim();
    if (!packName) {
      setError('Pack Name is required.');
      return;
    }
    const code = packName
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);

    const payload: SaveGlobalPayrollCountryPack = {
      id: editing?.id,
      countryCode: form.countryCode,
      code: editing?.code || code || undefined,
      name: packName,
      region: form.region,
      currencyCode: form.currencyCode.trim().toUpperCase(),
      currencyPrecision: Number(form.currencyPrecision) || 2,
      defaultTimeZoneId: form.defaultTimeZoneId.trim() || undefined,
      defaultFinancialYear: form.defaultFinancialYear.trim() || undefined,
      defaultPayrollFrequency: form.defaultPayrollFrequency || 'Monthly',
      defaultWeekStart: form.defaultWeekStart,
      status: 'Draft',
    };
    try {
      const result = await save.mutateAsync(payload);
      if (assignLegalEntityId) {
        try {
          await assignToPack(
            result.id,
            resolveAssignVersionId(result) ?? result.currentVersionId,
            assignLegalEntityId,
          );
        } catch (assignErr) {
          setError(
            `Pack saved, but assignment failed: ${getErrorMessage(assignErr)}`,
          );
          onSaved(result);
          return;
        }
      }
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
        className="w-full gap-0 p-0 sm:max-w-[440px]"
        overlayClassName="bg-black/40"
      >
        <SheetHeader className="space-y-1 border-b px-4 py-3">
          <SheetTitle className="text-base">
            {editing ? 'Edit Country Pack' : 'Add Country Pack'}
          </SheetTitle>
          <SheetDescription className="text-xs">
            Create a country-specific payroll pack. Assign a Legal Entity from the Legal Entity
            screen during create or edit (same country and currency).
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
            {isLocked ? (
              <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
                <p>
                  This pack is published. Create a new draft version before changing pack defaults.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={createVersion.isPending}
                  onClick={onCreateNewVersion}
                >
                  {createVersion.isPending ? 'Creating…' : 'Create New Version'}
                </Button>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="cp-country">Country</Label>
              <Select
                value={form.countryCode}
                onValueChange={onCountryChange}
                disabled={Boolean(editing) || isLocked}
              >
                <SelectTrigger id="cp-country" className="h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {countryOptions.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      {country.name} ({country.code === 'GB' ? 'UK' : country.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cp-code">Country Code</Label>
                <Input
                  id="cp-code"
                  className="h-8 bg-muted/40"
                  value={form.countryCode}
                  disabled
                  readOnly
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-region">Region</Label>
                <Input
                  id="cp-region"
                  className="h-8 bg-muted/40"
                  value={form.region}
                  disabled
                  readOnly
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-name">Pack Name</Label>
              <Input
                id="cp-name"
                className="h-8"
                value={form.packName}
                placeholder="IN_STANDARD_DEMO"
                disabled={isLocked}
                onChange={(e) => {
                  setPackNameTouched(true);
                  setField('packName', e.target.value);
                }}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cp-currency">Default Currency</Label>
                <Input
                  id="cp-currency"
                  className="h-8"
                  value={form.currencyCode}
                  disabled={isLocked}
                  onChange={(e) => setField('currencyCode', e.target.value.toUpperCase())}
                  maxLength={3}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-precision">Currency Precision</Label>
                <Input
                  id="cp-precision"
                  type="number"
                  min={0}
                  max={6}
                  className="h-8"
                  value={form.currencyPrecision}
                  disabled={isLocked}
                  onChange={(e) => setField('currencyPrecision', e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-tz">Default Time Zone</Label>
              <Input
                id="cp-tz"
                className="h-8"
                value={form.defaultTimeZoneId}
                disabled={isLocked}
                onChange={(e) => setField('defaultTimeZoneId', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-fy">Default Financial Year</Label>
              <Input
                id="cp-fy"
                className="h-8"
                value={form.defaultFinancialYear}
                disabled={isLocked}
                onChange={(e) => setField('defaultFinancialYear', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Default Payroll Frequency</Label>
                <Select
                  value={form.defaultPayrollFrequency}
                  onValueChange={(v) => setField('defaultPayrollFrequency', v)}
                  disabled={isLocked}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCIES.map((freq) => (
                      <SelectItem key={freq} value={freq}>
                        {freq === 'BiWeekly' ? 'Bi-Weekly' : freq}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Default Week Start</Label>
                <Select
                  value={form.defaultWeekStart}
                  onValueChange={(v) => setField('defaultWeekStart', v)}
                  disabled={isLocked}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {WEEK_STARTS.map((day) => (
                      <SelectItem key={day} value={day}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-status">Status</Label>
              <Input
                id="cp-status"
                className="h-8 bg-muted/40"
                value={form.status?.trim() || (isLocked ? 'Published' : 'Draft')}
                disabled
                readOnly
              />
              <p className="text-[11px] text-muted-foreground">
                {isLocked
                  ? 'Published packs need a new draft version before defaults can be saved.'
                  : 'Packs save as Draft. Publish from pack details after validation and approval.'}
              </p>
            </div>

            <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
              <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Assigned Entities
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Options come from Legal Entities (same country and currency as this pack).
                {editing
                  ? ' Use Assign now, or select one and Save Changes.'
                  : ' Select one here; it is assigned when you Create Pack.'}
              </p>
              {editing && (editing.legalEntities ?? []).length > 0 ? (
                <ul className="space-y-1 text-sm">
                  {editing.legalEntities.map((entity) => (
                    <li key={entity.id} className="truncate">
                      {entity.name}{' '}
                      <span className="text-muted-foreground">({entity.code})</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Select
                  value={assignLegalEntityId || undefined}
                  onValueChange={setAssignLegalEntityId}
                  disabled={isLocked || assignableEntities.length === 0}
                >
                  <SelectTrigger className="h-8 flex-1">
                    <SelectValue
                      placeholder={
                        assignableEntities.length === 0
                          ? 'No matching legal entities'
                          : 'Select legal entity'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {assignableEntities.map((entity) => (
                      <SelectItem key={entity.id} value={entity.id}>
                        {entity.name} ({entity.code}) · {entity.organizationName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {editing ? (
                  <Button
                    type="button"
                    size="sm"
                    className="shrink-0"
                    disabled={
                      !assignLegalEntityId ||
                      !canAssignNow ||
                      !assignVersionId ||
                      assignPack.isPending
                    }
                    onClick={onAssignLegalEntity}
                  >
                    {assignPack.isPending ? 'Assigning…' : 'Assign'}
                  </Button>
                ) : null}
              </div>
            </div>

            {assignMessage ? (
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
                {assignMessage}
              </p>
            ) : null}

            {error ? (
              <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
                {error}
              </p>
            ) : null}
          </div>

          <SheetFooter className="border-t px-4 py-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            {isLocked ? (
              <Button
                type="button"
                disabled={createVersion.isPending}
                onClick={onCreateNewVersion}
              >
                {createVersion.isPending ? 'Creating…' : 'Create New Version'}
              </Button>
            ) : (
              <Button type="submit" disabled={save.isPending}>
                {save.isPending ? 'Saving…' : editing ? 'Save Changes' : 'Create Pack'}
              </Button>
            )}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
