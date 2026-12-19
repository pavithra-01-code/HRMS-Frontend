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
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  GlobalPayrollConfigurationProfileDetail,
  SaveGlobalPayrollConfigurationProfile,
} from '@/services/hrms/globalPayroll';

import {
  useGlobalPayrollCountryPacks,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizations,
  useGlobalPayrollTemplate,
  useGlobalPayrollTemplates,
  useSaveConfigurationProfile,
} from '../hooks/useGlobalPayroll';
import { countryFlagEmoji } from '../utils/status';

type FormState = {
  organizationId: string;
  legalEntityId: string;
  countryPackId: string;
  configurationTemplateId: string;
  configurationTemplateVersionId: string;
  currencyCode: string;
  versionLabel: string;
  effectiveFrom: string;
  effectiveTo: string;
};

function emptyForm(): FormState {
  return {
    organizationId: '',
    legalEntityId: '',
    countryPackId: '',
    configurationTemplateId: '',
    configurationTemplateVersionId: '',
    currencyCode: '',
    versionLabel: 'v0.1',
    effectiveFrom: '',
    effectiveTo: '',
  };
}

interface AddConfigurationProfileFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: GlobalPayrollConfigurationProfileDetail | null;
  onSaved: (profile: GlobalPayrollConfigurationProfileDetail) => void;
}

