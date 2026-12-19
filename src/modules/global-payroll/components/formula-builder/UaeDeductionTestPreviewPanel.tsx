import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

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
import type { GlobalPayrollUaeDeductionSimulationBreakdown } from '@/services/hrms/globalPayroll';

import type { UaeGuidedDeductionState } from '../../utils/uaeGuidedDeductionConfig';

export type UaeLoanRecordStatus = 'Active' | 'Cancelled' | 'Rejected' | 'Closed';

export type UaeDeductionTestState = {
  employeeLabel: string;
  employeeCategory: string;
  recordReference: string;
  recordStatus: UaeLoanRecordStatus;
  basicSalary: string;
  salaryBase: string;
  originalAmount: string;
  alreadyRecovered: string;
  outstandingBalance: string;
  approvedAmount: string;
  recoveryStartDate: string;
  payrollPeriodDate: string;
  employeeActive: boolean;
  incidentCount: string;
  noticeRequired: string;
  noticeServed: string;
  unpaidDays: string;
  medicalBill: string;
  copayPercentage: string;
  existingPeriodDeductions: string;
  approved: boolean;
  duplicateFlag: boolean;
};

export function createDefaultUaeDeductionTestState(
  config: UaeGuidedDeductionState,
): UaeDeductionTestState {
  const isAdvance = config.deductionType === 'SalaryAdvance';
  const isLoan = config.deductionType === 'LoanEmi';
  return {
    employeeLabel: 'Sample UAE Employee',
    employeeCategory: 'Full-Time UAE Staff',
    recordReference: isLoan ? 'LN-UAE-2026-001' : isAdvance ? 'ADV-UAE-2026-001' : 'DED-2026-001',
    recordStatus: 'Active',
    basicSalary: '6000',
    salaryBase: '10000',
    originalAmount: isLoan ? '15000' : isAdvance ? '12000' : '5000',
    alreadyRecovered: isLoan ? '5000' : isAdvance ? '4000' : '2000',
    outstandingBalance: isLoan ? '10000' : isAdvance ? '8000' : '3000',
    approvedAmount: isLoan ? '1500' : isAdvance ? '2000' : String(config.fixedAmount || 1000),
    recoveryStartDate: '2026-01-01',
    payrollPeriodDate: '2026-11-30',
    employeeActive: true,
    incidentCount: '2',
    noticeRequired: '30',
    noticeServed: '20',
    unpaidDays: '2',
    medicalBill: '2000',
    copayPercentage: String(config.percentage || 20),
    existingPeriodDeductions: '0',
    approved: true,
    duplicateFlag: false,
  };
}

