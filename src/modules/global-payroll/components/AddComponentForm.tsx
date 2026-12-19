import { useEffect, useState, type ReactNode } from 'react';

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
  GlobalPayrollComponentDetail,
  SaveGlobalPayrollComponent,
} from '@/services/hrms/globalPayroll';

import { COMPONENT_CATEGORIES } from '../constants/globalPayroll.constants';
import { useSaveGlobalPayrollComponent } from '../hooks/useGlobalPayroll';
import {
  createDefaultUaeDeductionConfig,
  defaultFormulaReferenceForDeduction,
  isUaeDeductionComponent,
  parseUaeDeductionConfigJson,
  serializeUaeDeductionConfigJson,
  type UaeDeductionConfig,
} from '../utils/uaeDeductionConfig';
import { UaeDeductionConfigurationEditor } from './UaeDeductionConfigurationEditor';

type FormState = {
  code: string;
  name: string;
  description: string;
  category: string;
  formulaReference: string;
  effectiveFrom: string;
  effectiveTo: string;
};

const EMPTY: FormState = {
  code: '',
  name: '',
  description: '',
  category: 'Earnings',
  formulaReference: '',
  effectiveFrom: '',
  effectiveTo: '',
};

interface AddComponentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: GlobalPayrollComponentDetail | null;
  onSaved: (component: GlobalPayrollComponentDetail) => void;
}

export function AddComponentForm({
  open,
  onOpenChange,
  editing,
  onSaved,
}: AddComponentFormProps) {
  const save = useSaveGlobalPayrollComponent();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [deductionConfig, setDeductionConfig] = useState<UaeDeductionConfig>(() =>
    createDefaultUaeDeductionConfig('SALARY_ADVANCE'),
  );
  const [error, setError] = useState<string | null>(null);

  const showUaeDeductionEditor = isUaeDeductionComponent(form.code);

  useEffect(() => {
    if (!open) return;
    if (!editing) {
      setForm(EMPTY);
      setDeductionConfig(createDefaultUaeDeductionConfig('SALARY_ADVANCE'));
      setError(null);
      return;
    }
    const ver = editing.currentVersion;
    setForm({
      code: editing.code,
      name: editing.name,
      description: editing.description ?? '',
      category: editing.category,
      formulaReference: ver?.formulaReference ?? defaultFormulaReferenceForDeduction(editing.code),
      effectiveFrom: ver?.effectiveFrom?.slice(0, 10) ?? '',
      effectiveTo: ver?.effectiveTo?.slice(0, 10) ?? '',
    });
    if (isUaeDeductionComponent(editing.code)) {
      setDeductionConfig(parseUaeDeductionConfigJson(editing.code, ver?.eligibilityJson));
    }
    setError(null);
  }, [open, editing]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'code' && isUaeDeductionComponent(value)) {
      setDeductionConfig(createDefaultUaeDeductionConfig(value));
      setForm((prev) => ({
        ...prev,
        code: value,
        formulaReference: prev.formulaReference || defaultFormulaReferenceForDeduction(value),
      }));
    }
  }

  async function onSubmit() {
    setError(null);
    if (!form.code.trim()) {
      setError('Component code is required.');
      return;
    }
    if (!form.name.trim()) {
      setError('Component name is required.');
      return;
    }

    const ver = editing?.currentVersion;
    const payload: SaveGlobalPayrollComponent = {
      id: editing?.id,
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      category: form.category,
      // New components always Draft; edit keeps existing lifecycle status.
      status: editing ? editing.status || 'Draft' : 'Draft',
      ...(showUaeDeductionEditor
        ? {
            calculationType: deductionConfig.calculationMethod || ver?.calculationType || 'Formula',
            calculationBase: deductionConfig.calculationBasis,
            formulaReference:
              form.formulaReference.trim().toUpperCase() ||
              defaultFormulaReferenceForDeduction(form.code) ||
              null,
            effectiveFrom: form.effectiveFrom || ver?.effectiveFrom?.slice(0, 10) || null,
            effectiveTo: form.effectiveTo || ver?.effectiveTo?.slice(0, 10) || null,
            countryCodes: ver?.countryCodes?.length ? ver.countryCodes : ['AE'],
            currencyCode: ver?.currencyCode || 'AED',
            prorationRule: deductionConfig.unpaidDayProration || ver?.prorationRule || 'None',
            eligibilityJson: serializeUaeDeductionConfigJson(deductionConfig),
          }
        : {}),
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
      <SheetContent
        className={`flex w-full flex-col gap-0 overflow-y-auto ${
          showUaeDeductionEditor ? 'sm:max-w-xl' : 'sm:max-w-md'
        }`}
      >
        <SheetHeader>
          <SheetTitle>{editing ? 'Edit component' : 'Add component'}</SheetTitle>
          <SheetDescription>
            Define a payroll component. New components are saved as Draft. Calculation and
            applicability settings are configured separately.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-4 px-6 py-5">
          {error ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              {error}
            </p>
          ) : null}

          <Field label="Code">
            <Input
              value={form.code}
              onChange={(e) => patch('code', e.target.value)}
              placeholder="BASIC"
              disabled={Boolean(editing)}
              required
            />
          </Field>

          <Field label="Name">
            <Input
              value={form.name}
              onChange={(e) => patch('name', e.target.value)}
              placeholder="Basic Salary"
              required
            />
          </Field>

          <Field label="Category">
            <Select value={form.category} onValueChange={(v) => patch('category', v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMPONENT_CATEGORIES.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Description">
            <Textarea
              value={form.description}
              onChange={(e) => patch('description', e.target.value)}
              rows={3}
              placeholder="Optional description"
            />
          </Field>

          {showUaeDeductionEditor ? (
            <UaeDeductionConfigurationEditor
              code={form.code}
              value={deductionConfig}
              formulaReference={form.formulaReference}
              effectiveFrom={form.effectiveFrom}
              effectiveTo={form.effectiveTo}
              onChange={setDeductionConfig}
              onFormulaReferenceChange={(v) => patch('formulaReference', v)}
              onEffectiveFromChange={(v) => patch('effectiveFrom', v)}
              onEffectiveToChange={(v) => patch('effectiveTo', v)}
            />
          ) : null}
        </div>

        <SheetFooter className="gap-2 border-t px-6 py-4 sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={save.isPending} onClick={() => void onSubmit()}>
            {save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create component'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}
