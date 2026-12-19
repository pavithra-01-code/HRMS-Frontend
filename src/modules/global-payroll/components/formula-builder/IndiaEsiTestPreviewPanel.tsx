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
import { Switch } from '@/components/ui/switch';
import type { GlobalPayrollEsiSimulationBreakdown } from '@/services/hrms/globalPayroll';

import {
  computeIndiaEsiBreakdown,
  DEFAULT_ESI_CATALOG_COMPONENTS,
  resolveEsiContributionPeriod,
  type IndiaEsiGuidedState,
} from '../../utils/indiaEsiConfig';

export type IndiaEsiTestState = {
  employeeCategory: string;
  payrollMonth: number;
  coveredInCurrentPeriod: boolean;
  componentAmounts: Record<string, string>;
};

export function createDefaultIndiaEsiTestState(): IndiaEsiTestState {
  return {
    employeeCategory: 'PERMANENT',
    payrollMonth: 5,
    coveredInCurrentPeriod: false,
    componentAmounts: {
      BASIC: '10000',
      HRA: '5000',
      SPECIAL: '5000',
      OTHER_EARN: '0',
      BONUS: '0',
      VARIABLE_PAY: '0',
      OVERTIME: '0',
    },
  };
}

const MONTHS = [
  { value: 4, label: 'April (Apr–Sep)' },
  { value: 5, label: 'May (Apr–Sep)' },
  { value: 6, label: 'June (Apr–Sep)' },
  { value: 7, label: 'July (Apr–Sep)' },
  { value: 8, label: 'August (Apr–Sep)' },
  { value: 9, label: 'September (Apr–Sep)' },
  { value: 10, label: 'October (Oct–Mar)' },
  { value: 11, label: 'November (Oct–Mar)' },
  { value: 12, label: 'December (Oct–Mar)' },
  { value: 1, label: 'January (Oct–Mar)' },
  { value: 2, label: 'February (Oct–Mar)' },
  { value: 3, label: 'March (Oct–Mar)' },
];

function fmtInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type InputsProps = {
  value: IndiaEsiTestState;
  onChange: (next: IndiaEsiTestState) => void;
  esiState: IndiaEsiGuidedState;
};

export function IndiaEsiTestInputsForm({ value, onChange, esiState }: InputsProps) {
  const period = resolveEsiContributionPeriod(
    value.payrollMonth,
    esiState.period1,
    esiState.period2,
  );
  const patchAmount = (code: string, raw: string) =>
    onChange({
      ...value,
      componentAmounts: { ...value.componentAmounts, [code]: raw },
    });

  return (
    <div className="space-y-3 rounded-xl border border-border/80 bg-muted/15 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">ESI Test Scenario</span>
        <Badge variant="outline" className="text-[10px]">
          Contribution Period: {period}
        </Badge>
      </div>

      <div className="space-y-1">
        <Label className="text-[11px]">Payroll Month</Label>
        <Select
          value={String(value.payrollMonth)}
          onValueChange={(v) => onChange({ ...value, payrollMonth: Number(v) || 4 })}
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m) => (
              <SelectItem key={m.value} value={String(m.value)} className="text-xs">
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Salary Components */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {DEFAULT_ESI_CATALOG_COMPONENTS.slice(0, 4).map((comp) => {
          const isIncluded = esiState.wageComponents.includes(comp.code);
          return (
            <div key={comp.code} className="space-y-1">
              <Label className="flex items-center justify-between text-[11px]">
                <span>{comp.code}</span>
                <span
                  className={
                    isIncluded
                      ? 'text-[9px] font-semibold text-emerald-400'
                      : 'text-[9px] text-muted-foreground'
                  }
                >
                  {isIncluded ? 'In ESI' : 'Excl'}
                </span>
              </Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.componentAmounts[comp.code] ?? '0'}
                onChange={(e) => patchAmount(comp.code, e.target.value)}
              />
            </div>
          );
        })}
      </div>

      <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs">
        <div>
          <span className="font-medium text-foreground">
            Covered at Start of Contribution Period ({period})
          </span>
          <p className="text-[10px] text-muted-foreground">
            Simulates mid-period wage revision above ₹{esiState.wageThreshold.toLocaleString('en-IN')} under statutory continuation
          </p>
        </div>
        <Switch
          checked={value.coveredInCurrentPeriod}
          onCheckedChange={(checked) => onChange({ ...value, coveredInCurrentPeriod: checked })}
        />
      </label>
    </div>
  );
}

type ResultsProps = {
  esiState: IndiaEsiGuidedState;
  testState: IndiaEsiTestState;
  serverBreakdown?: GlobalPayrollEsiSimulationBreakdown | null;
};

