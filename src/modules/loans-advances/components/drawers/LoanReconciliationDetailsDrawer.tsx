import { useState, useEffect, type FC } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  Info,
  Check,
  RotateCcw,
  Clock,
  FileText,
  AlertTriangle,
  Receipt,
  CheckCircle2,
} from 'lucide-react';
import type { LoanReconciliationRecord } from '@/services/hrms/companyLoans';

export interface LoanReconciliationDetailsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: LoanReconciliationRecord | null;
  onApplyAction?: (actionType: string, notes?: string) => Promise<void>;
  loading?: boolean;
}

export const LoanReconciliationDetailsDrawer: FC<LoanReconciliationDetailsDrawerProps> = ({
  open,
  onOpenChange,
  item,
  onApplyAction,
  loading = false,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'recoveries' | 'audit'>('overview');
  const [selectedAction, setSelectedAction] = useState<string>('carry_forward');
  const [manualNotes, setManualNotes] = useState<string>('');

  useEffect(() => {
    if (open) {
      setActiveTab('overview');
      setSelectedAction(item?.selectedAction || 'carry_forward');
      setManualNotes(item?.appliedActionNotes || '');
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

  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('reconciled')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300';
    }
    if (s.includes('variance')) {
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300';
    }
    if (s.includes('partial')) {
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300';
    }
    if (s.includes('pending')) {
      return 'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300';
    }
    return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300';
  };

  const handleApplySave = async () => {
    if (onApplyAction) {
      await onApplyAction(selectedAction, manualNotes);
    }
    onOpenChange(false);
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
              Loan Reconciliation Details
            </SheetTitle>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              {item.loanId} • {item.employeeName} • {item.policy}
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
              onClick={() => setActiveTab('transactions')}
              className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'transactions'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Transactions
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('recoveries')}
              className={`py-3 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === 'recoveries'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Payroll Recoveries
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
              {/* Section 1: Loan & Employee Information */}
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Loan & Employee Information
                </h3>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-900 space-y-4">
                  {/* Identity row */}
                  <div className="flex items-center gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <div className="h-11 w-11 rounded-full bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 flex items-center justify-center font-bold text-sm shrink-0">
                      {initials}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                        {item.employeeName}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {item.employeeCode} • {item.designation || 'Assistant Manager'}
                      </div>
                      <div className="text-xs text-zinc-400 dark:text-zinc-500">
                        {item.department || 'Operations'}
                      </div>
                    </div>
                  </div>

                  {/* Grid details */}
                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Loan ID</div>
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.loanId}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Policy</div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getPolicyColor(item.policy)}`}>
                        {item.policy}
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
                        {item.interestRate.toFixed(2)}% ({item.interestMethod})
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Monthly EMI</div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.scheduledEmi)}
                      </div>
                    </div>

                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Outstanding Balance</div>
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(item.outstandingBalance)}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-500 dark:text-zinc-400 mb-0.5">Loan Status</div>
                      <span className="text-emerald-600 font-semibold text-xs">
                        {item.loanStatus || 'Active'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Reconciliation - Selected Period */}
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Reconciliation - {item.payrollPeriod}
                </h3>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-900 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-600 dark:text-zinc-400">Scheduled EMI</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(item.scheduledEmi)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-600 dark:text-zinc-400">Payroll Recovered</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(item.payrollRecovered)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-zinc-600 dark:text-zinc-400">Variance</span>
                    <span className={`font-bold ${item.variance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {item.variance > 0 ? `₹${item.variance.toLocaleString('en-IN')}` : '₹0'}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <span className="text-zinc-600 dark:text-zinc-400 font-medium">Reconciliation Status</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getStatusBadge(item.status)}`}>
                      {item.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 3: Variance Details (Info box matching screenshot) */}
              {item.variance > 0 && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/20 p-4 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-blue-900 dark:text-blue-300">
                    <Info className="h-4 w-4 text-blue-600 shrink-0" />
                    Variance Details
                  </div>
                  <p className="text-blue-800 dark:text-blue-300 leading-relaxed">
                    {item.varianceDetails ||
                      `Short recovery of ${formatCurrency(item.variance)} in ${item.payrollPeriod} payroll. The amount will be carried forward to the next payroll as per policy rule (Deferred Recovery).`}
                  </p>
                </div>
              )}

              {/* Section 4: Next Actions (Radio options matching screenshot) */}
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Next Actions
                </h3>
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-900 space-y-3.5 text-xs">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="nextAction"
                      value="carry_forward"
                      checked={selectedAction === 'carry_forward'}
                      onChange={() => setSelectedAction('carry_forward')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        Carry forward {formatCurrency(item.variance || 470)} to Jan 2026 (Deferred Recovery)
                      </span>
                      <p className="text-zinc-500 mt-0.5">
                        Queues an additional installment allocation onto the next scheduled payroll recovery run.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="nextAction"
                      value="adjust_earnings"
                      checked={selectedAction === 'adjust_earnings'}
                      onChange={() => setSelectedAction('adjust_earnings')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        Adjust from other eligible earnings (if permitted)
                      </span>
                      <p className="text-zinc-500 mt-0.5">
                        Recover remaining balance from bonus, incentive or overtime pay if policy permits.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="nextAction"
                      value="manual_reconcile"
                      checked={selectedAction === 'manual_reconcile'}
                      onChange={() => setSelectedAction('manual_reconcile')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        Mark as Reconciled (Manual)
                      </span>
                      <p className="text-zinc-500 mt-0.5">
                        Records an authorized manual clearance memo with mandatory audit remarks.
                      </p>
                    </div>
                  </label>

                  {selectedAction === 'manual_reconcile' && (
                    <div className="pt-2">
                      <textarea
                        value={manualNotes}
                        onChange={(e) => setManualNotes(e.target.value)}
                        placeholder="Enter authorized reconciliation justification and audit reference..."
                        rows={2}
                        className="w-full text-xs rounded-lg border border-zinc-300 dark:border-zinc-700 p-2 bg-zinc-50 dark:bg-zinc-800 focus:outline-hidden"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TRANSACTIONS */}
          {activeTab === 'transactions' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Loan Transaction History
                </h3>
                <p className="text-xs text-zinc-500">
                  Authoritative double-entry postings for loan {item.loanId}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b text-zinc-600 dark:text-zinc-400">
                    <tr>
                      <th className="py-2.5 px-3">Txn ID</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    <tr className="hover:bg-zinc-50/50">
                      <td className="py-2 px-3 font-mono font-medium text-blue-600">TXN-DEC25-01</td>
                      <td className="py-2 px-3 text-zinc-700">31 Dec 2025</td>
                      <td className="py-2 px-3 font-medium">Payroll Recovery</td>
                      <td className="py-2 px-3 text-right font-bold text-emerald-600">{formatCurrency(item.payrollRecovered)}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">Posted</span>
                      </td>
                    </tr>
                    <tr className="hover:bg-zinc-50/50">
                      <td className="py-2 px-3 font-mono font-medium text-blue-600">TXN-NOV25-01</td>
                      <td className="py-2 px-3 text-zinc-700">30 Nov 2025</td>
                      <td className="py-2 px-3 font-medium">Payroll Recovery</td>
                      <td className="py-2 px-3 text-right font-bold text-emerald-600">{formatCurrency(item.scheduledEmi)}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">Posted</span>
                      </td>
                    </tr>
                    <tr className="hover:bg-zinc-50/50">
                      <td className="py-2 px-3 font-mono font-medium text-blue-600">TXN-DISB-001</td>
                      <td className="py-2 px-3 text-zinc-700">18 Nov 2025</td>
                      <td className="py-2 px-3 font-medium">Disbursement</td>
                      <td className="py-2 px-3 text-right font-bold text-zinc-900">{formatCurrency(item.disbursedAmount)}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 border border-blue-200">Disbursed</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: PAYROLL RECOVERIES */}
          {activeTab === 'recoveries' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Payroll Deduction Register
                </h3>
                <p className="text-xs text-zinc-500">
                  Cycle-by-cycle recovery tracking and deferrals for {item.employeeName}
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-900">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b text-zinc-600 dark:text-zinc-400">
                    <tr>
                      <th className="py-2.5 px-3">Period</th>
                      <th className="py-2.5 px-3 text-right">Scheduled</th>
                      <th className="py-2.5 px-3 text-right">Recovered</th>
                      <th className="py-2.5 px-3 text-right">Deferred</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    <tr className="bg-blue-50/40 font-medium">
                      <td className="py-2.5 px-3 font-semibold text-zinc-900">Dec 2025 (Current)</td>
                      <td className="py-2.5 px-3 text-right text-zinc-800">{formatCurrency(item.scheduledEmi)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-600">{formatCurrency(item.payrollRecovered)}</td>
                      <td className="py-2.5 px-3 text-right text-rose-600">{formatCurrency(item.variance)}</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${getStatusBadge(item.status)}`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                    <tr className="hover:bg-zinc-50/50">
                      <td className="py-2.5 px-3 text-zinc-700">Nov 2025</td>
                      <td className="py-2.5 px-3 text-right text-zinc-800">{formatCurrency(item.scheduledEmi)}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-600">{formatCurrency(item.scheduledEmi)}</td>
                      <td className="py-2.5 px-3 text-right text-zinc-400">₹0</td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200">Reconciled</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Reconciliation Audit Trail
                </h3>
                <p className="text-xs text-zinc-500">
                  Immutable lifecycle milestones and financial event logs
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 bg-white dark:bg-zinc-900 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      Reconciliation Sweep Executed
                    </span>
                    <span className="text-[11px] text-zinc-400">31 Dec 2025, 06:30 PM</span>
                  </div>
                  <div className="text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
                    <span>Performed by: Payroll Reconciliation Engine</span>
                    <span className="font-medium text-rose-600">Variance: {formatCurrency(item.variance)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t">
                    <span>Ref: SWEEP-DEC2025</span>
                    <span className="text-amber-600 font-medium">Variance Detected</span>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5 bg-white dark:bg-zinc-900 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      Payroll Recovery Posted
                    </span>
                    <span className="text-[11px] text-zinc-400">31 Dec 2025, 06:00 PM</span>
                  </div>
                  <div className="text-zinc-600 dark:text-zinc-400 flex items-center justify-between">
                    <span>Performed by: SalaryCalculationEngine</span>
                    <span className="font-medium text-emerald-600">Amount: {formatCurrency(item.payrollRecovered)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t">
                    <span>Ref: PAY-RUN-2025-12</span>
                    <span className="text-emerald-600 font-medium">Committed</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 4. Fixed Drawer Footer (Close & Apply & Save) */}
        <div className="shrink-0 border-t border-zinc-200 dark:border-zinc-800 p-4 bg-white dark:bg-zinc-950 flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 px-5 border-zinc-300 dark:border-zinc-700 font-medium"
          >
            Close
          </Button>

          <Button
            onClick={handleApplySave}
            disabled={loading}
            className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs h-9 px-5 font-medium gap-1.5"
          >
            <Check className="h-4 w-4" />
            Apply & Save
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
