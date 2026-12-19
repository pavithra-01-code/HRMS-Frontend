import { ChevronDown, ChevronRight, Scale, TableProperties } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { GlobalPayrollTdsSimulationBreakdown } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  compareTdsRegimesPreview,
  INDIA_TDS_EMPLOYEE_CATEGORIES,
  type TdsAgeProfileKey,
  type TdsConfigDocument,
  type TdsRegimeKey,
} from '../../utils/tdsSlabs';

export type IndiaTdsTestState = {
  employeeCategory: string;
  regime: TdsRegimeKey;
  ageProfile: TdsAgeProfileKey;
  monthlyBasic: string;
  monthlyHra: string;
  monthlySpecial: string;
  annualBonus: string;
  annualVariablePay: string;
  hraExemption: string;
  chapterViaDeductions: string;
  previousEmployerIncome: string;
  previousTds: string;
  tdsAlreadyDeducted: string;
  remainingMonths: string;
};

export function createDefaultIndiaTdsTestState(
  defaultRegime: TdsRegimeKey = 'New',
): IndiaTdsTestState {
  return {
    employeeCategory: 'REGULAR',
    regime: defaultRegime,
    ageProfile: 'Below60',
    monthlyBasic: '55000',
    monthlyHra: '27500',
    monthlySpecial: '27500',
    annualBonus: '0',
    annualVariablePay: '0',
    hraExemption: '0',
    chapterViaDeductions: '150000',
    previousEmployerIncome: '0',
    previousTds: '0',
    tdsAlreadyDeducted: '0',
    remainingMonths: '12',
  };
}

function fmtInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type InputsProps = {
  value: IndiaTdsTestState;
  onChange: (next: IndiaTdsTestState) => void;
  financialYear: string;
};

