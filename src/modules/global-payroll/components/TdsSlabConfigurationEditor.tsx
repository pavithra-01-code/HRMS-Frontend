import { AlertTriangle, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  calculateTdsPreview,
  createDefaultTdsConfig,
  defaultNewRegimeSlabs,
  defaultOldRegimeAgeProfiles,
  emptyTdsSlabRow,
  formatTdsSlabRange,
  TDS_DISCLAIMER,
  TDS_FINANCIAL_YEARS,
  validateTdsConfig,
  type TdsAgeProfileKey,
  type TdsConfigDocument,
  type TdsRegimeConfig,
  type TdsRegimeKey,
  type TdsSlabRow,
} from '../utils/tdsSlabs';

type Props = {
  value: TdsConfigDocument;
  onChange: (next: TdsConfigDocument) => void;
  effectiveFrom: string;
  effectiveTo: string;
  onEffectiveFromChange: (value: string) => void;
  onEffectiveToChange: (value: string) => void;
  versionLabel?: string | null;
  readOnly?: boolean;
};

function fmtInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function TdsSlabConfigurationEditor({
  value,
  onChange,
  effectiveFrom,
  effectiveTo,
  onEffectiveFromChange,
  onEffectiveToChange,
  versionLabel,
  readOnly = false,
}: Props) {
  const [activeRegime, setActiveRegime] = useState<TdsRegimeKey>(value.defaultRegime || 'New');
  const [activeAgeProfile, setActiveAgeProfile] = useState<TdsAgeProfileKey>(
    value.selectedAgeProfile || 'Below60',
  );

  // Interactive preview inputs (defaults to the FY 2026-27 ₹1,10,000/mo example).
  const [previewMonthlyGross, setPreviewMonthlyGross] = useState('110000');
  const [previewDeductions, setPreviewDeductions] = useState('0');
  const [previewPrevEmpIncome, setPreviewPrevEmpIncome] = useState('0');
  const [previewPrevTds, setPreviewPrevTds] = useState('0');
  const [previewRemainingMonths, setPreviewRemainingMonths] = useState('12');

  const currentRegime: TdsRegimeConfig =
    activeRegime === 'Old' ? value.oldRegime : value.newRegime;

  const oldProfiles =
    value.oldRegime.ageProfiles && value.oldRegime.ageProfiles.length > 0
      ? value.oldRegime.ageProfiles
      : defaultOldRegimeAgeProfiles();

  const currentSlabs: TdsSlabRow[] =
    activeRegime === 'Old'
      ? (oldProfiles.find((p) => p.profileCode === activeAgeProfile)?.slabs ?? oldProfiles[0].slabs)
      : value.newRegime.slabs;

  const validationErrors = useMemo(
    () => validateTdsConfig(value, effectiveFrom, effectiveTo),
    [value, effectiveFrom, effectiveTo],
  );

  const preview = useMemo(
    () =>
      calculateTdsPreview(value, {
        regime: activeRegime,
        ageProfile: activeAgeProfile,
        monthlyGross: Number(previewMonthlyGross) || 0,
        exemptionsDeductions: Number(previewDeductions) || 0,
        previousEmployerIncome: Number(previewPrevEmpIncome) || 0,
        previousTds: Number(previewPrevTds) || 0,
        remainingMonths: Number(previewRemainingMonths) || 12,
      }),
    [
      value,
      activeRegime,
      activeAgeProfile,
      previewMonthlyGross,
      previewDeductions,
      previewPrevEmpIncome,
      previewPrevTds,
      previewRemainingMonths,
    ],
  );

  function updateRegime(patch: Partial<TdsRegimeConfig>) {
    if (activeRegime === 'Old') {
      onChange({ ...value, oldRegime: { ...value.oldRegime, ...patch } });
    } else {
      onChange({ ...value, newRegime: { ...value.newRegime, ...patch } });
    }
  }

  function updateCurrentSlabs(nextSlabs: TdsSlabRow[]) {
    if (activeRegime === 'Old') {
      const nextProfiles = oldProfiles.map((p) =>
        p.profileCode === activeAgeProfile ? { ...p, slabs: nextSlabs } : p,
      );
      onChange({
        ...value,
        oldRegime: {
          ...value.oldRegime,
          slabs: nextProfiles[0]?.slabs ?? nextSlabs,
          ageProfiles: nextProfiles,
        },
      });
    } else {
      onChange({
        ...value,
        newRegime: {
          ...value.newRegime,
          slabs: nextSlabs,
        },
      });
    }
  }

  function patchSlabRow(id: string, key: keyof TdsSlabRow, nextVal: string) {
    updateCurrentSlabs(
      currentSlabs.map((row) => (row.id === id ? { ...row, [key]: nextVal } : row)),
    );
  }

  function removeSlabRow(id: string) {
    updateCurrentSlabs(currentSlabs.filter((row) => row.id !== id));
  }

  function resetCurrentSlabs() {
    if (activeRegime === 'Old') {
      const defaults = defaultOldRegimeAgeProfiles();
      const target = defaults.find((p) => p.profileCode === activeAgeProfile) ?? defaults[0];
      updateCurrentSlabs(target.slabs);
    } else {
      updateCurrentSlabs(defaultNewRegimeSlabs());
    }
  }

  function resetAllToFyDefault() {
    onChange(createDefaultTdsConfig(value.financialYear));
  }

  return (
    <div className="space-y-4 rounded-lg border bg-muted/20 p-3">
      {/* Header + Version + FY */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium">TDS Progressive Tax Slab Configuration</p>
            {versionLabel ? (
              <Badge variant="secondary" className="font-mono text-[10px]">
                {versionLabel}
              </Badge>
            ) : null}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Independent Old &amp; New Regime progressive slabs, deductions, rebate, marginal relief,
            and cess. Stored as versioned statutory config (no hardcoded AST rates).
          </p>
        </div>
        {!readOnly ? (
          <Button type="button" size="sm" variant="outline" onClick={resetAllToFyDefault}>
            <RotateCcw className="mr-1 size-3.5" />
            Reset FY defaults
          </Button>
        ) : null}
      </div>

      {/* Legal Disclaimer */}
      <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-900 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
        <span>{TDS_DISCLAIMER}</span>
      </div>

      {/* FY + Default Regime + Effective Dates */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="space-y-1">
          <Label className="text-xs">Financial Year</Label>
          <Select
            value={value.financialYear}
            disabled={readOnly}
            onValueChange={(fy) => onChange({ ...value, financialYear: fy })}
          >
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TDS_FINANCIAL_YEARS.map((fy) => (
                <SelectItem key={fy} value={fy}>
                  {fy}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Default Regime</Label>
          <Select
            value={value.defaultRegime}
            disabled={readOnly}
            onValueChange={(r) => onChange({ ...value, defaultRegime: r as TdsRegimeKey })}
          >
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="New">New Regime</SelectItem>
              <SelectItem value="Old">Old Regime</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Effective From</Label>
          <Input
            type="date"
            className="h-8"
            value={effectiveFrom}
            disabled={readOnly}
            onChange={(e) => onEffectiveFromChange(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Effective To</Label>
          <Input
            type="date"
            className="h-8"
            value={effectiveTo}
            disabled={readOnly}
            onChange={(e) => onEffectiveToChange(e.target.value)}
          />
        </div>
      </div>

      {/* Regime Tabs + Old Regime Age Profile */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
        <div className="flex gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={activeRegime === 'New' ? 'default' : 'outline'}
            onClick={() => setActiveRegime('New')}
          >
            New Regime
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeRegime === 'Old' ? 'default' : 'outline'}
            onClick={() => setActiveRegime('Old')}
          >
            Old Regime
          </Button>
        </div>

        {activeRegime === 'Old' ? (
          <div className="flex items-center gap-2">
            <Label className="text-xs text-muted-foreground">Age Profile:</Label>
            <Select
              value={activeAgeProfile}
              onValueChange={(p) => {
                const next = p as TdsAgeProfileKey;
                setActiveAgeProfile(next);
                onChange({ ...value, selectedAgeProfile: next });
              }}
            >
              <SelectTrigger className="h-8 w-[210px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {oldProfiles.map((p) => (
                  <SelectItem key={p.profileCode} value={p.profileCode}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      {/* Slab Table Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium">
          {activeRegime === 'New'
            ? `New Regime Slabs (${value.financialYear})`
            : `Old Regime Slabs — ${oldProfiles.find((p) => p.profileCode === activeAgeProfile)?.label ?? activeAgeProfile}`}
        </p>
        {!readOnly ? (
          <div className="flex gap-1.5">
            <Button type="button" size="sm" variant="outline" onClick={resetCurrentSlabs}>
              <RotateCcw className="mr-1 size-3.5" />
              Reset to default slabs
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => updateCurrentSlabs([...currentSlabs, emptyTdsSlabRow()])}
            >
              <Plus className="mr-1 size-3.5" />
              Add slab
            </Button>
          </div>
        ) : null}
      </div>

      {/* Editable Progressive Slab Table */}
      <div className="overflow-hidden rounded-md border bg-background">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[30%]">Income Range</TableHead>
              <TableHead>Minimum Income (₹)</TableHead>
              <TableHead>Maximum Income (₹)</TableHead>
              <TableHead>Tax Rate (%)</TableHead>
              {!readOnly ? <TableHead className="w-10" /> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentSlabs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={readOnly ? 4 : 5} className="text-sm text-muted-foreground">
                  No slabs configured. Use &ldquo;Reset to default slabs&rdquo; to load standard
                  bands.
                </TableCell>
              </TableRow>
            ) : (
              currentSlabs.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatTdsSlabRange(row)}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      className="h-8"
                      value={row.min}
                      disabled={readOnly}
                      onChange={(e) => patchSlabRow(row.id, 'min', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      className="h-8"
                      placeholder="Open"
                      value={row.max}
                      disabled={readOnly}
                      onChange={(e) => patchSlabRow(row.id, 'max', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      step="0.1"
                      className="h-8"
                      value={row.ratePercent}
                      disabled={readOnly}
                      onChange={(e) => patchSlabRow(row.id, 'ratePercent', e.target.value)}
                    />
                  </TableCell>
                  {!readOnly ? (
                    <TableCell>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => removeSlabRow(row.id)}
                        aria-label="Remove slab"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Regime Parameters: Standard Deduction, Rebate, Marginal Relief, Cess */}
      <div className="grid gap-3 rounded-md border bg-background p-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-xs">Standard Deduction (₹)</Label>
          <Input
            type="number"
            className="h-8"
            value={currentRegime.standardDeduction}
            disabled={readOnly}
            onChange={(e) => updateRegime({ standardDeduction: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Health &amp; Education Cess (%)</Label>
          <Input
            type="number"
            step="0.1"
            className="h-8"
            value={currentRegime.cessPercent}
            disabled={readOnly}
            onChange={(e) => updateRegime({ cessPercent: e.target.value })}
          />
        </div>

        {/* Rebate */}
        <div className="space-y-2 rounded border p-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Rebate (Sec 87A)</Label>
            <label className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={currentRegime.rebate.enabled}
                disabled={readOnly}
                onChange={(e) =>
                  updateRegime({
                    rebate: { ...currentRegime.rebate, enabled: e.target.checked },
                  })
                }
              />
              Enabled
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Eligible up to (₹)</Label>
              <Input
                type="number"
                className="h-8"
                disabled={readOnly || !currentRegime.rebate.enabled}
                value={currentRegime.rebate.maxTaxableIncome}
                onChange={(e) =>
                  updateRegime({
                    rebate: { ...currentRegime.rebate, maxTaxableIncome: e.target.value },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Max Rebate (₹)</Label>
              <Input
                type="number"
                className="h-8"
                disabled={readOnly || !currentRegime.rebate.enabled}
                value={currentRegime.rebate.maxRebateAmount}
                onChange={(e) =>
                  updateRegime({
                    rebate: { ...currentRegime.rebate, maxRebateAmount: e.target.value },
                  })
                }
              />
            </div>
          </div>
        </div>

        {/* Marginal Relief */}
        <div className="space-y-2 rounded border p-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Marginal Relief</Label>
            <label className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={currentRegime.marginalRelief.enabled}
                disabled={readOnly}
                onChange={(e) =>
                  updateRegime({
                    marginalRelief: {
                      ...currentRegime.marginalRelief,
                      enabled: e.target.checked,
                    },
                  })
                }
              />
              Enabled
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Threshold Income (₹)</Label>
              <Input
                type="number"
                className="h-8"
                disabled={readOnly || !currentRegime.marginalRelief.enabled}
                value={currentRegime.marginalRelief.thresholdIncome}
                onChange={(e) =>
                  updateRegime({
                    marginalRelief: {
                      ...currentRegime.marginalRelief,
                      thresholdIncome: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Cap Income (₹)</Label>
              <Input
                type="number"
                className="h-8"
                disabled={readOnly || !currentRegime.marginalRelief.enabled}
                value={currentRegime.marginalRelief.capIncome}
                onChange={(e) =>
                  updateRegime({
                    marginalRelief: {
                      ...currentRegime.marginalRelief,
                      capIncome: e.target.value,
                    },
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* Inline Validation Errors */}
      {validationErrors.length > 0 ? (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
          <p className="font-medium">Configuration validation issues:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Interactive Annual & Monthly TDS Preview */}
      <div className="space-y-3 rounded-md border bg-background p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium">
            Live TDS Preview ({preview.selectedRegime} Regime
            {preview.selectedRegime === 'Old' ? ` · ${preview.ageProfile}` : ''})
          </p>
          <span className="text-[11px] text-muted-foreground">
            Monthly TDS = Remaining Annual Tax ÷ Remaining Months
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-5">
          <div className="space-y-1">
            <Label className="text-[11px]">Monthly Gross (₹)</Label>
            <Input
              type="number"
              className="h-8"
              value={previewMonthlyGross}
              onChange={(e) => setPreviewMonthlyGross(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Deductions / Exemptions</Label>
            <Input
              type="number"
              className="h-8"
              disabled={!currentRegime.allowChapterViaDeductions}
              value={previewDeductions}
              onChange={(e) => setPreviewDeductions(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Prev. Employer Income</Label>
            <Input
              type="number"
              className="h-8"
              value={previewPrevEmpIncome}
              onChange={(e) => setPreviewPrevEmpIncome(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Previous / YTD TDS</Label>
            <Input
              type="number"
              className="h-8"
              value={previewPrevTds}
              onChange={(e) => setPreviewPrevTds(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Remaining Months</Label>
            <Input
              type="number"
              min={1}
              max={12}
              className="h-8"
              value={previewRemainingMonths}
              onChange={(e) => setPreviewRemainingMonths(e.target.value)}
            />
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid gap-2 rounded-md border bg-muted/20 p-2.5 text-xs sm:grid-cols-3">
          <div>
            <p className="text-muted-foreground">Annual Gross Salary</p>
            <p className="font-semibold">{fmtInr(preview.annualGross)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Standard + Eligible Deductions</p>
            <p className="font-semibold">
              {fmtInr(preview.standardDeduction)}
              {preview.eligibleDeductions > 0 ? ` + ${fmtInr(preview.eligibleDeductions)}` : ''}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Taxable Annual Income</p>
            <p className="font-semibold">{fmtInr(preview.taxableAnnualIncome)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Tax before Rebate / Relief</p>
            <p className="font-semibold">{fmtInr(preview.taxBeforeRebateAndRelief)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Rebate / Marginal Relief</p>
            <p className="font-semibold">
              {fmtInr(preview.rebate)} / {fmtInr(preview.marginalRelief)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">
              Cess ({preview.cessPercent}%) · Total Annual Tax
            </p>
            <p className="font-semibold">
              {fmtInr(preview.cess)} · {fmtInr(preview.totalAnnualTax)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Previous / Already Deducted TDS</p>
            <p className="font-semibold">{fmtInr(preview.previousTds)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Remaining Tax Liability</p>
            <p className="font-semibold">{fmtInr(preview.remainingAnnualLiability)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">
              Monthly TDS ({preview.remainingMonths} mo)
            </p>
            <p className="text-sm font-bold text-primary">{fmtInr(preview.monthlyTds)}</p>
          </div>
        </div>

        {/* Slab-wise Tax Breakdown */}
        <div className="overflow-hidden rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="h-8 text-[11px]">Slab</TableHead>
                <TableHead className="h-8 text-right text-[11px]">Rate</TableHead>
                <TableHead className="h-8 text-right text-[11px]">Taxable Slice</TableHead>
                <TableHead className="h-8 text-right text-[11px]">Tax</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.slabBreakdown.map((line, idx) => (
                <TableRow key={idx} className={line.taxableAmount === 0 ? 'opacity-50' : ''}>
                  <TableCell className="py-1.5 text-[11px]">{line.label}</TableCell>
                  <TableCell className="py-1.5 text-right text-[11px]">
                    {line.ratePercent}%
                  </TableCell>
                  <TableCell className="py-1.5 text-right text-[11px]">
                    {fmtInr(line.taxableAmount)}
                  </TableCell>
                  <TableCell className="py-1.5 text-right text-[11px] font-medium">
                    {fmtInr(line.taxAmount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
