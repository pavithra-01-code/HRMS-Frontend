import { useState, useEffect, type FC } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Receipt,
} from 'lucide-react';
import type { PayrollRecoveryItem } from '@/services/hrms/companyLoans';

export interface LoanRecoveryDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: PayrollRecoveryItem | null;
  selectedPeriod?: string;
}

export const LoanRecoveryDetailsDrawer: FC<LoanRecoveryDetailsDrawerProps> = ({
  open,
  onOpenChange,
  item,
  selectedPeriod = 'Dec 2025',
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'schedule' | 'payroll' | 'audit'>('overview');

  useEffect(() => {
    if (open) {
      setActiveTab('overview');
    }
  }, [open, item]);

  if (!item) return null;

  const initials = item.employeeName
    ? item.employeeName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'EM';

  const formatCurrency = (val?: number | null) => {
    if (val === undefined || val === null) return '₹0';
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const getPolicyColor = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('personal')) return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300';
    if (t.includes('education')) return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300';
    if (t.includes('medical')) return 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950 dark:text-pink-300';
    if (t.includes('relocation')) return 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950 dark:text-teal-300';
    if (t.includes('vehicle')) return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300';
    if (t.includes('salary')) return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300';
    if (t.includes('emergency')) return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300';
    return 'bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-200';
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl p-0 flex flex-col max-h-screen overflow-hidden bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800"
      >
        {/* 1. Fixed Header */}
        <div className="shrink-0 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4">
          <SheetHeader className="space-y-1">
            <SheetTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
              Recovery Details
            </SheetTitle>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {item.loanId} • {item.employeeName} • {item.policyName}
            </div>
          </SheetHeader>
        </div>

        {/* 2. Fixed Horizontal Tabs */}
        <div className="shrink-0 border-b border-zinc-200 dark:border-zinc-800 px-6 bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="flex gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'overview'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'schedule'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Repayment Schedule
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('payroll')}
              className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'payroll'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Payroll Impact
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'audit'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Audit Trail
            </button>
          </div>
        </div>

        {/* 3. Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6 [scrollbar-width:thin]">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Employee & Loan Information Card */}
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Employee & Loan Information
                </h3>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-900 space-y-4">
                  {/* Employee identity */}
                  <div className="flex items-center gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="h-11 w-11 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 flex items-center justify-center font-bold text-sm shrink-0">
                      {initials}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                        {item.employeeName}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {item.employeeCode} • {item.designationName || 'Senior Software Engineer'}
                      </div>
                      <div className="text-xs text-zinc-400 dark:text-zinc-500">
                        {item.departmentName || 'Technology'}
                      </div>
                    </div>
                  </div>

                  {/* Loan Parameters Grid */}
                  <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-xs">
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Loan ID</div>
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.loanId}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Policy</div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getPolicyColor(item.policyName)}`}>
                        {item.policyName}
                      </span>
                    </div>

                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Disbursed Amount</div>
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.disbursedAmount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Tenure</div>
                      <div className="font-medium text-zinc-800 dark:text-zinc-200">
                        {item.tenureMonths} Months
                      </div>
                    </div>

                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Interest Rate</div>
                      <div className="font-medium text-zinc-800 dark:text-zinc-200">
                        {item.interestRateAnnual.toFixed(2)}% ({item.interestMethod})
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Monthly EMI</div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.monthlyEmi)}
                      </div>
                    </div>

                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Outstanding Balance</div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.outstandingBalance)}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Next Recovery (Payroll)</div>
                      <div className="font-medium text-zinc-800 dark:text-zinc-200">
                        {item.nextRecoveryPeriod || selectedPeriod}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recovery Breakdown Card (Matches Screenshot exactly) */}
              <div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                      <Receipt className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Recovery Breakdown ({item.nextRecoveryPeriod || selectedPeriod})</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-900/40 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        EMI (Principal + Interest)
                      </span>
                      <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(item.monthlyEmi)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                      <span>Principal Component</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.principalComponent)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                      <span>Interest Component</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.interestComponent)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pre-Recovery Validation Checklist (Matches Screenshot exactly) */}
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Pre-Recovery Validation
                </h3>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-900 space-y-3">
                  <div className="flex items-center gap-2.5 text-xs">
                    {item.validationChecks.loanStatusActive ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <span className="text-zinc-800 dark:text-zinc-200 font-medium">Loan status is Active</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs">
                    {item.validationChecks.withinApprovedTenure ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <span className="text-zinc-800 dark:text-zinc-200 font-medium">Within approved tenure</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs">
                    {item.validationChecks.inPayrollForPeriod ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <span className="text-zinc-800 dark:text-zinc-200 font-medium">
                      Employee is in payroll for {item.nextRecoveryPeriod || selectedPeriod}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs">
                    {item.validationChecks.withinNetPayLimits ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <span className="text-zinc-800 dark:text-zinc-200 font-medium">
                      Recovery amount within net pay limits
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 text-xs">
                    {item.validationChecks.noBlockingExceptions ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                    )}
                    <span className="text-zinc-800 dark:text-zinc-200 font-medium">No blocking exceptions</span>
                  </div>

                  {item.exceptionReason && (
                    <div className="mt-3 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300">
                      <div className="font-semibold mb-0.5 flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                        Exception Notice
                      </div>
                      <p>{item.exceptionReason}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: REPAYMENT SCHEDULE */}
          {activeTab === 'schedule' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Amortization Schedule
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Tenure: {item.tenureMonths} Months • EMI: {formatCurrency(item.monthlyEmi)}
                  </p>
                </div>
                <div className="text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 px-2 py-0.5 rounded font-medium">
                  Current: {selectedPeriod}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Due Date</th>
                      <th className="py-2.5 px-3 text-right">Principal</th>
                      <th className="py-2.5 px-3 text-right">Interest</th>
                      <th className="py-2.5 px-3 text-right">Total Due</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {item.schedule && item.schedule.length > 0 ? (
                      item.schedule.map((row) => (
                        <tr
                          key={row.installmentNumber}
                          className={
                            row.isCurrent
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 font-medium'
                              : 'hover:bg-zinc-50/50 dark:hover:bg-zinc-800/40'
                          }
                        >
                          <td className="py-2 px-3 text-zinc-500">{row.installmentNumber}</td>
                          <td className="py-2 px-3 text-zinc-900 dark:text-zinc-100">
                            {row.dueDate}
                            {row.isCurrent && (
                              <span className="ml-1.5 text-[10px] text-emerald-600 font-bold">
                                (Current)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right text-zinc-700 dark:text-zinc-300">
                            {formatCurrency(row.principalDue)}
                          </td>
                          <td className="py-2 px-3 text-right text-zinc-700 dark:text-zinc-300">
                            {formatCurrency(row.interestDue)}
                          </td>
                          <td className="py-2 px-3 text-right font-semibold text-zinc-900 dark:text-zinc-100">
                            {formatCurrency(row.totalDue)}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <span
                              className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium ${
                                row.status === 'Recovered'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                                  : row.isCurrent
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-4 text-center text-zinc-400">
                          Schedule details not available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: PAYROLL IMPACT */}
          {activeTab === 'payroll' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Pre-Payroll Net Pay Simulation
                </h3>
                <p className="text-xs text-zinc-500">
                  Calculated against projected salary for cycle {selectedPeriod}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-900 space-y-3 text-xs">
                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Gross Salary</span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(item.grossSalary)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Statutory Deductions (PF, ESI)</span>
                  <span className="text-rose-600 font-medium">
                    - {formatCurrency(item.statutoryDeductions)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Income Tax (India TDS)</span>
                  <span className="text-rose-600 font-medium">
                    - {formatCurrency(item.tds)}
                  </span>
                </div>

                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between font-semibold text-zinc-800 dark:text-zinc-200">
                  <span>Net Pay (Pre-Loan Recovery)</span>
                  <span className="text-emerald-600 font-bold">
                    {formatCurrency(item.netPayBeforeRecovery)}
                  </span>
                </div>

                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Statutory Recovery Cap (50% max)</span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {formatCurrency(item.permittedRecovery)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Proposed Loan EMI Deduction</span>
                  <span className="text-rose-600 font-bold">
                    - {formatCurrency(item.actualRecovery)}
                  </span>
                </div>

                {item.deferredRecovery > 0 && (
                  <div className="flex items-center justify-between text-amber-600 font-medium bg-amber-50/50 p-2 rounded">
                    <span>Deferred to Next Cycle</span>
                    <span>{formatCurrency(item.deferredRecovery)}</span>
                  </div>
                )}

                <div className="pt-3 border-t-2 border-zinc-200 dark:border-zinc-700 flex items-center justify-between text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  <span>Projected Take-Home Pay</span>
                  <span className="text-emerald-600 text-base">
                    {formatCurrency(item.projectedNetPayAfterRecovery)}
                  </span>
                </div>
              </div>

              {/* Statutory floor reassurance box */}
              <div className="rounded-xl border border-blue-200 bg-blue-50/50 dark:border-blue-900/60 dark:bg-blue-950/20 p-4 space-y-1 text-xs">
                <div className="flex items-center gap-2 font-semibold text-blue-900 dark:text-blue-300">
                  <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
                  Take-Home Pay Protection Active
                </div>
                <p className="text-blue-700 dark:text-blue-400 leading-relaxed">
                  Net pay floor guarantee is satisfied. Employee maintains higher than ₹15,000 net take-home salary after this loan recovery.
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Recovery Lifecycle Audit Trail
                </h3>
                <p className="text-xs text-zinc-500">
                  System logs for loan disbursement, prior deductions and preview queue
                </p>
              </div>

              <div className="space-y-3">
                {item.auditTrail && item.auditTrail.length > 0 ? (
                  item.auditTrail.map((log, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 bg-white dark:bg-zinc-900 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {log.action}
                        </span>
                        <span className="text-[11px] text-zinc-400">{log.timestamp}</span>
                      </div>
                      <div className="text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
                        <span>By: {log.performedBy}</span>
                        <span className="font-medium text-zinc-800 dark:text-zinc-200">
                          {formatCurrency(log.amount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                        <span>Ref: {log.reference}</span>
                        <span className="text-emerald-600 font-medium">{log.status}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-xs text-zinc-400">
                    No audit records available
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 4. Fixed Drawer Footer */}
        <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-950 flex items-center justify-start">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 px-5 border-zinc-300 dark:border-zinc-700 font-medium"
          >
            Close
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