export function IndiaTdsTestInputsForm({ value, onChange, financialYear }: InputsProps) {
  const [showComponentSplit, setShowComponentSplit] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const patch = (partial: Partial<IndiaTdsTestState>) => onChange({ ...value, ...partial });

  const monthlyGross =
    (Number(value.monthlyBasic) || 0) +
    (Number(value.monthlyHra) || 0) +
    (Number(value.monthlySpecial) || 0);

  function handleMonthlyGrossChange(raw: string) {
    const g = Math.max(0, Number(raw) || 0);
    const basic = Math.round(g * 0.5);
    const hra = Math.round(g * 0.25);
    const special = Math.max(0, g - basic - hra);
    patch({
      monthlyBasic: String(basic),
      monthlyHra: String(hra),
      monthlySpecial: String(special),
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/80 bg-muted/15 p-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          Quick TDS Test ({financialYear})
        </span>
        <Badge variant="outline" className="font-mono text-[10px]">
          Annual Gross: {fmtInr(monthlyGross * 12)}
        </Badge>
      </div>

      {/* 4 Clean Primary Inputs */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-[11px]">Tax Regime</Label>
          <Select
            value={value.regime}
            onValueChange={(v) => patch({ regime: v as TdsRegimeKey })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="New">New Tax Regime</SelectItem>
              <SelectItem value="Old">Old Tax Regime</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-[11px]">Monthly Gross Salary (₹)</Label>
            <button
              type="button"
              onClick={() => setShowComponentSplit((p) => !p)}
              className="text-[10px] font-medium text-primary hover:underline"
            >
              {showComponentSplit ? 'Hide split' : 'Split Basic/HRA'}
            </button>
          </div>
          <Input
            type="number"
            min={0}
            className="h-8 font-mono text-xs"
            value={String(monthlyGross)}
            onChange={(e) => handleMonthlyGrossChange(e.target.value)}
          />
        </div>

        {value.regime === 'Old' ? (
          <>
            <div className="space-y-1">
              <Label className="text-[11px]">Age Category (Old Regime)</Label>
              <Select
                value={value.ageProfile}
                onValueChange={(v) => patch({ ageProfile: v as TdsAgeProfileKey })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Below60">Below 60 years</SelectItem>
                  <SelectItem value="Senior">Senior Citizen (60–79)</SelectItem>
                  <SelectItem value="SuperSenior">Super Senior (80+)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Chapter VI-A Deductions — 80C/80D (₹)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.chapterViaDeductions}
                onChange={(e) => patch({ chapterViaDeductions: e.target.value })}
              />
            </div>
          </>
        ) : (
          <div className="space-y-1">
            <Label className="text-[11px]">Remaining Payroll Months (1–12)</Label>
            <Input
              type="number"
              min={1}
              max={12}
              className="h-8 font-mono text-xs"
              value={value.remainingMonths}
              onChange={(e) => patch({ remainingMonths: e.target.value })}
            />
          </div>
        )}

        {value.regime === 'Old' && (
          <div className="space-y-1">
            <Label className="text-[11px]">HRA Exemption u/s 10(13A) (₹)</Label>
            <Input
              type="number"
              min={0}
              className="h-8 font-mono text-xs"
              value={value.hraExemption}
              onChange={(e) => patch({ hraExemption: e.target.value })}
            />
          </div>
        )}

        {value.regime === 'Old' && (
          <div className="space-y-1">
            <Label className="text-[11px]">Remaining Payroll Months (1–12)</Label>
            <Input
              type="number"
              min={1}
              max={12}
              className="h-8 font-mono text-xs"
              value={value.remainingMonths}
              onChange={(e) => patch({ remainingMonths: e.target.value })}
            />
          </div>
        )}
      </div>

      {/* Optional Salary Component Split */}
      {showComponentSplit && (
        <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/60 bg-background/50 p-2">
          <div className="space-y-1">
            <Label className="text-[10px]">Monthly Basic (₹)</Label>
            <Input
              type="number"
              min={0}
              className="h-7 font-mono text-xs"
              value={value.monthlyBasic}
              onChange={(e) => patch({ monthlyBasic: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px]">Monthly HRA (₹)</Label>
            <Input
              type="number"
              min={0}
              className="h-7 font-mono text-xs"
              value={value.monthlyHra}
              onChange={(e) => patch({ monthlyHra: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px]">Monthly Special (₹)</Label>
            <Input
              type="number"
              min={0}
              className="h-7 font-mono text-xs"
              value={value.monthlySpecial}
              onChange={(e) => patch({ monthlySpecial: e.target.value })}
            />
          </div>
        </div>
      )}

      {/* Collapsible Advanced Scenario */}
      <div className="border-t border-border/60 pt-2">
        <button
          type="button"
          onClick={() => setShowAdvanced((p) => !p)}
          className="flex w-full items-center justify-between text-[11px] font-medium text-muted-foreground hover:text-foreground"
        >
          <span className="inline-flex items-center gap-1">
            {showAdvanced ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Advanced Scenario (Bonus, Mid-Year Joiner, Previous Employer &amp; YTD TDS)
          </span>
        </button>

        {showAdvanced && (
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-[11px]">Employee Category</Label>
              <Select
                value={value.employeeCategory}
                onValueChange={(v) => patch({ employeeCategory: v })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INDIA_TDS_EMPLOYEE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.code} value={cat.code}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Annual Bonus (₹)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.annualBonus}
                onChange={(e) => patch({ annualBonus: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Variable Pay / Arrears (₹)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.annualVariablePay}
                onChange={(e) => patch({ annualVariablePay: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Previous Employer Income (₹)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.previousEmployerIncome}
                onChange={(e) => patch({ previousEmployerIncome: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Previous Employer TDS (₹)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.previousTds}
                onChange={(e) => patch({ previousTds: e.target.value })}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-[11px]">TDS Already Deducted YTD (₹)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.tdsAlreadyDeducted}
                onChange={(e) => patch({ tdsAlreadyDeducted: e.target.value })}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

type ResultsProps = {
  tdsConfig: TdsConfigDocument;
  testState: IndiaTdsTestState;
  serverBreakdown?: GlobalPayrollTdsSimulationBreakdown | null;
};

export function IndiaTdsCalculationVisibilityPanel({
  tdsConfig,
  testState,
  serverBreakdown,
}: ResultsProps) {
  const [viewMode, setViewMode] = useState<'steps' | 'compare'>('steps');

  const category =
    INDIA_TDS_EMPLOYEE_CATEGORIES.find((c) => c.code === testState.employeeCategory) ??
    INDIA_TDS_EMPLOYEE_CATEGORIES[0];

  const monthlyBasic = Math.max(0, Number(testState.monthlyBasic) || 0);
  const monthlyHra = Math.max(0, Number(testState.monthlyHra) || 0);
  const monthlySpecial = Math.max(0, Number(testState.monthlySpecial) || 0);
  const monthlyGross = monthlyBasic + monthlyHra + monthlySpecial;
  const annualBonus = Math.max(0, Number(testState.annualBonus) || 0);
  const annualVariable = Math.max(0, Number(testState.annualVariablePay) || 0);
  const hraExemption = Math.max(0, Number(testState.hraExemption) || 0);
  const chapterVia = Math.max(0, Number(testState.chapterViaDeductions) || 0);
  const prevEmpIncome = Math.max(0, Number(testState.previousEmployerIncome) || 0);
  const prevTds = Math.max(0, Number(testState.previousTds) || 0);
  const ytdDeducted = Math.max(0, Number(testState.tdsAlreadyDeducted) || 0);
  const remainingMonths = Math.max(
    1,
    Math.min(12, Math.floor(Number(testState.remainingMonths) || 12)),
  );

  const localComparison = compareTdsRegimesPreview(tdsConfig, {
    ageProfile: testState.ageProfile,
    monthlyGross,
    annualGrossOverride:
      annualBonus > 0 || annualVariable > 0
        ? monthlyGross * 12 + annualBonus + annualVariable + prevEmpIncome
        : undefined,
    exemptionsDeductions: hraExemption + chapterVia,
    previousEmployerIncome: prevEmpIncome,
    previousTds: prevTds,
    tdsAlreadyDeducted: ytdDeducted,
    remainingMonths,
  });

  const activeLocal =
    testState.regime === 'Old' ? localComparison.oldRegime : localComparison.newRegime;

  const selectedRegime = serverBreakdown?.selectedRegime ?? activeLocal.selectedRegime;
  const ageProfile = serverBreakdown?.ageProfile ?? activeLocal.ageProfile;
  const annualGross = serverBreakdown?.annualGross ?? activeLocal.annualGross;
  const standardDeduction = serverBreakdown?.standardDeduction ?? activeLocal.standardDeduction;
  const eligibleDeductions = serverBreakdown?.eligibleDeductions ?? activeLocal.eligibleDeductions;
  const taxableAnnualIncome =
    serverBreakdown?.taxableAnnualIncome ?? activeLocal.taxableAnnualIncome;
  const slabTax = serverBreakdown?.taxBeforeRebateAndRelief ?? activeLocal.taxBeforeRebateAndRelief;
  const rebate = serverBreakdown?.rebate ?? activeLocal.rebate;
  const surcharge = serverBreakdown?.surcharge ?? 0;
  const marginalRelief = serverBreakdown?.marginalRelief ?? activeLocal.marginalRelief;
  const cessPercent = serverBreakdown?.cessPercent ?? activeLocal.cessPercent;
  const cess = serverBreakdown?.cess ?? activeLocal.cess;
  const totalAnnualTax = serverBreakdown?.totalAnnualTax ?? activeLocal.totalAnnualTax;
  const remainingLiability =
    serverBreakdown?.remainingAnnualLiability ?? activeLocal.remainingAnnualLiability;
  const monthlyTds = serverBreakdown?.monthlyTds ?? activeLocal.monthlyTds;
  const totalPriorCredits = serverBreakdown?.tdsAlreadyDeducted ?? prevTds + ytdDeducted;
  const effectiveRate = annualGross > 0 ? ((totalAnnualTax / annualGross) * 100).toFixed(2) : '0.00';

  const slabRows = serverBreakdown?.slabBreakdown?.length
    ? serverBreakdown.slabBreakdown.map((s) => ({
        label: s.label || `${fmtInr(s.min)} – ${s.max != null ? fmtInr(s.max) : 'Above'}`,
        taxableAmount: s.taxableAmount,
        ratePercent: s.ratePercent,
        taxAmount: s.taxAmount,
      }))
    : activeLocal.slabBreakdown;

  const compOld = serverBreakdown?.regimeComparison?.oldRegime ?? {
    annualGross: localComparison.oldRegime.annualGross,
    standardDeduction: localComparison.oldRegime.standardDeduction,
    eligibleDeductions: localComparison.oldRegime.eligibleDeductions,
    taxableAnnualIncome: localComparison.oldRegime.taxableAnnualIncome,
    slabTax: localComparison.oldRegime.taxBeforeRebateAndRelief,
    rebate: localComparison.oldRegime.rebate,
    marginalRelief: localComparison.oldRegime.marginalRelief,
    surcharge: 0,
    cess: localComparison.oldRegime.cess,
    totalAnnualTax: localComparison.oldRegime.totalAnnualTax,
    monthlyTds: localComparison.oldRegime.monthlyTds,
  };
  const compNew = serverBreakdown?.regimeComparison?.newRegime ?? {
    annualGross: localComparison.newRegime.annualGross,
    standardDeduction: localComparison.newRegime.standardDeduction,
    eligibleDeductions: localComparison.newRegime.eligibleDeductions,
    taxableAnnualIncome: localComparison.newRegime.taxableAnnualIncome,
    slabTax: localComparison.newRegime.taxBeforeRebateAndRelief,
    rebate: localComparison.newRegime.rebate,
    marginalRelief: localComparison.newRegime.marginalRelief,
    surcharge: 0,
    cess: localComparison.newRegime.cess,
    totalAnnualTax: localComparison.newRegime.totalAnnualTax,
    monthlyTds: localComparison.newRegime.monthlyTds,
  };
  const annualDiff =
    serverBreakdown?.regimeComparison?.annualTaxDifference ?? localComparison.annualTaxDifference;
  const monthlyDiff =
    serverBreakdown?.regimeComparison?.monthlyTdsDifference ?? localComparison.monthlyTdsDifference;
  const lowerTaxRegime =
    serverBreakdown?.regimeComparison?.lowerTaxRegime ?? localComparison.lowerTaxRegime;

  const stepRows: Array<{ step: string; label: string; value: string; highlight?: boolean }> = [
    { step: '1', label: 'Projected Annual Gross Salary', value: fmtInr(annualGross) },
    { step: '2', label: `Less: Standard Deduction (${selectedRegime})`, value: `−${fmtInr(standardDeduction)}` },
    {
      step: '3',
      label: 'Less: Exemptions & Chapter VI-A Deductions',
      value: selectedRegime === 'Old' ? `−${fmtInr(eligibleDeductions)}` : '₹0.00 (Not applicable in New)',
    },
    { step: '4', label: 'Annual Taxable Income', value: fmtInr(taxableAnnualIncome), highlight: true },
    { step: '5', label: 'Progressive Slab Tax (see slabs below)', value: fmtInr(slabTax) },
    { step: '6', label: 'Less: Sec 87A Rebate & Marginal Relief', value: `−${fmtInr(rebate + marginalRelief)}` },
    { step: '7', label: `Plus: Surcharge & Health/Ed. Cess (${cessPercent}%)`, value: `+${fmtInr(surcharge + cess)}` },
    { step: '8', label: 'Final Projected Annual Tax Liability', value: fmtInr(totalAnnualTax), highlight: true },
    { step: '9', label: 'Less: Previous Employer + YTD TDS Deducted', value: `−${fmtInr(totalPriorCredits)}` },
    {
      step: '10',
      label: `Monthly TDS (${fmtInr(remainingLiability)} ÷ ${remainingMonths} mo)`,
      value: fmtInr(monthlyTds),
      highlight: true,
    },
  ];

  return (
    <div className="space-y-3 text-xs">
      {/* Headline Result Banner */}
      <div className="rounded-xl border border-primary/40 bg-primary/10 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Monthly TDS Deduction ({selectedRegime} Regime{selectedRegime === 'Old' ? ` · ${ageProfile}` : ''})
            </p>
            <p className="font-mono text-lg font-bold text-primary">{fmtInr(monthlyTds)}</p>
          </div>
          <div className="text-right">
            <Badge variant={serverBreakdown ? 'default' : 'secondary'} className="text-[10px]">
              {serverBreakdown ? 'Server Verified' : 'Live Preview'}
            </Badge>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Annual Tax: <strong className="font-mono text-foreground">{fmtInr(totalAnnualTax)}</strong>{' '}
              ({effectiveRate}%)
            </p>
          </div>
        </div>
        <p className="mt-1.5 text-[10px] text-muted-foreground">
          {totalAnnualTax > 0
            ? `${category.label}: Taxable income ${fmtInr(taxableAnnualIncome)} is taxable under ${selectedRegime} Regime.`
            : `${category.label}: ₹0.00 tax — taxable income ${fmtInr(taxableAnnualIncome)} is within slab threshold / Sec 87A rebate.`}
        </p>
      </div>

      {/* View Switcher: Step-by-Step vs Old vs New Comparison */}
      <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border/70 bg-muted/20 p-1">
        <button
          type="button"
          onClick={() => setViewMode('steps')}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-all',
            viewMode === 'steps'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <TableProperties className="h-3.5 w-3.5" />
          Step-by-Step Breakdown
        </button>
        <button
          type="button"
          onClick={() => setViewMode('compare')}
          className={cn(
            'inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-all',
            viewMode === 'compare'
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Scale className="h-3.5 w-3.5" />
          Old vs New Regime
        </button>
      </div>

      {viewMode === 'steps' ? (
        <div className="space-y-3">
          {/* 10-Step Clean Calculation Summary Table (matching PF & PT) */}
          <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
            <div className="border-b border-border/70 bg-muted/30 px-3 py-1.5 text-[11px] font-semibold text-foreground">
              How Monthly TDS Is Calculated
            </div>
            <table className="w-full text-[11px]">
              <tbody className="divide-y divide-border/50">
                {stepRows.map((row) => (
                  <tr
                    key={row.step}
                    className={row.highlight ? 'bg-primary/5 font-semibold' : undefined}
                  >
                    <td className="w-6 px-2.5 py-1.5 font-mono text-muted-foreground">{row.step}.</td>
                    <td className="px-1 py-1.5 text-foreground">{row.label}</td>
                    <td
                      className={cn(
                        'px-2.5 py-1.5 text-right font-mono',
                        row.highlight ? 'text-primary' : 'text-foreground',
                      )}
                    >
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Compact Progressive Slab Table */}
          <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
            <div className="border-b border-border/70 bg-muted/30 px-3 py-1.5 text-[11px] font-semibold text-foreground">
              Progressive Slab Breakdown ({selectedRegime} Regime)
            </div>
            <table className="w-full text-[11px]">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr>
                  <th className="px-2.5 py-1 text-left font-medium">Slab</th>
                  <th className="px-2 py-1 text-right font-medium">Income in Slab</th>
                  <th className="px-2 py-1 text-right font-medium">Rate</th>
                  <th className="px-2.5 py-1 text-right font-medium">Tax</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {slabRows.map((row, idx) => (
                  <tr key={idx} className={row.taxableAmount > 0 ? undefined : 'opacity-45'}>
                    <td className="px-2.5 py-1">{row.label}</td>
                    <td className="px-2 py-1 text-right font-mono">{fmtInr(row.taxableAmount)}</td>
                    <td className="px-2 py-1 text-right font-mono">{row.ratePercent}%</td>
                    <td className="px-2.5 py-1 text-right font-mono font-medium">
                      {fmtInr(row.taxAmount)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-muted/30 font-semibold">
                  <td className="px-2.5 py-1.5" colSpan={3}>
                    Total Slab Tax
                  </td>
                  <td className="px-2.5 py-1.5 text-right font-mono">{fmtInr(slabTax)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Side-by-Side Old Regime vs New Regime Comparison */
        <div className="space-y-2 rounded-xl border border-border/80 bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Old vs New Tax Regime Comparison
            </span>
            <Badge variant="outline" className="text-[10px]">
              {lowerTaxRegime === 'Equal'
                ? 'Both Equal'
                : `${lowerTaxRegime} saves ${fmtInr(Math.abs(annualDiff))}/yr`}
            </Badge>
          </div>
          <div className="overflow-x-auto rounded border border-border/70">
            <table className="w-full text-[11px]">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-2 py-1.5 text-left font-medium">Particulars</th>
                  <th className="px-2 py-1.5 text-right font-medium">Old ({testState.ageProfile})</th>
                  <th className="px-2 py-1.5 text-right font-medium">New Regime</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 font-mono">
                <tr>
                  <td className="px-2 py-1 font-sans text-muted-foreground">Annual Gross Salary</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compOld.annualGross)}</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compNew.annualGross)}</td>
                </tr>
                <tr>
                  <td className="px-2 py-1 font-sans text-muted-foreground">Standard Deduction</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compOld.standardDeduction)}</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compNew.standardDeduction)}</td>
                </tr>
                <tr>
                  <td className="px-2 py-1 font-sans text-muted-foreground">Exemptions / 80C / 80D</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compOld.eligibleDeductions)}</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compNew.eligibleDeductions)}</td>
                </tr>
                <tr className="bg-muted/20 font-semibold">
                  <td className="px-2 py-1 font-sans">Taxable Income</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compOld.taxableAnnualIncome)}</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compNew.taxableAnnualIncome)}</td>
                </tr>
                <tr>
                  <td className="px-2 py-1 font-sans text-muted-foreground">Slab Tax</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compOld.slabTax)}</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compNew.slabTax)}</td>
                </tr>
                <tr>
                  <td className="px-2 py-1 font-sans text-muted-foreground">Rebate + Relief</td>
                  <td className="px-2 py-1 text-right">
                    −{fmtInr(compOld.rebate + compOld.marginalRelief)}
                  </td>
                  <td className="px-2 py-1 text-right">
                    −{fmtInr(compNew.rebate + compNew.marginalRelief)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2 py-1 font-sans text-muted-foreground">Surcharge + Cess</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compOld.surcharge + compOld.cess)}</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compNew.surcharge + compNew.cess)}</td>
                </tr>
                <tr className="bg-muted/30 font-semibold">
                  <td className="px-2 py-1 font-sans">Final Annual Tax</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compOld.totalAnnualTax)}</td>
                  <td className="px-2 py-1 text-right">{fmtInr(compNew.totalAnnualTax)}</td>
                </tr>
                <tr className="bg-primary/5 font-bold text-primary">
                  <td className="px-2 py-1.5 font-sans">Monthly TDS</td>
                  <td className="px-2 py-1.5 text-right">{fmtInr(compOld.monthlyTds)}</td>
                  <td className="px-2 py-1.5 text-right">{fmtInr(compNew.monthlyTds)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Difference (Old − New): <strong className="font-mono">{fmtInr(annualDiff)}/yr</strong> (
            <strong className="font-mono">{fmtInr(monthlyDiff)}/mo</strong>). Advisory only — payroll
            always uses the employee&apos;s authorized regime.
          </p>
        </div>
      )}
    </div>
  );
}
