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
  Clock,
  FileText,
  AlertTriangle,
  Receipt,
  CheckCircle2,
  Calendar,
  Layers,
  ShieldCheck,
  ArrowLeftRight,
} from 'lucide-react';
import type { RecoveryTransactionRecord } from '@/services/hrms/companyLoans';

export interface RecoveryTransactionDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: RecoveryTransactionRecord | null;
}

export const RecoveryTransactionDetailDrawer: FC<RecoveryTransactionDetailDrawerProps> = ({
  open,
  onOpenChange,
  item,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'breakdown' | 'payroll' | 'audit'>('overview');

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
    return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Posted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" /> Posted
          </span>
        );
      case 'Partial':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400">
            <Clock className="h-3 w-3" /> Partial
          </span>
        );
      case 'Deferred':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-400">
            <Clock className="h-3 w-3" /> Deferred
          </span>
        );
      case 'Reversed':
      case 'Failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400">
            <AlertTriangle className="h-3 w-3" /> {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200 dark:bg-zinc-800 dark:text-zinc-300">
            {status}
          </span>
        );
    }
  };

  const variance = item.scheduledEmi - item.actualRecovery;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl p-0 flex flex-col max-h-screen overflow-hidden bg-background border-l shadow-2xl"
      >
        {/* Drawer Header (Fixed) */}
        <SheetHeader className="p-6 pb-4 border-b shrink-0 text-left bg-background">
          <SheetTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5 text-emerald-600" />
            Recovery Transaction Details
          </SheetTitle>
          <p className="text-xs text-muted-foreground mt-1 font-normal">
            {item.recoveryTransactionId} • {item.employeeName} • {item.payrollPeriod}
          </p>
        </SheetHeader>

        {/* 4 Navigation Tabs (Fixed) */}
        <div className="flex border-b px-6 shrink-0 bg-muted/15 overflow-x-auto [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-1 mr-6 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'overview'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Recovery Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('breakdown')}
            className={`py-3 px-1 mr-6 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'breakdown'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Calculation Breakdown
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payroll')}
            className={`py-3 px-1 mr-6 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'payroll'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Payroll Reference
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`py-3 px-1 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'audit'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Audit Trail
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:thin] p-6 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Employee Summary Card */}
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-center text-sm border">
                      {initials}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{item.employeeName}</h4>
                      <p className="text-xs text-muted-foreground">
                        {item.employeeCode} • {item.loanId}
                      </p>
                    </div>
                  </div>
                  {getStatusBadge(item.status)}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t text-xs">
                  <div>
                    <span className="text-muted-foreground">Recovery Txn ID:</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{item.recoveryTransactionId}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Payroll Period:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.payrollPeriod}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Loan Policy:</span>
                    <div className="mt-0.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getPolicyColor(item.policy)}`}>
                        {item.policy}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Recovery Date:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.recoveryDate}</p>
                  </div>
                </div>
              </div>

              {/* Recovery Status & Amounts */}
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                  Monthly Recovery Summary
                </h4>

                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div className="p-3 rounded-lg bg-muted/40 border">
                    <span className="text-[11px] text-muted-foreground">Scheduled EMI</span>
                    <p className="text-base font-bold text-foreground mt-1">
                      {formatCurrency(item.scheduledEmi)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40">
                    <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">Actual Recovered</span>
                    <p className="text-base font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                      {formatCurrency(item.actualRecovery)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40 border">
                    <span className="text-[11px] text-muted-foreground">Variance</span>
                    <p className={`text-base font-bold mt-1 ${variance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {variance > 0 ? formatCurrency(variance) : '₹0'}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-muted/20 border flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Remaining Loan Balance:</span>
                  <span className="font-bold text-foreground text-sm">{formatCurrency(item.outstandingBalance)}</span>
                </div>
              </div>

              {variance > 0 && (
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
                  <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">Deferred Recovery Scheduled</p>
                    <p className="text-muted-foreground leading-relaxed">
                      A shortfall of {formatCurrency(variance)} occurred during this payroll run. This unrecovered balance has been deferred and queued for automatic recovery in the subsequent payroll cycle.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: BREAKDOWN */}
          {activeTab === 'breakdown' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                  Amortization Component Breakdown
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                  <div className="p-3 rounded-lg bg-muted/30 border">
                    <span className="text-muted-foreground">Principal Recovered:</span>
                    <p className="text-base font-bold text-foreground mt-1">
                      {formatCurrency(item.principal)}
                    </p>
                    <span className="text-[11px] text-muted-foreground">Reduces principal balance</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/30 border">
                    <span className="text-muted-foreground">Interest Recovered:</span>
                    <p className="text-base font-bold text-foreground mt-1">
                      {formatCurrency(item.interest)}
                    </p>
                    <span className="text-[11px] text-muted-foreground">Recognized as company revenue</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-muted/10 border text-xs space-y-2 mt-2">
                  <div className="flex justify-between py-1 border-b">
                    <span className="text-muted-foreground">Total Scheduled EMI:</span>
                    <span className="font-semibold text-foreground">{formatCurrency(item.scheduledEmi)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b">
                    <span className="text-muted-foreground">Principal + Interest Total:</span>
                    <span className="font-semibold text-foreground">{formatCurrency(item.principal + item.interest)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b">
                    <span className="text-muted-foreground">Deferred / Shortfall:</span>
                    <span className="font-semibold text-amber-600">{formatCurrency(item.deferredAmount)}</span>
                  </div>
                  <div className="flex justify-between py-1 font-bold">
                    <span className="text-foreground">Net Deducted from Salary:</span>
                    <span className="text-emerald-600">{formatCurrency(item.actualRecovery)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: PAYROLL REFERENCE */}
          {activeTab === 'payroll' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-emerald-600" />
                  Originating Payroll Run
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                  <div>
                    <span className="text-muted-foreground">Payroll Run Ref:</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{item.payrollRunReference}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Payroll Month & Year:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.payrollPeriod}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Deduction Component:</span>
                    <p className="font-medium text-foreground mt-0.5">Loan Recovery (Post-Tax)</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Deduction Schedule Date:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.recoveryDate}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Recovery Transaction Audit
                </h4>
                <div className="space-y-3 text-xs pt-1">
                  <div className="flex items-start justify-between p-3 rounded-lg bg-muted/20 border">
                    <div>
                      <p className="font-semibold text-foreground">Automatic Recovery Execution</p>
                      <p className="text-muted-foreground mt-0.5">Executed during monthly payroll batch run</p>
                    </div>
                    <span className="text-muted-foreground">{item.recoveryDate}</span>
                  </div>
                  <div className="flex items-start justify-between p-3 rounded-lg bg-muted/20 border">
                    <div>
                      <p className="font-semibold text-foreground">Ledger Journal Posting</p>
                      <p className="text-muted-foreground mt-0.5">Double-entry ledger journal updated automatically</p>
                    </div>
                    <span className="text-muted-foreground">{item.recoveryDate}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Fixed Footer */}
        <div className="p-4 px-6 border-t bg-background shrink-0 flex items-center justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 px-5"
          >
            Close
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