export function IndiaEsiCalculationVisibilityPanel({
  esiState,
  testState,
  serverBreakdown,
}: ResultsProps) {
  const numericAmounts: Record<string, number> = {};
  for (const [k, v] of Object.entries(testState.componentAmounts)) {
    numericAmounts[k] = Math.max(0, Number(v) || 0);
  }

  const local = computeIndiaEsiBreakdown(esiState, {
    componentAmounts: numericAmounts,
    payrollMonth: testState.payrollMonth,
    coveredInCurrentPeriod: testState.coveredInCurrentPeriod,
  });

  const totalGross = serverBreakdown?.totalGrossSalary ?? local.totalGrossSalary;
  const esiWageBase = serverBreakdown?.esiWageBase ?? local.esiWageBase;
  const threshold = serverBreakdown?.eligibilityThreshold ?? local.eligibilityThreshold;
  const period = serverBreakdown?.contributionPeriod ?? local.contributionPeriod;
  const status = serverBreakdown?.eligibilityStatus ?? local.eligibilityStatus;
  const reason = serverBreakdown?.eligibilityReason ?? local.eligibilityReason;
  const isEligible = serverBreakdown?.isEligible ?? local.isEligible;
  const eeRate = serverBreakdown?.employeeRatePercent ?? local.employeeRatePercent;
  const eeEsi = serverBreakdown?.employeeEsi ?? local.employeeEsi;
  const erRate = serverBreakdown?.employerRatePercent ?? local.employerRatePercent;
  const erEsi = serverBreakdown?.employerEsi ?? local.employerEsi;
  const totalEsi = serverBreakdown?.totalEsiContribution ?? local.totalEsiContribution;
  const rows = serverBreakdown?.componentBreakdown?.length
    ? serverBreakdown.componentBreakdown
    : local.componentBreakdown;

  return (
    <div className="space-y-3 text-xs">
      {/* Headline Result Banner */}
      <div className="rounded-xl border border-primary/40 bg-primary/10 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Employee ESI Deduction (Net Pay Deduction)
            </p>
            <p className="font-mono text-lg font-bold text-primary">{fmtInr(eeEsi)}</p>
          </div>
          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              <Badge variant={serverBreakdown ? 'default' : 'secondary'} className="text-[10px]">
                {serverBreakdown ? 'Server Verified' : 'Live Preview'}
              </Badge>
              <Badge variant={isEligible ? 'default' : 'outline'} className="text-[10px]">
                {status}
              </Badge>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Employer ESI (Separate Cost):{' '}
              <strong className="font-mono text-foreground">{fmtInr(erEsi)}</strong>
            </p>
          </div>
        </div>
        <p className="mt-1.5 text-[10px] text-muted-foreground">{reason}</p>
      </div>

      {/* B. ESI Wage Base Component Table */}
      <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
        <div className="border-b border-border/70 bg-muted/30 px-3 py-1.5 text-[11px] font-semibold text-foreground">
          ESI Wage Base Calculation ({period})
        </div>
        <table className="w-full text-[11px]">
          <thead className="bg-muted/20 text-muted-foreground">
            <tr>
              <th className="px-2.5 py-1 text-left font-medium">Salary Component</th>
              <th className="px-2 py-1 text-right font-medium">Amount</th>
              <th className="px-2.5 py-1 text-right font-medium">Included in ESI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50">
            {rows.map((row) => (
              <tr key={row.componentCode} className={row.includedInEsi ? undefined : 'opacity-55'}>
                <td className="px-2.5 py-1">
                  <span className="font-medium text-foreground">{row.componentLabel}</span>{' '}
                  <span className="font-mono text-[10px] text-muted-foreground">
                    ({row.componentCode})
                  </span>
                </td>
                <td className="px-2 py-1 text-right font-mono">{fmtInr(row.amount)}</td>
                <td className="px-2.5 py-1 text-right">
                  <Badge
                    variant={row.includedInEsi ? 'default' : 'outline'}
                    className="text-[9px]"
                  >
                    {row.includedInEsi ? 'Yes' : 'No'}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* F. Final Calculation Summary Table */}
      <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
        <div className="border-b border-border/70 bg-muted/30 px-3 py-1.5 text-[11px] font-semibold text-foreground">
          Final ESI Calculation Summary
        </div>
        <table className="w-full text-[11px]">
          <tbody className="divide-y divide-border/50">
            <tr>
              <td className="px-2.5 py-1.5 text-muted-foreground">Total Gross Salary</td>
              <td className="px-2.5 py-1.5 text-right font-mono">{fmtInr(totalGross)}</td>
            </tr>
            <tr className="bg-muted/15 font-semibold">
              <td className="px-2.5 py-1.5">Final ESI Wage Base</td>
              <td className="px-2.5 py-1.5 text-right font-mono">{fmtInr(esiWageBase)}</td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 text-muted-foreground">Eligibility Threshold</td>
              <td className="px-2.5 py-1.5 text-right font-mono">{fmtInr(threshold)}</td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 text-muted-foreground">Eligibility Status</td>
              <td className="px-2.5 py-1.5 text-right font-semibold">{status}</td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 text-muted-foreground">
                Employee ESI ({eeRate}% × {fmtInr(esiWageBase)}) — Employee Deduction
              </td>
              <td className="px-2.5 py-1.5 text-right font-mono font-semibold text-primary">
                {fmtInr(eeEsi)}
              </td>
            </tr>
            <tr>
              <td className="px-2.5 py-1.5 text-muted-foreground">
                Employer ESI ({erRate}% × {fmtInr(esiWageBase)}) — Employer Cost Only
              </td>
              <td className="px-2.5 py-1.5 text-right font-mono font-semibold">
                {fmtInr(erEsi)}
              </td>
            </tr>
            <tr className="bg-primary/5 font-bold">
              <td className="px-2.5 py-1.5">Total ESI Contribution (Informational)</td>
              <td className="px-2.5 py-1.5 text-right font-mono text-primary">
                {fmtInr(totalEsi)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