function fmtMoney(amount: number, currency = 'AED'): string {
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type InputsProps = {
  value: UaeDeductionTestState;
  onChange: (next: UaeDeductionTestState) => void;
  config: UaeGuidedDeductionState;
  currencyCode: string;
};

export function UaeDeductionTestInputsForm({
  value,
  onChange,
  config,
  currencyCode,
}: InputsProps) {
  const t = config.deductionType;
  const isAdvOrLoan = t === 'SalaryAdvance' || t === 'LoanEmi';

  return (
    <div className="space-y-3 rounded-xl border border-border/80 bg-muted/15 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          {t === 'SalaryAdvance'
            ? 'Salary Advance Recovery'
            : t === 'LoanEmi'
              ? 'Loan Recovery / EMI'
              : t}{' '}
          Simulation Inputs (Test Overrides Only)
        </span>
        <Badge variant="outline" className="text-[10px]">
          Method: {config.method}
        </Badge>
      </div>

      {isAdvOrLoan && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-[11px]">Employee</Label>
            <Input
              className="h-8 text-xs"
              value={value.employeeLabel}
              onChange={(e) => onChange({ ...value, employeeLabel: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">
              {t === 'LoanEmi' ? 'Loan Reference' : 'Advance Reference'}
            </Label>
            <Input
              className="h-8 font-mono text-xs"
              value={value.recordReference}
              onChange={(e) => onChange({ ...value, recordReference: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">
              {t === 'LoanEmi' ? 'Loan Status' : 'Advance Status'}
            </Label>
            <Select
              value={value.recordStatus}
              onValueChange={(v) => onChange({ ...value, recordStatus: v as UaeLoanRecordStatus })}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Active" className="text-xs">Active &amp; Approved</SelectItem>
                <SelectItem value="Cancelled" className="text-xs">Cancelled</SelectItem>
                <SelectItem value="Rejected" className="text-xs">Rejected</SelectItem>
                <SelectItem value="Closed" className="text-xs">Closed / Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {isAdvOrLoan && (
          <div className="space-y-1">
            <Label className="text-[11px]">Basic Salary ({currencyCode})</Label>
            <Input
              type="number"
              min={0}
              className="h-8 font-mono text-xs"
              value={value.basicSalary}
              onChange={(e) => onChange({ ...value, basicSalary: e.target.value })}
            />
          </div>
        )}

        <div className="space-y-1">
          <Label className="text-[11px]">
            {isAdvOrLoan ? `Gross Salary (${currencyCode})` : `Salary Base (${currencyCode})`}
          </Label>
          <Input
            type="number"
            min={0}
            className="h-8 font-mono text-xs"
            value={value.salaryBase}
            onChange={(e) => onChange({ ...value, salaryBase: e.target.value })}
          />
        </div>

        {isAdvOrLoan && (
          <div className="space-y-1">
            <Label className="text-[11px]">
              {t === 'LoanEmi' ? 'Approved Loan Amount' : 'Approved Advance Amount'} ({currencyCode})
            </Label>
            <Input
              type="number"
              min={0}
              className="h-8 font-mono text-xs"
              value={value.originalAmount}
              onChange={(e) => onChange({ ...value, originalAmount: e.target.value })}
            />
          </div>
        )}

        {(isAdvOrLoan || config.method === 'installment') && (
          <>
            {isAdvOrLoan && (
              <div className="space-y-1">
                <Label className="text-[11px]">Total Recovered to Date ({currencyCode})</Label>
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={value.alreadyRecovered}
                  onChange={(e) => onChange({ ...value, alreadyRecovered: e.target.value })}
                />
              </div>
            )}
            <div className="space-y-1">
              <Label className="text-[11px]">Outstanding Balance ({currencyCode})</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.outstandingBalance}
                onChange={(e) => onChange({ ...value, outstandingBalance: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">
                {t === 'LoanEmi' ? 'Approved EMI' : 'Approved Instalment'} ({currencyCode})
              </Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.approvedAmount}
                onChange={(e) => onChange({ ...value, approvedAmount: e.target.value })}
              />
            </div>
          </>
        )}

        {isAdvOrLoan && (
          <>
            <div className="space-y-1">
              <Label className="text-[11px]">Repayment Start Date</Label>
              <Input
                type="date"
                className="h-8 font-mono text-xs"
                value={value.recoveryStartDate}
                onChange={(e) => onChange({ ...value, recoveryStartDate: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Payroll Period Date</Label>
              <Input
                type="date"
                className="h-8 font-mono text-xs"
                value={value.payrollPeriodDate}
                onChange={(e) => onChange({ ...value, payrollPeriodDate: e.target.value })}
              />
            </div>
          </>
        )}

        {(t === 'Fine' || t === 'OtherDeduction') && config.method !== 'installment' && (
          <>
            {config.method === 'peroccurrence' ? (
              <div className="space-y-1">
                <Label className="text-[11px]">Approved Occurrences</Label>
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={value.incidentCount}
                  onChange={(e) => onChange({ ...value, incidentCount: e.target.value })}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <Label className="text-[11px]">Approved Amount ({currencyCode})</Label>
                <Input
                  type="number"
                  min={0}
                  className="h-8 font-mono text-xs"
                  value={value.approvedAmount}
                  onChange={(e) => onChange({ ...value, approvedAmount: e.target.value })}
                />
              </div>
            )}
          </>
        )}

        {t === 'NoticePeriodRecovery' && (
          <>
            <div className="space-y-1">
              <Label className="text-[11px]">Notice Required (Days)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.noticeRequired}
                onChange={(e) => onChange({ ...value, noticeRequired: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Notice Served (Days)</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.noticeServed}
                onChange={(e) => onChange({ ...value, noticeServed: e.target.value })}
              />
            </div>
          </>
        )}

        {t === 'Lop' && (
          <div className="space-y-1">
            <Label className="text-[11px]">Approved Unpaid Days</Label>
            <Input
              type="number"
              min={0}
              step="0.5"
              className="h-8 font-mono text-xs"
              value={value.unpaidDays}
              onChange={(e) => onChange({ ...value, unpaidDays: e.target.value })}
            />
          </div>
        )}

        {t === 'HealthCopay' && (
          <>
            <div className="space-y-1">
              <Label className="text-[11px]">Eligible Medical Bill ({currencyCode})</Label>
              <Input
                type="number"
                min={0}
                className="h-8 font-mono text-xs"
                value={value.medicalBill}
                onChange={(e) => onChange({ ...value, medicalBill: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">Employee Co-pay (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                className="h-8 font-mono text-xs"
                value={value.copayPercentage}
                onChange={(e) => onChange({ ...value, copayPercentage: e.target.value })}
              />
            </div>
          </>
        )}

        <div className="space-y-1">
          <Label className="text-[11px]">Other Period Deductions ({currencyCode})</Label>
          <Input
            type="number"
            min={0}
            className="h-8 font-mono text-xs"
            value={value.existingPeriodDeductions}
            onChange={(e) => onChange({ ...value, existingPeriodDeductions: e.target.value })}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border/60 bg-background/40 px-2.5 py-2 text-[11px]">
        <label className="flex cursor-pointer items-center gap-2">
          <Switch
            checked={value.approved}
            onCheckedChange={(checked) => onChange({ ...value, approved: checked })}
          />
          <span>Approved Record</span>
        </label>
        {isAdvOrLoan && (
          <label className="flex cursor-pointer items-center gap-2">
            <Switch
              checked={value.employeeActive}
              onCheckedChange={(checked) => onChange({ ...value, employeeActive: checked })}
            />
            <span>Employee Active</span>
          </label>
        )}
        <label className="flex cursor-pointer items-center gap-2">
          <Switch
            checked={value.duplicateFlag}
            onCheckedChange={(checked) => onChange({ ...value, duplicateFlag: checked })}
          />
          <span>Simulate Duplicate in Period</span>
        </label>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Evaluated live via the Global Payroll backend engine. Test overrides never modify real employee, loan, advance, medical, or attendance records.
      </p>
    </div>
  );
}

type ResultsProps = {
  breakdown: GlobalPayrollUaeDeductionSimulationBreakdown;
  employeeLabel?: string;
  recordReference?: string;
  currencyCode?: string;
};

export function UaeDeductionVisibilityPanel({
  breakdown,
  employeeLabel = 'Selected Employee',
  recordReference,
  currencyCode = 'AED',
}: ResultsProps) {
  const isAdvOrLoan =
    breakdown.deductionType === 'SalaryAdvance' || breakdown.deductionType === 'LoanEmi';
  const rows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: 'Employee', value: employeeLabel },
    { label: 'Recovery / Deduction Type', value: breakdown.deductionLabel },
    ...(recordReference ? [{ label: 'Loan / Advance Reference', value: recordReference }] : []),
    ...(breakdown.componentCode
      ? [{ label: 'Payroll Deduction Component', value: breakdown.componentCode }]
      : []),
    { label: 'Configured Recovery Method', value: breakdown.calculationMethod },
    ...(isAdvOrLoan && breakdown.originalAmount > 0
      ? [{ label: 'Approved Loan / Advance Amount', value: fmtMoney(breakdown.originalAmount, currencyCode) }]
      : []),
    ...(isAdvOrLoan && breakdown.alreadyRecovered > 0
      ? [{ label: 'Total Recovered to Date', value: fmtMoney(breakdown.alreadyRecovered, currencyCode) }]
      : []),
    ...(breakdown.salaryBase > 0
      ? [{ label: 'Selected Salary Base', value: fmtMoney(breakdown.salaryBase, currencyCode) }]
      : []),
    ...(breakdown.deductionType === 'Lop' || breakdown.deductionType === 'NoticePeriodRecovery'
      ? [
          { label: 'Divisor', value: String(breakdown.divisor) },
          { label: 'Daily Wage', value: fmtMoney(breakdown.dailyWage, currencyCode) },
        ]
      : []),
    ...(breakdown.approvedUnpaidDays > 0
      ? [{ label: 'Approved Unpaid Days', value: `${breakdown.approvedUnpaidDays} days` }]
      : []),
    ...(breakdown.unservedNoticeDays > 0
      ? [{ label: 'Unserved Notice Days', value: `${breakdown.unservedNoticeDays} days` }]
      : []),
    ...(breakdown.eligibleMedicalBill > 0
      ? [{ label: 'Eligible Medical Bill', value: fmtMoney(breakdown.eligibleMedicalBill, currencyCode) }]
      : []),
    ...(breakdown.percentage > 0 ? [{ label: 'Configured Percentage', value: `${breakdown.percentage}%` }] : []),
    ...(isAdvOrLoan && breakdown.approvedAmount > 0
      ? [
          {
            label: breakdown.deductionType === 'LoanEmi' ? 'Approved EMI' : 'Approved Instalment',
            value: fmtMoney(breakdown.approvedAmount, currencyCode),
          },
        ]
      : []),
    ...(breakdown.outstandingBalance > 0
      ? [
          {
            label: 'Outstanding Balance Before Recovery',
            value: fmtMoney(breakdown.outstandingBalance, currencyCode),
          },
        ]
      : []),
    ...(breakdown.minimumRecoveryLimit != null && breakdown.minimumRecoveryLimit > 0
      ? [
          {
            label: 'Minimum Recovery Limit',
            value: fmtMoney(breakdown.minimumRecoveryLimit, currencyCode),
          },
        ]
      : []),
    ...(breakdown.configuredMaximum != null && breakdown.configuredMaximum > 0
      ? [{ label: 'Maximum Recovery Limit', value: fmtMoney(breakdown.configuredMaximum, currencyCode) }]
      : []),
    ...(breakdown.maxRecoverySalaryPct != null && breakdown.maxRecoverySalaryPct > 0
      ? [{ label: 'Max Recovery % of Salary', value: `${breakdown.maxRecoverySalaryPct}%` }]
      : []),
    {
      label: 'Final Payable Deduction',
      value: fmtMoney(breakdown.finalDeduction, currencyCode),
      highlight: true,
    },
    ...(breakdown.outstandingBalance > 0
      ? [
          {
            label: 'Outstanding Balance After Projected Recovery',
            value: fmtMoney(breakdown.remainingBalance, currencyCode),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-3">
      {/* Prominent Deduction Result Banner */}
      <div
        className={`rounded-xl border p-3.5 ${
          breakdown.isEligible
            ? 'border-rose-500/40 bg-rose-500/10'
            : 'border-amber-500/40 bg-amber-500/10'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-rose-700 dark:text-rose-300">
              Backend Deduction Calculation
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              Final {breakdown.deductionLabel}: {fmtMoney(breakdown.finalDeduction, currencyCode)}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {breakdown.isEligible ? (
              <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/15 text-[10px] text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="mr-1 h-3 w-3" /> Eligible · Reduces Net Pay
              </Badge>
            ) : (
              <Badge variant="outline" className="border-amber-500/40 bg-amber-500/15 text-[10px] text-amber-700 dark:text-amber-300">
                <ShieldAlert className="mr-1 h-3 w-3" /> Zero / Excluded
              </Badge>
            )}
            {breakdown.duplicateBlocked && (
              <Badge variant="destructive" className="text-[10px]">
                Duplicate Blocked
              </Badge>
            )}
            {breakdown.recordActive === false && (
              <Badge variant="destructive" className="text-[10px]">
                Inactive / Cancelled
              </Badge>
            )}
            {breakdown.startDateReached === false && (
              <Badge variant="outline" className="border-amber-500/40 text-[10px] text-amber-700 dark:text-amber-300">
                Before Start Date
              </Badge>
            )}
          </div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{breakdown.eligibilityReason}</p>
      </div>

      {/* Aggregate Deduction Safety Banner */}
      <div
        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] ${
          breakdown.aggregateLimitExceeded
            ? 'border-destructive/50 bg-destructive/10 text-destructive'
            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
        }`}
      >
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{breakdown.aggregateValidationMessage}</span>
      </div>

      {/* Particulars / Value Table */}
      <div className="overflow-hidden rounded-xl border border-border/70">
        <div className="border-b border-border/60 bg-muted/30 px-3 py-2">
          <h4 className="text-xs font-semibold text-foreground">Calculation Breakdown</h4>
        </div>
        <table className="w-full text-xs">
          <thead className="border-b border-border/50 bg-muted/15 text-[11px] text-muted-foreground">
            <tr>
              <th className="px-3 py-1.5 text-left font-medium">Particulars</th>
              <th className="px-3 py-1.5 text-right font-medium">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {rows.map((r) => (
              <tr
                key={r.label}
                className={r.highlight ? 'bg-rose-500/10 font-semibold text-rose-700 dark:text-rose-300' : ''}
              >
                <td className="px-3 py-1.5 text-muted-foreground">{r.label}</td>
                <td className="px-3 py-1.5 text-right font-mono text-foreground">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Step-by-Step Math */}
      {breakdown.formulaSteps.length > 0 && (
        <div className="rounded-lg border border-border/70 bg-muted/15 p-2.5 text-xs">
          <p className="mb-1.5 font-semibold text-foreground">Calculation Trace</p>
          <ul className="space-y-1 font-mono text-[11px] text-muted-foreground">
            {breakdown.formulaSteps.map((step, i) => (
              <li key={i}>• {step}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
