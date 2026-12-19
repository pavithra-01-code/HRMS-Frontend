import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';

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
import { Switch } from '@/components/ui/switch';
import type {
  GlobalPayrollEosbSimulationBreakdown,
  GlobalPayrollGpssaSimulationBreakdown,
} from '@/services/hrms/globalPayroll';

import {
  EOSB_SALARY_BASE_OPTIONS,
  EOSB_SERVICE_BASIS_OPTIONS,
  computeServiceDurationFromDates,
  type EosbSalaryBaseVariable,
  type EosbServiceBasis,
  type UaeEosbConfig,
  type UaeEosbServiceTier,
} from '../../utils/uaeEosbConfig';
import {
  UAE_GPSSA_COMPONENT_CATALOG,
  type UaeGpssaConfig,
  type UaeGpssaSchemeConfig,
  type UaeGpssaSchemeKey,
} from '../../utils/uaeGpssaConfig';

function fmtMoney(amount: number, currency = 'AED'): string {
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/* ============================================================================
 * 1. EOSB Guided Formula Builder Cards (with Dynamic Multi-Tier Table)
 * ============================================================================ */
export function UaeEosbGuidedFormulaCards({
  cfg,
  onPatch,
  currencyCode,
  readableSummary,
}: {
  cfg: UaeEosbConfig;
  onPatch: (patch: Partial<UaeEosbConfig>) => void;
  currencyCode: string;
  readableSummary: string;
}) {
  const tiers = cfg.serviceTiers ?? [];

  function syncTiers(nextTiers: UaeEosbServiceTier[]) {
    const first = nextTiers[0];
    const second = nextTiers[1];
    onPatch({
      serviceTiers: nextTiers,
      serviceThresholdYears: first?.toYears ?? cfg.serviceThresholdYears,
      firstFiveYearsDaysPerYear: first?.daysPerYear ?? cfg.firstFiveYearsDaysPerYear,
      additionalYearsDaysPerYear: second?.daysPerYear ?? cfg.additionalYearsDaysPerYear,
    });
  }

  function addTier() {
    const last = tiers[tiers.length - 1];
    const prevFrom = last?.toYears ?? (last ? last.fromYears + 5 : 5);
    const updated = tiers.map((t, i) =>
      i === tiers.length - 1 && t.toYears === null ? { ...t, toYears: prevFrom } : t,
    );
    syncTiers([
      ...updated,
      {
        id: `tier-${Date.now()}`,
        fromYears: prevFrom,
        toYears: null,
        daysPerYear: 30,
        description: `Above ${prevFrom} Years`,
      },
    ]);
  }

  function updateTier(idx: number, patch: Partial<UaeEosbServiceTier>) {
    syncTiers(tiers.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  function removeTier(idx: number) {
    if (tiers.length <= 1) return;
    syncTiers(tiers.filter((_, i) => i !== idx));
  }

  function moveTier(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= tiers.length) return;
    const copy = [...tiers];
    const [item] = copy.splice(idx, 1);
    if (item) copy.splice(target, 0, item);
    syncTiers(copy);
  }

  return (
    <div className="space-y-3">
      {/* Legal Provenance & Verification Warning */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-amber-700 dark:text-amber-300">Illustrative UAE Gratuity Defaults — Verify Before Publish</p>
            <p className="mt-0.5 text-[11px] text-amber-800/85 dark:text-amber-200/85">
              {cfg.source} · Employer liability only (never reduces Employee Net Pay).
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium">
            <Switch
              checked={cfg.verified}
              onCheckedChange={(checked) =>
                onPatch({
                  verified: checked,
                  verificationDate: checked ? new Date().toISOString().slice(0, 10) : null,
                })
              }
            />
            <span>Legally Verified</span>
          </label>
        </div>
      </div>

      {/* Card 1 & 2: Wage Basis, Daily Divisor & Minimum Service */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
          <p className="text-xs font-semibold text-foreground">1. Wage Basis &amp; Daily Divisor</p>
          <div className="space-y-1">
            <Label className="text-[11px]">Eligible Salary Base</Label>
            <Select
              value={cfg.eligibleSalaryBase}
              onValueChange={(v) => onPatch({ eligibleSalaryBase: v as EosbSalaryBaseVariable })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EOSB_SALARY_BASE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value} className="text-xs">
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Daily Wage Divisor</Label>
            <Input
              type="number"
              min={1}
              max={366}
              className="h-8 font-mono text-xs"
              value={cfg.dayDivisor}
              onChange={(e) => onPatch({ dayDivisor: Math.max(1, Number(e.target.value) || 30) })}
            />
          </div>
        </div>

        <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
          <p className="text-xs font-semibold text-foreground">2. Minimum Service &amp; Partial Year</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[11px]">Min Service (Yrs)</Label>
              <Input
                type="number"
                min={0}
                step="0.5"
                className="h-8 font-mono text-xs"
                value={cfg.minEligibleServiceYears}
                onChange={(e) =>
                  onPatch({ minEligibleServiceYears: Math.max(0, Number(e.target.value) || 0) })
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Service Basis</Label>
              <Select
                value={cfg.serviceBasis}
                onValueChange={(v) => onPatch({ serviceBasis: v as EosbServiceBasis })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EOSB_SERVICE_BASIS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value} className="text-xs">
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/50 bg-background/40 px-2.5 py-1.5 text-xs">
            <span>Pro-rata Partial Year Calculation</span>
            <Switch
              checked={cfg.proratePartialYear}
              onCheckedChange={(checked) => onPatch({ proratePartialYear: checked })}
            />
          </label>
        </div>
      </div>

      {/* Card 3: Dynamic Service Tier Table */}
      <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-foreground">3. Configurable Service Tiers</p>
            <p className="text-[11px] text-muted-foreground">
              Add, edit, reorder, or remove gratuity tiers. Each tier calculates independently for service years within its bracket.
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={addTier}>
            <Plus className="h-3.5 w-3.5" /> Add Tier
          </Button>
        </div>

        <div className="space-y-2">
          {tiers.map((tier, idx) => (
            <div
              key={tier.id}
              className="grid grid-cols-12 items-end gap-2 rounded-lg border border-border/60 bg-background/50 p-2"
            >
              <div className="col-span-3 space-y-1">
                <Label className="text-[10px]">Description</Label>
                <Input
                  className="h-8 text-xs"
                  value={tier.description}
                  onChange={(e) => updateTier(idx, { description: e.target.value })}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-[10px]">From (Yrs)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.5"
                  className="h-8 font-mono text-xs"
                  value={tier.fromYears}
                  onChange={(e) => updateTier(idx, { fromYears: Math.max(0, Number(e.target.value) || 0) })}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-[10px]">To (Blank=∞)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.5"
                  placeholder="Open"
                  className="h-8 font-mono text-xs"
                  value={tier.toYears ?? ''}
                  onChange={(e) =>
                    updateTier(idx, {
                      toYears: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-[10px]">Days / Yr</Label>
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={tier.daysPerYear}
                  onChange={(e) => updateTier(idx, { daysPerYear: Math.max(0, Number(e.target.value) || 0) })}
                />
              </div>
              <div className="col-span-3 flex items-center justify-end gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  disabled={idx === 0}
                  onClick={() => moveTier(idx, -1)}
                  title="Move tier up"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  disabled={idx === tiers.length - 1}
                  onClick={() => moveTier(idx, 1)}
                  title="Move tier down"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  disabled={tiers.length <= 1}
                  onClick={() => removeTier(idx)}
                  title="Remove tier"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Card 4: Maximum Benefit Cap */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/15 p-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-[11px]">4. Maximum Cap (Months of Wage Base)</Label>
          <Input
            type="number"
            min={0}
            className="h-8 font-mono text-xs"
            value={cfg.maxCapMonths}
            onChange={(e) => onPatch({ maxCapMonths: Math.max(0, Number(e.target.value) || 0) })}
          />
          <p className="text-[10px] text-muted-foreground">Default illustrative reference: 24 months.</p>
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Optional Monetary Cap ({currencyCode})</Label>
          <Input
            type="number"
            min={0}
            placeholder="None"
            className="h-8 font-mono text-xs"
            value={cfg.maxCapAmount ?? ''}
            onChange={(e) =>
              onPatch({
                maxCapAmount: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
              })
            }
          />
        </div>
      </div>

      {/* Plain-English Formula Preview */}
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
        <p className="font-semibold text-emerald-400">Live Plain-English Formula Preview</p>
        <p className="mt-1 leading-relaxed text-muted-foreground">{readableSummary}</p>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. GPSSA Guided Formula Builder Cards (3 Separate Cards + Component Mapping)
 * ============================================================================ */
export function UaeGpssaGuidedFormulaCards({
  cfg,
  onPatchConfig,
  onPatchScheme,
  currencyCode,
}: {
  cfg: UaeGpssaConfig;
  onPatchConfig: (patch: Partial<UaeGpssaConfig>) => void;
  onPatchScheme: (patch: Partial<UaeGpssaSchemeConfig>) => void;
  currencyCode: string;
}) {
  const active = cfg.schemes[cfg.activeScheme];
  const included = cfg.pensionableComponents ?? ['BASIC', 'HOUSING', 'TRANSPORT'];
  const excluded = UAE_GPSSA_COMPONENT_CATALOG.filter((c) => !included.includes(c.code));

  function toggleComponent(code: string) {
    const exists = included.includes(code);
    if (exists && included.length <= 1) return; // keep at least 1 component
    const next = exists ? included.filter((c) => c !== code) : [...included, code];
    onPatchConfig({ pensionableComponents: next });
  }

  return (
    <div className="space-y-3">
      {/* Scheme Selector & Legal Verification */}
      <div className="space-y-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold text-amber-700 dark:text-amber-300">GPSSA Pension Scheme Profile</p>
            <p className="text-[11px] text-amber-800/85 dark:text-amber-200/85">{cfg.legalReference}</p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[11px] font-medium text-amber-800 dark:text-amber-200">
            <Switch
              checked={cfg.verified}
              onCheckedChange={(checked) =>
                onPatchConfig({
                  verified: checked,
                  verificationDate: checked ? new Date().toISOString().slice(0, 10) : '',
                })
              }
            />
            <span>Legally Verified</span>
          </label>
        </div>
        <Select
          value={cfg.activeScheme}
          onValueChange={(v) => onPatchConfig({ activeScheme: v as UaeGpssaSchemeKey })}
        >
          <SelectTrigger className="h-8 bg-background/70 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NEW_LAW_57_2023" className="text-xs">
              New Scheme – Federal Decree-Law No. 57 of 2023 (11% EE / 15% ER / 2.5% Gov)
            </SelectItem>
            <SelectItem value="OLD_LAW_7_1999" className="text-xs">
              Old Scheme – Federal Law No. 7 of 1999 (5% EE / 12.5% ER / 2.5% Gov)
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Pensionable Wage Component Mapping */}
      <div className="space-y-2.5 rounded-xl border border-border/70 bg-muted/15 p-3">
        <div>
          <p className="text-xs font-semibold text-foreground">Pensionable Wage Component Mapping</p>
          <p className="text-[11px] text-muted-foreground">
            Select which salary components sum into the GPSSA Pensionable Wage before floor/ceiling clamping.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {UAE_GPSSA_COMPONENT_CATALOG.map((comp) => {
            const isInc = included.includes(comp.code);
            return (
              <button
                key={comp.code}
                type="button"
                onClick={() => toggleComponent(comp.code)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  isInc
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-border/60 bg-background/40 text-muted-foreground hover:text-foreground'
                }`}
              >
                {isInc ? '✓ ' : '+ '}
                {comp.label} ({comp.code})
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-2">
          <div className="rounded-lg border border-border/50 bg-background/40 p-2">
            <span className="text-muted-foreground">Included: </span>
            <span className="font-mono text-emerald-700 dark:text-emerald-300">{included.join(' + ')}</span>
          </div>
          <div className="rounded-lg border border-border/50 bg-background/40 p-2">
            <span className="text-muted-foreground">Excluded: </span>
            <span className="font-mono text-muted-foreground">
              {excluded.length > 0 ? excluded.map((e) => e.code).join(', ') : 'None'}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="space-y-1.5 rounded-lg border border-border/50 bg-background/40 p-2">
            <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
              <span>Apply Wage Floor ({currencyCode})</span>
              <Switch
                checked={active.applyFloor}
                onCheckedChange={(checked) => onPatchScheme({ applyFloor: checked })}
              />
            </label>
            {active.applyFloor && (
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={active.minContributionSalary ?? ''}
                onChange={(e) =>
                  onPatchScheme({
                    minContributionSalary: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            )}
          </div>
          <div className="space-y-1.5 rounded-lg border border-border/50 bg-background/40 p-2">
            <label className="flex cursor-pointer items-center justify-between text-xs font-medium">
              <span>Apply Wage Ceiling ({currencyCode})</span>
              <Switch
                checked={active.applyCeiling}
                onCheckedChange={(checked) => onPatchScheme({ applyCeiling: checked })}
              />
            </label>
            {active.applyCeiling && (
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={active.maxContributionSalary ?? ''}
                onChange={(e) =>
                  onPatchScheme({
                    maxContributionSalary: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            )}
          </div>
        </div>
      </div>

      {/* 3 Separate Calculation Cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {/* Card 1: Employee Pension Contribution */}
        <div className="space-y-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">1. Employee Share</span>
            <Badge variant="outline" className="border-rose-500/40 text-[9px] text-rose-700 dark:text-rose-300">
              Deduction
            </Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Employee Rate (%)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.5"
              className="h-8 font-mono text-xs"
              value={active.employeeRate ?? 0}
              onChange={(e) => onPatchScheme({ employeeRate: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">
            Pensionable Wage × {active.employeeRate ?? 0}%
          </p>
        </div>

        {/* Card 2: Employer Pension Contribution */}
        <div className="space-y-2 rounded-xl border border-sky-500/30 bg-sky-500/5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">2. Employer Share</span>
            <Badge variant="outline" className="border-sky-500/40 text-[9px] text-sky-700 dark:text-sky-300">
              Employer Cost
            </Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Employer Rate (%)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.5"
              className="h-8 font-mono text-xs"
              value={active.employerRate ?? 0}
              onChange={(e) => onPatchScheme({ employerRate: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">
            Pensionable Wage × {active.employerRate ?? 0}% (0 Net Pay impact)
          </p>
        </div>

        {/* Card 3: Government Support Contribution */}
        <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">3. Gov Support</span>
            <Switch
              checked={active.governmentSupportEnabled}
              onCheckedChange={(checked) => onPatchScheme({ governmentSupportEnabled: checked })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Support Rate (%)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.5"
              disabled={!active.governmentSupportEnabled}
              className="h-8 font-mono text-xs"
              value={active.governmentSupportRate ?? 0}
              onChange={(e) =>
                onPatchScheme({ governmentSupportRate: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">
            {active.governmentSupportEnabled
              ? `Wage < ${currencyCode} ${(active.governmentSupportMaxSalary ?? 0).toLocaleString('en-US') || '∞'} × ${active.governmentSupportRate ?? 0}%`
              : 'Disabled for this scheme'}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. EOSB Test & Preview (Date Calculator + Backend Tier-by-Tier Breakdown)
 * ============================================================================ */
export function UaeEosbTestBreakdownPanel({
  joiningDate,
  terminationDate,
  onJoiningDateChange,
  onTerminationDateChange,
  onApplyComputedDates,
  eligibleFlag,
  duplicateFlag,
  onEligibleChange,
  onDuplicateChange,
  breakdown,
  currencyCode,
}: {
  joiningDate: string;
  terminationDate: string;
  onJoiningDateChange: (v: string) => void;
  onTerminationDateChange: (v: string) => void;
  onApplyComputedDates: (years: number, months: number) => void;
  eligibleFlag: boolean;
  duplicateFlag: boolean;
  onEligibleChange: (v: boolean) => void;
  onDuplicateChange: (v: boolean) => void;
  breakdown?: GlobalPayrollEosbSimulationBreakdown | null;
  currencyCode: string;
}) {
  const computed = computeServiceDurationFromDates(joiningDate, terminationDate);

  return (
    <div className="space-y-3">
      {/* Joining & Termination Date Helper + Eligibility/Duplicate Switches */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <Label className="text-[11px]">Joining Date (Optional Date Calculator)</Label>
          <Input
            type="date"
            className="h-8 text-xs"
            value={joiningDate}
            onChange={(e) => {
              onJoiningDateChange(e.target.value);
              const d = computeServiceDurationFromDates(e.target.value, terminationDate);
              if (d) onApplyComputedDates(d.years, d.months);
            }}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px]">Termination / Calculation Date</Label>
          <Input
            type="date"
            className="h-8 text-xs"
            value={terminationDate}
            onChange={(e) => {
              onTerminationDateChange(e.target.value);
              const d = computeServiceDurationFromDates(joiningDate, e.target.value);
              if (d) onApplyComputedDates(d.years, d.months);
            }}
          />
        </div>
      </div>
      {computed && (
        <p className="text-[11px] text-emerald-400">
          Computed Service from Dates: <strong>{computed.years}y {computed.months}m {computed.days}d</strong> ({computed.totalYears} yrs)
        </p>
      )}
      <div className="flex flex-wrap gap-4 rounded-lg border border-border/60 bg-background/40 px-2.5 py-2 text-[11px]">
        <label className="flex cursor-pointer items-center gap-2">
          <Switch checked={eligibleFlag} onCheckedChange={onEligibleChange} />
          <span>Eligible Employee</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Switch checked={duplicateFlag} onCheckedChange={onDuplicateChange} />
          <span>Simulate Duplicate Settlement</span>
        </label>
      </div>

      {/* Backend Tier-by-Tier Breakdown Table */}
      {breakdown && (
        <div className="space-y-2.5">
          <div className="overflow-hidden rounded-xl border border-border/70">
            <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3 py-2">
              <h4 className="text-xs font-semibold text-foreground">UAE Gratuity Calculation Breakdown</h4>
              <Badge variant="outline" className="border-sky-500/40 bg-sky-500/10 text-[10px] text-sky-700 dark:text-sky-300">
                Employer Liability Only
              </Badge>
            </div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-border/40">
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">Eligible Service</td>
                  <td className="px-3 py-1.5 text-right font-mono">{breakdown.eligibleServiceYears} yrs</td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">
                    Daily Wage ({fmtMoney(breakdown.eligibleSalaryBase, currencyCode)} / {breakdown.dayDivisor})
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono">{fmtMoney(breakdown.dailySalary, currencyCode)}</td>
                </tr>
                {(breakdown.tierBreakdowns ?? []).map((t) => (
                  <tr key={t.tierOrder}>
                    <td className="px-3 py-1.5 text-muted-foreground">
                      Tier {t.tierOrder} ({t.description}): {t.serviceYearsInTier} yrs × {t.daysPerYear} days/yr = {t.gratuityDays} days
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono">{fmtMoney(t.tierAmount, currencyCode)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">Total Before Cap</td>
                  <td className="px-3 py-1.5 text-right font-mono">{fmtMoney(breakdown.totalBeforeCap, currencyCode)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">
                    Maximum Benefit Cap ({breakdown.maxCapMonths} months) · Applied: {breakdown.capApplied ? 'Yes' : 'No'}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono">
                    {breakdown.maxCapAmount != null ? fmtMoney(breakdown.maxCapAmount, currencyCode) : 'No Cap'}
                  </td>
                </tr>
                <tr className="bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300">
                  <td className="px-3 py-1.5">Final Gratuity Amount (Employer Liability)</td>
                  <td className="px-3 py-1.5 text-right font-mono">{fmtMoney(breakdown.finalGratuityAmount, currencyCode)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          {breakdown.eligibilityReason && (
            <p className="text-[11px] text-muted-foreground">{breakdown.eligibilityReason}</p>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. GPSSA Test & Preview (Component Inputs + Backend Breakdown Table)
 * ============================================================================ */
export function UaeGpssaTestBreakdownPanel({
  registered,
  duplicateFlag,
  onRegisteredChange,
  onDuplicateChange,
  breakdown,
  currencyCode,
}: {
  registered: boolean;
  duplicateFlag: boolean;
  onRegisteredChange: (v: boolean) => void;
  onDuplicateChange: (v: boolean) => void;
  breakdown?: GlobalPayrollGpssaSimulationBreakdown | null;
  currencyCode: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4 rounded-lg border border-border/60 bg-background/40 px-2.5 py-2 text-[11px]">
        <label className="flex cursor-pointer items-center gap-2">
          <Switch checked={registered} onCheckedChange={onRegisteredChange} />
          <span>GPSSA Registered</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <Switch checked={duplicateFlag} onCheckedChange={onDuplicateChange} />
          <span>Simulate Duplicate in Period</span>
        </label>
      </div>

      {breakdown && (
        <div className="space-y-2.5">
          <div
            className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
              breakdown.isEligible !== false
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
            }`}
          >
            {breakdown.isEligible !== false ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div>
              <p className="font-semibold">
                {breakdown.isEligible !== false ? 'Eligible for GPSSA' : 'Ineligible / Excluded'} · {breakdown.schemeName}
              </p>
              {breakdown.eligibilityReason && (
                <p className="text-[11px] opacity-90">{breakdown.eligibilityReason}</p>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border/70">
            <div className="border-b border-border/60 bg-muted/30 px-3 py-2">
              <h4 className="text-xs font-semibold text-foreground">GPSSA Pension Calculation Breakdown</h4>
            </div>
            <table className="w-full text-xs">
              <tbody className="divide-y divide-border/40">
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">Pensionable Components</td>
                  <td className="px-3 py-1.5 text-right font-mono">
                    {(breakdown.includedComponents ?? ['BASIC', 'HOUSING', 'TRANSPORT']).join(' + ')}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">Input Pensionable Wage</td>
                  <td className="px-3 py-1.5 text-right font-mono">{fmtMoney(breakdown.inputSalary, currencyCode)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">
                    Wage Floor / Ceiling Applied
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono">
                    {breakdown.clampedByMin
                      ? `Floor Applied (${fmtMoney(breakdown.minContributionSalary ?? 0, currencyCode)})`
                      : breakdown.clampedByMax
                        ? `Ceiling Applied (${fmtMoney(breakdown.maxContributionSalary ?? 0, currencyCode)})`
                        : 'Within Bounds'}
                  </td>
                </tr>
                <tr>
                  <td className="px-3 py-1.5 text-muted-foreground">Final Contribution Base</td>
                  <td className="px-3 py-1.5 text-right font-mono font-semibold">
                    {fmtMoney(breakdown.actualContributionSalary, currencyCode)}
                  </td>
                </tr>
                <tr className="bg-rose-500/10">
                  <td className="px-3 py-1.5 font-medium text-rose-700 dark:text-rose-300">
                    Employee Deduction ({breakdown.employeeRate}% — Reduces Net Pay)
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono font-semibold text-rose-700 dark:text-rose-300">
                    {fmtMoney(breakdown.employeeContribution, currencyCode)}
                  </td>
                </tr>
                <tr className="bg-sky-500/10">
                  <td className="px-3 py-1.5 font-medium text-sky-700 dark:text-sky-300">
                    Employer Pension Cost ({breakdown.employerRate}% — Employer Liability)
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono font-semibold text-sky-700 dark:text-sky-300">
                    {fmtMoney(breakdown.employerContribution, currencyCode)}
                  </td>
                </tr>
                <tr className="bg-emerald-500/10">
                  <td className="px-3 py-1.5 font-medium text-emerald-700 dark:text-emerald-300">
                    Government Support ({breakdown.governmentSupportEligible ? `${breakdown.governmentSupportRate}%` : 'Not Applicable'})
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                    {fmtMoney(breakdown.governmentSupportAmount, currencyCode)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {breakdown.duplicateBlocked && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Duplicate GPSSA contribution blocked for this period.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
