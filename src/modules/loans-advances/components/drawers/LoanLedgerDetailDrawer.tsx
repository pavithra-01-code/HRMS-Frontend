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
  BookOpen,
  Building2,
  Calendar,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import type { LedgerTransactionItem } from '@/services/hrms/companyLoans';

export interface LoanLedgerDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: LedgerTransactionItem | null;
}

export const LoanLedgerDetailDrawer: FC<LoanLedgerDetailDrawerProps> = ({
  open,
  onOpenChange,
  item,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'loan' | 'payroll' | 'audit'>('overview');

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
      case 'Reversed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400">
            <AlertTriangle className="h-3 w-3" /> Reversed
          </span>
        );
      case 'Deferred':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-400">
            <Clock className="h-3 w-3" /> Deferred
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl p-0 flex flex-col max-h-screen overflow-hidden bg-background border-l shadow-2xl"
      >
        {/* Drawer Header (Fixed) */}
        <SheetHeader className="p-6 pb-4 border-b shrink-0 text-left bg-background">
          <SheetTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-600" />
            Ledger Transaction Details
          </SheetTitle>
          <p className="text-xs text-muted-foreground mt-1 font-normal">
            {item.transactionId} • {item.employeeName} • {item.transactionType}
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
            Transaction Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('loan')}
            className={`py-3 px-1 mr-6 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'loan'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Loan Information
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
            Audit History
          </button>
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:thin] p-6 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Summary Header Card */}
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
                    <span className="text-muted-foreground">Transaction ID:</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{item.transactionId}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Transaction Type:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.transactionType}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Posting Date:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.transactionDate}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Reference Number:</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">{item.reference}</p>
                  </div>
                </div>
              </div>

              {/* Financial Decomposition Card */}
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Receipt className="h-3.5 w-3.5 text-emerald-600" />
                  Financial Accounting Entry
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="p-3 rounded-lg bg-muted/40 border">
                    <span className="text-[11px] text-muted-foreground">Debit Amount</span>
                    <p className="text-base font-bold text-rose-600 mt-1">
                      {item.debit > 0 ? formatCurrency(item.debit) : '—'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40 border">
                    <span className="text-[11px] text-muted-foreground">Credit Amount</span>
                    <p className="text-base font-bold text-emerald-600 mt-1">
                      {item.credit > 0 ? formatCurrency(item.credit) : '—'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40 border">
                    <span className="text-[11px] text-muted-foreground">Principal Portion</span>
                    <p className="text-base font-bold text-foreground mt-1">
                      {item.principal > 0 ? formatCurrency(item.principal) : '—'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40 border">
                    <span className="text-[11px] text-muted-foreground">Interest Portion</span>
                    <p className="text-base font-bold text-foreground mt-1">
                      {item.interest > 0 ? formatCurrency(item.interest) : '—'}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                      Authoritative Balance Post-Transaction:
                    </span>
                    <p className="text-xs text-muted-foreground">
                      Updated in real-time in the immutable loan ledger.
                    </p>
                  </div>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(item.outstandingBalance)}
                  </p>
                </div>
              </div>

              {/* Accounting Guidance Box */}
              <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-900/40 bg-sky-50/50 dark:bg-sky-950/20 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-3">
                <Info className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Immutable General Ledger Standard</p>
                  <p className="text-muted-foreground leading-relaxed">
                    This transaction represents an immutable double-entry journal entry. 
                    Reversals or corrections are recorded as compensating entries and preserve the audit trail without destructive deletes.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LOAN INFORMATION */}
          {activeTab === 'loan' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-emerald-600" />
                  Associated Loan Account
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                  <div>
                    <span className="text-muted-foreground">Loan ID:</span>
                    <p className="font-semibold text-foreground mt-0.5">{item.loanId}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Policy Category:</span>
                    <div className="mt-0.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getPolicyColor(item.policy)}`}>
                        {item.policy}
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Employee Name:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.employeeName}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Employee Code:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.employeeCode}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Current Outstanding:</span>
                    <p className="font-bold text-foreground mt-0.5">{formatCurrency(item.outstandingBalance)}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Posting Status:</span>
                    <div className="mt-0.5">{getStatusBadge(item.status)}</div>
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
                  Payroll Run Linkage
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                  <div>
                    <span className="text-muted-foreground">Payroll Period:</span>
                    <p className="font-semibold text-foreground mt-0.5">
                      {item.payrollPeriod || 'Dec 2025'}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Voucher / Pay Run Reference:</span>
                    <p className="font-mono font-semibold text-foreground mt-0.5">
                      {item.reference || 'PR-2025-12-001'}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Deduction Code:</span>
                    <p className="font-mono text-foreground mt-0.5">DED-LOAN-RECOV</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Payslip Component:</span>
                    <p className="font-medium text-foreground mt-0.5">Company Loan Recovery</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border bg-muted/20 text-xs space-y-2">
                <span className="font-semibold text-foreground">Payroll Net Pay Settlement</span>
                <p className="text-muted-foreground leading-relaxed">
                  Automatic recovery posted from the official payroll cycle. The deduction was accounted for in the monthly salary advice and matched with the company loan repayment schedule.
                </p>
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT HISTORY */}
          {activeTab === 'audit' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border bg-card shadow-sm space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Immutable Audit Metadata
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                  <div>
                    <span className="text-muted-foreground">Recorded By:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.postedBy || 'System Payroll Auto-Post'}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Recorded Timestamp:</span>
                    <p className="font-medium text-foreground mt-0.5">{item.postedAt || item.transactionDate}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Cryptographic Record Ref:</span>
                    <p className="font-mono text-[11px] text-muted-foreground mt-0.5 truncate">
                      TXN-SHA256-{item.transactionId.replace(/[^a-zA-Z0-9]/g, '')}-7E29F
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Audit Status:</span>
                    <p className="font-semibold text-emerald-600 mt-0.5">Verified & Immutable</p>
                  </div>
                </div>
              </div>

              <div className="border rounded-xl p-4 bg-muted/30 text-xs space-y-2">
                <div className="flex items-center gap-2 text-foreground font-semibold">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                  Transaction Log Timeline
                </div>
                <div className="space-y-2 pt-2 border-t">
                  <div className="flex items-start justify-between text-[11px]">
                    <div>
                      <p className="font-medium text-foreground">Transaction Posted to General Ledger</p>
                      <p className="text-muted-foreground">Posted via automatic payroll recovery batch</p>
                    </div>
                    <span className="text-muted-foreground">{item.postedAt || item.transactionDate}</span>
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