export function AddConfigurationProfileForm({
  open,
  onOpenChange,
  editing,
  onSaved,
}: AddConfigurationProfileFormProps) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const save = useSaveConfigurationProfile();
  const organizations = useGlobalPayrollOrganizations();
  const legalEntities = useGlobalPayrollLegalEntities();
  const countryPacks = useGlobalPayrollCountryPacks();
  const selectedPack = (countryPacks.data ?? []).find((p) => p.id === form.countryPackId);
  const templates = useGlobalPayrollTemplates(
    form.organizationId || selectedPack?.countryCode
      ? {
          organizationId: form.organizationId || undefined,
          countryCode: selectedPack?.countryCode,
        }
      : undefined,
  );
  const templateDetail = useGlobalPayrollTemplate(form.configurationTemplateId || null);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setForm({
        organizationId: editing.organizationId,
        legalEntityId: editing.legalEntityId,
        countryPackId: editing.countryPackId,
        configurationTemplateId: editing.configurationTemplateId,
        configurationTemplateVersionId: editing.configurationTemplateVersionId,
        currencyCode: editing.currencyCode ?? '',
        versionLabel: editing.versionLabel || 'v0.1',
        effectiveFrom: editing.effectiveFrom ?? '',
        effectiveTo: editing.effectiveTo ?? '',
      });
    } else {
      setForm(emptyForm());
    }
    setError(null);
  }, [open, editing]);

  useEffect(() => {
    if (!form.configurationTemplateId || !templateDetail.data) return;
    if (form.configurationTemplateVersionId) return;
    const current =
      templateDetail.data.currentVersionId ?? templateDetail.data.versions?.[0]?.id ?? '';
    if (current) {
      setForm((prev) => ({
        ...prev,
        configurationTemplateVersionId: current,
        currencyCode:
          prev.currencyCode ||
          templateDetail.data?.currencyCode ||
          selectedPack?.currencyCode ||
          '',
        versionLabel:
          prev.versionLabel ||
          templateDetail.data?.versions?.[0]?.versionLabel ||
          'v0.1',
      }));
    }
  }, [
    form.configurationTemplateId,
    form.configurationTemplateVersionId,
    templateDetail.data,
    selectedPack?.currencyCode,
  ]);

  const filteredLes = useMemo(() => {
    const rows = legalEntities.data ?? [];
    if (!form.organizationId) return rows;
    return rows.filter((e) => e.organizationId === form.organizationId);
  }, [legalEntities.data, form.organizationId]);

  const filteredTemplates = useMemo(() => {
    const rows = templates.data ?? [];
    return rows.filter((t) => {
      if (form.organizationId && t.organizationId !== form.organizationId) return false;
      if (selectedPack && t.countryCode !== selectedPack.countryCode) return false;
      return true;
    });
  }, [templates.data, form.organizationId, selectedPack]);

  const versions = templateDetail.data?.versions ?? [];

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'organizationId') {
        next.legalEntityId = '';
        next.configurationTemplateId = '';
        next.configurationTemplateVersionId = '';
      }
      if (key === 'countryPackId') {
        next.configurationTemplateId = '';
        next.configurationTemplateVersionId = '';
        const pack = (countryPacks.data ?? []).find((p) => p.id === value);
        if (pack?.currencyCode) next.currencyCode = pack.currencyCode;
      }
      if (key === 'configurationTemplateId') {
        next.configurationTemplateVersionId = '';
      }
      return next;
    });
  }

  async function onSubmit() {
    setError(null);
    if (
      !form.organizationId ||
      !form.legalEntityId ||
      !form.countryPackId ||
      !form.configurationTemplateId
    ) {
      setError('Organization, legal entity, country pack and template are required.');
      return;
    }
    const payload: SaveGlobalPayrollConfigurationProfile = {
      id: editing?.id,
      organizationId: form.organizationId,
      legalEntityId: form.legalEntityId,
      countryPackId: form.countryPackId,
      configurationTemplateId: form.configurationTemplateId,
      configurationTemplateVersionId: form.configurationTemplateVersionId || undefined,
      currencyCode: form.currencyCode || undefined,
      versionLabel: form.versionLabel || 'v0.1',
      effectiveFrom: form.effectiveFrom || undefined,
      effectiveTo: form.effectiveTo || undefined,
      status: editing?.status || 'Draft',
    };
    try {
      const saved = await save.mutateAsync(payload);
      onSaved(saved);
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-[480px]">
        <SheetHeader className="border-b px-6 py-4">
          <SheetTitle>{editing ? 'Edit Configuration Profile' : 'New Configuration Profile'}</SheetTitle>
          <SheetDescription>
            Bind organization, legal entity, country pack and template into a versioned profile.
            Profiles stay Draft until validated and published.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="space-y-1.5">
            <Label>Organization</Label>
            <Select
              value={form.organizationId || undefined}
              onValueChange={(v) => patch('organizationId', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select organization" />
              </SelectTrigger>
              <SelectContent>
                {(organizations.data ?? []).map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Legal Entity</Label>
            <Select
              value={form.legalEntityId || undefined}
              onValueChange={(v) => patch('legalEntityId', v)}
              disabled={!form.organizationId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select legal entity" />
              </SelectTrigger>
              <SelectContent>
                {filteredLes.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name} ({e.countryCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Country Pack</Label>
            <Select
              value={form.countryPackId || undefined}
              onValueChange={(v) => patch('countryPackId', v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select country pack" />
              </SelectTrigger>
              <SelectContent>
                {(countryPacks.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {countryFlagEmoji(p.countryCode)} {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Configuration Template</Label>
            <Select
              value={form.configurationTemplateId || undefined}
              onValueChange={(v) => patch('configurationTemplateId', v)}
              disabled={!form.countryPackId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select template" />
              </SelectTrigger>
              <SelectContent>
                {filteredTemplates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Template Version</Label>
            <Select
              value={form.configurationTemplateVersionId || undefined}
              onValueChange={(v) => patch('configurationTemplateVersionId', v)}
              disabled={!form.configurationTemplateId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select version" />
              </SelectTrigger>
              <SelectContent>
                {versions.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.versionLabel} ({v.status})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Input
                value={form.currencyCode}
                onChange={(e) => patch('currencyCode', e.target.value.toUpperCase())}
                placeholder="USD"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Version label</Label>
              <Input
                value={form.versionLabel}
                onChange={(e) => patch('versionLabel', e.target.value)}
                placeholder="v0.1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Effective from</Label>
              <Input
                type="date"
                value={form.effectiveFrom}
                onChange={(e) => patch('effectiveFrom', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Effective to</Label>
              <Input
                type="date"
                value={form.effectiveTo}
                onChange={(e) => patch('effectiveTo', e.target.value)}
              />
            </div>
          </div>

          {error ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              {error}
            </p>
          ) : null}
        </div>

        <SheetFooter className="border-t px-6 py-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void onSubmit()} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create draft'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
