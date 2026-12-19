import { useState, useMemo, type FC } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Layers,
  IndianRupee,
  ArrowLeftRight,
  Coins,
  AlertTriangle,
  RotateCcw,
  Download,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  Search,
  CheckCircle2,
  Clock,
  Home,
  FileSpreadsheet,
  Building2,
  Calendar,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { notify } from '@/services/notification/toast.service';
import {
  companyLoanKeys,
  companyLoansApi,
  DEFAULT_RECONCILIATION_DASHBOARD,
  DEFAULT_RECONCILIATION_RECORDS,
  DEFAULT_LEDGER_TRANSACTIONS,
  DEFAULT_RECOVERY_TRANSACTIONS,
  DEFAULT_OUTSTANDING_REPORT_ITEMS,
  type LoanReconciliationRecord,
  type LedgerTransactionItem,
  type RecoveryTransactionRecord,
  type OutstandingLoanReportItem,
} from '@/services/hrms/companyLoans';

import { LoanReconciliationDetailsDrawer } from '../../components/drawers/LoanReconciliationDetailsDrawer';
import { LoanLedgerDetailDrawer } from '../../components/drawers/LoanLedgerDetailDrawer';
import { RecoveryTransactionDetailDrawer } from '../../components/drawers/RecoveryTransactionDetailDrawer';

export interface LoanReconciliationPageProps {
  embedded?: boolean;
}

type MainTab = 'reconciliation' | 'ledger' | 'recovery' | 'outstanding';

export const LoanReconciliationPage: FC<LoanReconciliationPageProps> = ({ embedded = false }) => {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab State
  const initialTab = (searchParams.get('subtab') as MainTab) || 'reconciliation';
  const [activeTab, setActiveTab] = useState<MainTab>(initialTab);

  // Reconciliation Filters
  const [periodFilter, setPeriodFilter] = useState('Dec 2025');
  const [companyFilter, setCompanyFilter] = useState('All Companies');
  const [loanTypeFilter, setLoanTypeFilter] = useState('All Loan Types');
  const [statusFilter, setStatusFilter] = useState('All Statuses');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Ledger Filters
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('All Types');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState('All Statuses');
  const [ledgerPage, setLedgerPage] = useState(1);

  // Recovery Transactions Filters
  const [recoverySubTab, setRecoverySubTab] = useState<'all' | 'posted' | 'partial' | 'deferred' | 'reversed' | 'failed'>('all');
  const [recoverySearch, setRecoverySearch] = useState('');
  const [recoveryPage, setRecoveryPage] = useState(1);

  // Outstanding Report Filters
  const [outstandingSearch, setOutstandingSearch] = useState('');
  const [outstandingTypeFilter, setOutstandingTypeFilter] = useState('All Types');
  const [outstandingPage, setOutstandingPage] = useState(1);

  // Drawers State
  const [selectedReconcileItem, setSelectedReconcileItem] = useState<LoanReconciliationRecord | null>(null);
  const [reconcileDrawerOpen, setReconcileDrawerOpen] = useState(false);

  const [selectedLedgerItem, setSelectedLedgerItem] = useState<LedgerTransactionItem | null>(null);
  const [ledgerDrawerOpen, setLedgerDrawerOpen] = useState(false);

  const [selectedRecoveryItem, setSelectedRecoveryItem] = useState<RecoveryTransactionRecord | null>(null);
  const [recoveryDrawerOpen, setRecoveryDrawerOpen] = useState(false);

  // Top Dashboard Metrics Query
  const { data: dashboard = DEFAULT_RECONCILIATION_DASHBOARD } = useQuery({
    queryKey: companyLoanKeys.reconciliationSummary(periodFilter),
    queryFn: () => companyLoansApi.reconciliationSummary({ period: periodFilter }),
    initialData: DEFAULT_RECONCILIATION_DASHBOARD,
  });

  // Reconciliation Records Query
  const { data: reconResult, isLoading: reconLoading } = useQuery({
    queryKey: companyLoanKeys.reconciliationRecords({
      period: periodFilter,
      company: companyFilter,
      loanType: loanTypeFilter,
      status: statusFilter,
      page,
      pageSize,
    }),
    queryFn: () =>
      companyLoansApi.reconciliationRecords({
        period: periodFilter,
        company: companyFilter,
        loanType: loanTypeFilter,
        status: statusFilter,
        page,
        pageSize,
      }),
    initialData: {
      items: DEFAULT_RECONCILIATION_RECORDS.slice(0, 8),
      totalCount: DEFAULT_RECONCILIATION_RECORDS.length,
      page: 1,
      pageSize: 10,
    },
  });

  // Ledger Query
  const { data: ledgerItems = DEFAULT_LEDGER_TRANSACTIONS } = useQuery({
    queryKey: companyLoanKeys.ledgerTransactions(),
    queryFn: () => companyLoansApi.ledgerTransactions(),
    initialData: DEFAULT_LEDGER_TRANSACTIONS,
  });

  // Recovery Transactions Query
  const { data: recoveryItems = DEFAULT_RECOVERY_TRANSACTIONS } = useQuery({
    queryKey: companyLoanKeys.recoveryTransactions(),
    queryFn: () => companyLoansApi.recoveryTransactions(),
    initialData: DEFAULT_RECOVERY_TRANSACTIONS,
  });

  // Outstanding Report Query
  const { data: outstandingItems = DEFAULT_OUTSTANDING_REPORT_ITEMS } = useQuery({
    queryKey: companyLoanKeys.outstandingReport(),
    queryFn: () => companyLoansApi.outstandingReport(),
    initialData: DEFAULT_OUTSTANDING_REPORT_ITEMS,
  });

  // Reconcile Mutation
  const reconcileMutation = useMutation({
    mutationFn: () => companyLoansApi.runReconciliation(),
    onSuccess: () => {
      notify.success('Reconciliation sweep completed for Dec 2025. All balances verified.');
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to run reconciliation'),
  });

  // Apply Reconciliation Action (from drawer)
  const applyActionMutation = useMutation({
    mutationFn: (variables: { recordId: string; actionType: string; notes?: string }) =>
      companyLoansApi.applyReconciliationAction(variables),
    onSuccess: (updated) => {
      notify.success('Reconciliation action applied and recorded successfully.');
      setReconcileDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to apply action'),
  });

  const handleTabChange = (tab: MainTab) => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('subtab', tab);
      return next;
    });
  };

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
    if (t.includes('salary advance')) return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300';
    if (t.includes('emergency')) return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300';
    return 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-zinc-800 dark:text-zinc-300';
  };

  const getReconStatusBadge = (status: string) => {
    switch (status) {
      case 'Reconciled':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            Reconciled
          </span>
        );
      case 'Variance':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
            Variance
          </span>
        );
      case 'Partial':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
            Partial
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  // Selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(reconResult.items.map((i) => i.publicId));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // CSV Export
  const handleExport = (format: 'csv' | 'excel' | 'pdf') => {
    if (format === 'csv' || format === 'excel') {
      let headers: string[] = [];
      let rows: (string | number)[][] = [];
      let filename = 'loan_reconciliation';

      if (activeTab === 'reconciliation') {
        filename = `loan_reconciliation_${periodFilter.replace(/\s+/g, '_')}`;
        headers = ['Loan ID', 'Employee Code', 'Employee Name', 'Policy', 'Scheduled EMI', 'Payroll Recovered', 'Variance', 'Status'];
        rows = reconResult.items.map((r) => [
          r.loanId,
          r.employeeCode,
          r.employeeName,
          r.policy,
          r.scheduledEmi,
          r.payrollRecovered,
          r.variance,
          r.status,
        ]);
      } else if (activeTab === 'ledger') {
        filename = 'loan_ledger_transactions';
        headers = ['Transaction ID', 'Date', 'Employee', 'Loan ID', 'Type', 'Debit', 'Credit', 'Principal', 'Interest', 'Balance', 'Reference', 'Status'];
        rows = filteredLedger.map((l) => [
          l.transactionId,
          l.transactionDate,
          l.employeeName,
          l.loanId,
          l.transactionType,
          l.debit,
          l.credit,
          l.principal,
          l.interest,
          l.outstandingBalance,
          l.reference,
          l.status,
        ]);
      } else if (activeTab === 'recovery') {
        filename = 'loan_recovery_transactions';
        headers = ['Recovery ID', 'Employee', 'Loan ID', 'Period', 'Scheduled EMI', 'Actual Recovery', 'Principal', 'Interest', 'Deferred', 'Balance', 'Status'];
        rows = filteredRecovery.map((rec) => [
          rec.recoveryTransactionId,
          rec.employeeName,
          rec.loanId,
          rec.payrollPeriod,
          rec.scheduledEmi,
          rec.actualRecovery,
          rec.principal,
          rec.interest,
          rec.deferredAmount,
          rec.outstandingBalance,
          rec.status,
        ]);
      } else {
        filename = 'loan_outstanding_report';
        headers = ['Loan ID', 'Employee', 'Department', 'Policy', 'Disbursed', 'Recovered', 'Outstanding', 'Next EMI', 'Next Due Date', 'Remaining Tenure', 'Status'];
        rows = filteredOutstanding.map((o) => [
          o.loanId,
          o.employeeName,
          o.department,
          o.policy,
          o.disbursedAmount,
          o.principalRecovered,
          o.outstandingPrincipal,
          o.nextEmi,
          o.nextDueDate,
          o.remainingTenure,
          o.loanStatus,
        ]);
      }

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `${filename}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify.success(`${filename}.csv exported successfully.`);
    } else {
      window.print();
    }
  };

  // Filtered Ledger
  const filteredLedger = useMemo(() => {
    return ledgerItems.filter((item) => {
      const matchSearch =
        !ledgerSearch ||
        item.transactionId.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
        item.employeeName.toLowerCase().includes(ledgerSearch.toLowerCase()) ||
        item.loanId.toLowerCase().includes(ledgerSearch.toLowerCase());
      const matchType = ledgerTypeFilter === 'All Types' || item.transactionType === ledgerTypeFilter;
      const matchStatus = ledgerStatusFilter === 'All Statuses' || item.status === ledgerStatusFilter;
      return matchSearch && matchType && matchStatus;
    });
  }, [ledgerItems, ledgerSearch, ledgerTypeFilter, ledgerStatusFilter]);

  // Filtered Recovery
  const filteredRecovery = useMemo(() => {
    return recoveryItems.filter((item) => {
      const matchSearch =
        !recoverySearch ||
        item.recoveryTransactionId.toLowerCase().includes(recoverySearch.toLowerCase()) ||
        item.employeeName.toLowerCase().includes(recoverySearch.toLowerCase()) ||
        item.loanId.toLowerCase().includes(recoverySearch.toLowerCase());
      const matchSub =
        recoverySubTab === 'all' ||
        item.status.toLowerCase() === recoverySubTab.toLowerCase();
      return matchSearch && matchSub;
    });
  }, [recoveryItems, recoverySearch, recoverySubTab]);

  // Filtered Outstanding
  const filteredOutstanding = useMemo(() => {
    return outstandingItems.filter((item) => {
      const matchSearch =
        !outstandingSearch ||
        item.loanId.toLowerCase().includes(outstandingSearch.toLowerCase()) ||
        item.employeeName.toLowerCase().includes(outstandingSearch.toLowerCase()) ||
        item.department.toLowerCase().includes(outstandingSearch.toLowerCase());
      const matchType =
        outstandingTypeFilter === 'All Types' || item.policy.toLowerCase().includes(outstandingTypeFilter.toLowerCase());
      return matchSearch && matchType;
    });
  }, [outstandingItems, outstandingSearch, outstandingTypeFilter]);

  return (
    <div className="space-y-6">
      {/* 1. Top Breadcrumb */}
      {!embedded && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Home className="h-3.5 w-3.5 text-muted-foreground" />
          <span>›</span>
          <span className="hover:text-foreground cursor-pointer">Loans & Advances</span>
          <span>›</span>
          <span className="text-foreground font-medium">Reconciliation & Ledger</span>
        </div>
      )}

      {/* 2. Page Header */}
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Reconciliation & Loan Ledger
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Reconcile loan recoveries with payroll and view detailed loan ledger transactions.
          </p>
        </div>
      )}

      {/* 3. Five KPI Dashboard Cards (Exact visual match from screenshot) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {/* Card 1: Total Loans */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/40">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Loans</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">{dashboard.totalLoans}</p>
          </div>
        </div>

        {/* Card 2: Total Disbursed */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/40">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Disbursed</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {formatCurrency(dashboard.totalDisbursed)}
            </p>
          </div>
        </div>

        {/* Card 3: Total Recovered */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 border border-cyan-100 dark:border-cyan-900/40">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Recovered</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {formatCurrency(dashboard.totalRecovered)}
            </p>
          </div>
        </div>

        {/* Card 4: Outstanding Balance */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/40">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Outstanding Balance</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {formatCurrency(dashboard.outstandingBalance)}
            </p>
          </div>
        </div>

        {/* Card 5: Reconciliation Variance */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/40">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Reconciliation Variance</p>
            <p className="text-2xl font-bold text-rose-600 mt-0.5">
              {formatCurrency(dashboard.reconciliationVariance)}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Four Main Horizontal Underline Tabs */}
      <div className="flex border-b gap-6 overflow-x-auto [scrollbar-width:none]">
        <button
          type="button"
          onClick={() => handleTabChange('reconciliation')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'reconciliation'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Reconciliation
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('ledger')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'ledger'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Loan Ledger
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('recovery')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'recovery'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Recovery Transactions
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('outstanding')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeTab === 'outstanding'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Outstanding Report
        </button>
      </div>

      {/* ========================================================= */}
      {/* SCREEN 1: RECONCILIATION TAB (Exact Screenshot Match)     */}
      {/* ========================================================= */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-4">
          {/* Filters Bar & Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Payroll Period Filter */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">Payroll Period:</span>
                <div className="relative">
                  <select
                    value={periodFilter}
                    onChange={(e) => setPeriodFilter(e.target.value)}
                    className="h-9 appearance-none rounded-lg border border-input bg-card pl-3 pr-8 text-xs font-medium shadow-xs focus:outline-hidden"
                  >
                    <option value="Dec 2025">Dec 2025</option>
                    <option value="Nov 2025">Nov 2025</option>
                    <option value="Oct 2025">Oct 2025</option>
                    <option value="Sep 2025">Sep 2025</option>
                  </select>
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Company Filter */}
              <div className="relative">
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="h-9 appearance-none rounded-lg border border-input bg-card pl-3 pr-8 text-xs font-medium shadow-xs focus:outline-hidden"
                >
                  <option value="All Companies">All Companies</option>
                  <option value="Aetram Corp">Aetram Corp</option>
                  <option value="Aetram Technologies">Aetram Technologies</option>
                  <option value="Aetram Financials">Aetram Financials</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Loan Type Filter */}
              <div className="relative">
                <select
                  value={loanTypeFilter}
                  onChange={(e) => setLoanTypeFilter(e.target.value)}
                  className="h-9 appearance-none rounded-lg border border-input bg-card pl-3 pr-8 text-xs font-medium shadow-xs focus:outline-hidden"
                >
                  <option value="All Loan Types">All Loan Types</option>
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="Education Loan">Education Loan</option>
                  <option value="Medical Loan">Medical Loan</option>
                  <option value="Relocation Loan">Relocation Loan</option>
                  <option value="Vehicle Loan">Vehicle Loan</option>
                  <option value="Salary Advance">Salary Advance</option>
                  <option value="Emergency Loan">Emergency Loan</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Status Filter */}
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 appearance-none rounded-lg border border-input bg-card pl-3 pr-8 text-xs font-medium shadow-xs focus:outline-hidden"
                >
                  <option value="All Statuses">All Statuses</option>
                  <option value="Reconciled">Reconciled</option>
                  <option value="Variance">Variance</option>
                  <option value="Partial">Partial</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Action Buttons Right */}
            <div className="flex items-center gap-2 shrink-0">
              <Button
                onClick={() => reconcileMutation.mutate()}
                disabled={reconcileMutation.isPending}
                size="sm"
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-9 px-4"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${reconcileMutation.isPending ? 'animate-spin' : ''}`} />
                Reconcile
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs h-9 border-input bg-card px-3"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Export</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="text-xs">
                  <DropdownMenuItem onClick={() => handleExport('csv')} className="cursor-pointer">
                    Export as CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('excel')} className="cursor-pointer">
                    Export as Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('pdf')} className="cursor-pointer">
                    Print / Export PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Main Reconciliation Table */}
          <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      checked={
                        reconResult.items.length > 0 &&
                        selectedIds.length === reconResult.items.length
                      }
                      onChange={handleSelectAll}
                      className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                    />
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Loan ID</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Employee</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Emp Code</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Policy</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Scheduled EMI</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Payroll Recovered</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Variance</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reconResult.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-36 text-center text-xs text-muted-foreground">
                      No reconciliation records match the selected filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  reconResult.items.map((row) => {
                    const initials = row.employeeName
                      ? row.employeeName
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()
                      : 'EM';

                    return (
                      <TableRow
                        key={row.publicId}
                        className="hover:bg-muted/20 cursor-pointer transition-colors"
                        onClick={() => {
                          setSelectedReconcileItem(row);
                          setReconcileDrawerOpen(true);
                        }}
                      >
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(row.publicId)}
                            onChange={() => handleSelectRow(row.publicId)}
                            className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                          />
                        </TableCell>

                        {/* Loan ID (Blue link) */}
                        <TableCell>
                          <span className="text-xs font-medium text-blue-600 hover:underline">
                            {row.loanId}
                          </span>
                        </TableCell>

                        {/* Employee with Avatar Initials */}
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="h-7 w-7 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                              {initials}
                            </div>
                            <span className="text-xs font-medium text-foreground whitespace-nowrap">
                              {row.employeeName}
                            </span>
                          </div>
                        </TableCell>

                        {/* Emp Code */}
                        <TableCell className="text-xs text-muted-foreground">
                          {row.employeeCode}
                        </TableCell>

                        {/* Policy Badge */}
                        <TableCell>
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap ${getPolicyColor(
                              row.policy
                            )}`}
                          >
                            {row.policy}
                          </span>
                        </TableCell>

                        {/* Scheduled EMI */}
                        <TableCell className="text-xs font-medium text-foreground">
                          {formatCurrency(row.scheduledEmi)}
                        </TableCell>

                        {/* Payroll Recovered */}
                        <TableCell className="text-xs font-medium text-foreground">
                          {formatCurrency(row.payrollRecovered)}
                        </TableCell>

                        {/* Variance */}
                        <TableCell className="text-xs font-semibold">
                          {row.variance > 0 ? (
                            <span className="text-rose-600">{formatCurrency(row.variance)}</span>
                          ) : (
                            <span className="text-muted-foreground">₹0</span>
                          )}
                        </TableCell>

                        {/* Status */}
                        <TableCell>{getReconStatusBadge(row.status)}</TableCell>

                        {/* Actions */}
                        <TableCell onClick={(e) => e.stopPropagation()} className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedReconcileItem(row);
                                setReconcileDrawerOpen(true);
                              }}
                              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                              title="View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="text-xs">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedReconcileItem(row);
                                    setReconcileDrawerOpen(true);
                                  }}
                                  className="cursor-pointer"
                                >
                                  Reconciliation Actions
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    handleExport('csv');
                                  }}
                                  className="cursor-pointer"
                                >
                                  Export Record
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>

            {/* Pagination Row (Exact match from screenshot) */}
            <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t bg-card gap-3 text-xs">
              <span className="text-muted-foreground">
                Showing 1 - {reconResult.items.length} of {reconResult.totalCount || 245} records
              </span>

              {/* Pagination controls */}
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="h-7 w-7 p-0"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant={page === 1 ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPage(1)}
                  className={`h-7 w-7 p-0 text-xs ${page === 1 ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}`}
                >
                  1
                </Button>
                <Button
                  variant={page === 2 ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPage(2)}
                  className={`h-7 w-7 p-0 text-xs ${page === 2 ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}`}
                >
                  2
                </Button>
                <Button
                  variant={page === 3 ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPage(3)}
                  className={`h-7 w-7 p-0 text-xs ${page === 3 ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}`}
                >
                  3
                </Button>
                <Button
                  variant={page === 4 ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPage(4)}
                  className={`h-7 w-7 p-0 text-xs ${page === 4 ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}`}
                >
                  4
                </Button>
                <Button
                  variant={page === 5 ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPage(5)}
                  className={`h-7 w-7 p-0 text-xs ${page === 5 ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}`}
                >
                  5
                </Button>
                <span className="px-1 text-muted-foreground">...</span>
                <Button
                  variant={page === 31 ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPage(31)}
                  className={`h-7 w-7 p-0 text-xs ${page === 31 ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''}`}
                >
                  31
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === 31}
                  className="h-7 w-7 p-0"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>

              {/* Page size dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="h-8 rounded-md border border-input bg-card px-2 text-xs focus:outline-hidden"
                >
                  <option value={10}>10 per page</option>
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SCREEN 2: LOAN LEDGER TAB                                 */}
      {/* ========================================================= */}
      {activeTab === 'ledger' && (
        <div className="space-y-4">
          {/* 5 KPI Ledger Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Total Disbursed</span>
              <p className="text-xl font-bold text-foreground mt-0.5">₹4,28,50,000</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Principal Recovered</span>
              <p className="text-xl font-bold text-emerald-600 mt-0.5">₹3,20,40,000</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Interest Recovered</span>
              <p className="text-xl font-bold text-cyan-600 mt-0.5">₹34,40,250</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Total Outstanding</span>
              <p className="text-xl font-bold text-amber-600 mt-0.5">₹73,69,750</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Total Adjustments</span>
              <p className="text-xl font-bold text-foreground mt-0.5">₹1,25,000</p>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search txn ID, loan or emp..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="pl-8 text-xs h-9 bg-card"
                >
                </Input>
              </div>

              <select
                value={ledgerTypeFilter}
                onChange={(e) => setLedgerTypeFilter(e.target.value)}
                className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
              >
                <option value="All Types">All Types</option>
                <option value="Disbursement">Disbursement</option>
                <option value="Payroll Recovery">Payroll Recovery</option>
                <option value="Partial Recovery">Partial Recovery</option>
                <option value="Deferred Recovery">Deferred Recovery</option>
                <option value="Manual Adjustment">Manual Adjustment</option>
              </select>

              <select
                value={ledgerStatusFilter}
                onChange={(e) => setLedgerStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
              >
                <option value="All Statuses">All Statuses</option>
                <option value="Posted">Posted</option>
                <option value="Reversed">Reversed</option>
                <option value="Deferred">Deferred</option>
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('csv')}
              className="gap-1.5 text-xs h-9"
            >
              <Download className="h-3.5 w-3.5" /> Export Ledger CSV
            </Button>
          </div>

          {/* Ledger Table */}
          <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs font-semibold text-foreground">Txn ID</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Date</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Employee</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Loan ID</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Type</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Debit</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Credit</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Principal</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Interest</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Balance</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Reference</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLedger.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={13} className="h-32 text-center text-xs text-muted-foreground">
                      No ledger transactions found matching filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLedger.map((row) => (
                    <TableRow
                      key={row.publicId}
                      className="hover:bg-muted/20 cursor-pointer text-xs"
                      onClick={() => {
                        setSelectedLedgerItem(row);
                        setLedgerDrawerOpen(true);
                      }}
                    >
                      <TableCell className="font-mono font-medium text-blue-600">{row.transactionId}</TableCell>
                      <TableCell className="text-muted-foreground">{row.transactionDate}</TableCell>
                      <TableCell className="font-medium">{row.employeeName}</TableCell>
                      <TableCell className="text-muted-foreground">{row.loanId}</TableCell>
                      <TableCell>
                        <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-muted font-medium">
                          {row.transactionType}
                        </span>
                      </TableCell>
                      <TableCell className="text-rose-600 font-semibold">
                        {row.debit > 0 ? formatCurrency(row.debit) : '—'}
                      </TableCell>
                      <TableCell className="text-emerald-600 font-semibold">
                        {row.credit > 0 ? formatCurrency(row.credit) : '—'}
                      </TableCell>
                      <TableCell>{row.principal > 0 ? formatCurrency(row.principal) : '—'}</TableCell>
                      <TableCell>{row.interest > 0 ? formatCurrency(row.interest) : '—'}</TableCell>
                      <TableCell className="font-bold">{formatCurrency(row.outstandingBalance)}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{row.reference}</TableCell>
                      <TableCell>
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {row.status}
                        </span>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => {
                            setSelectedLedgerItem(row);
                            setLedgerDrawerOpen(true);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SCREEN 3: RECOVERY TRANSACTIONS TAB                       */}
      {/* ========================================================= */}
      {activeTab === 'recovery' && (
        <div className="space-y-4">
          {/* 5 KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Total Recoveries</span>
              <p className="text-xl font-bold text-foreground mt-0.5">245</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Successful Posted</span>
              <p className="text-xl font-bold text-emerald-600 mt-0.5">238</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Partial Recoveries</span>
              <p className="text-xl font-bold text-amber-600 mt-0.5">5</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Deferred Recoveries</span>
              <p className="text-xl font-bold text-yellow-600 mt-0.5">2</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Reversed / Failed</span>
              <p className="text-xl font-bold text-rose-600 mt-0.5">0</p>
            </div>
          </div>

          {/* Sub-Tabs: All / Posted / Partial / Deferred / Reversed / Failed */}
          <div className="flex border-b gap-4 text-xs font-medium">
            {(['all', 'posted', 'partial', 'deferred', 'reversed', 'failed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRecoverySubTab(tab)}
                className={`py-2 px-1 border-b-2 capitalize transition-colors ${
                  recoverySubTab === tab
                    ? 'border-primary text-primary font-semibold'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab === 'all' ? 'All Transactions (245)' : `${tab} (${tab === 'posted' ? '238' : tab === 'partial' ? '5' : tab === 'deferred' ? '2' : '0'})`}
              </button>
            ))}
          </div>

          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search recovery ID, employee..."
                value={recoverySearch}
                onChange={(e) => setRecoverySearch(e.target.value)}
                className="pl-8 text-xs h-9 bg-card"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('csv')}
              className="gap-1.5 text-xs h-9"
            >
              <Download className="h-3.5 w-3.5" /> Export Recovery CSV
            </Button>
          </div>

          {/* Recovery Table */}
          <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs font-semibold text-foreground">Recovery ID</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Employee</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Loan ID</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Period</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Scheduled EMI</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Actual Recovered</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Principal</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Interest</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Deferred</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Balance</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecovery.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={12} className="h-32 text-center text-xs text-muted-foreground">
                      No recovery transactions found matching filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRecovery.map((rec) => (
                    <TableRow
                      key={rec.publicId}
                      className="hover:bg-muted/20 cursor-pointer text-xs"
                      onClick={() => {
                        setSelectedRecoveryItem(rec);
                        setRecoveryDrawerOpen(true);
                      }}
                    >
                      <TableCell className="font-mono font-medium text-blue-600">{rec.recoveryTransactionId}</TableCell>
                      <TableCell className="font-medium">{rec.employeeName}</TableCell>
                      <TableCell className="text-muted-foreground">{rec.loanId}</TableCell>
                      <TableCell className="text-muted-foreground">{rec.payrollPeriod}</TableCell>
                      <TableCell>{formatCurrency(rec.scheduledEmi)}</TableCell>
                      <TableCell className="font-semibold text-emerald-600">{formatCurrency(rec.actualRecovery)}</TableCell>
                      <TableCell>{formatCurrency(rec.principal)}</TableCell>
                      <TableCell>{formatCurrency(rec.interest)}</TableCell>
                      <TableCell className={rec.deferredAmount > 0 ? 'text-rose-600 font-semibold' : 'text-muted-foreground'}>
                        {rec.deferredAmount > 0 ? formatCurrency(rec.deferredAmount) : '₹0'}
                      </TableCell>
                      <TableCell className="font-bold">{formatCurrency(rec.outstandingBalance)}</TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            rec.status === 'Posted'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : rec.status === 'Partial'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()} className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => {
                            setSelectedRecoveryItem(rec);
                            setRecoveryDrawerOpen(true);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SCREEN 4: OUTSTANDING REPORT TAB                          */}
      {/* ========================================================= */}
      {activeTab === 'outstanding' && (
        <div className="space-y-4">
          {/* 5 KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Total Active Loans</span>
              <p className="text-xl font-bold text-foreground mt-0.5">245</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Total Disbursed</span>
              <p className="text-xl font-bold text-foreground mt-0.5">₹4,28,50,000</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Principal Recovered</span>
              <p className="text-xl font-bold text-emerald-600 mt-0.5">₹3,54,80,250</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Total Outstanding</span>
              <p className="text-xl font-bold text-amber-600 mt-0.5">₹73,69,750</p>
            </div>
            <div className="rounded-xl border bg-card p-3.5 shadow-xs">
              <span className="text-[11px] text-muted-foreground">Overdue Amount</span>
              <p className="text-xl font-bold text-rose-600 mt-0.5">₹12,500</p>
            </div>
          </div>

          {/* Visual Analytics / Distribution Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border bg-card shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                Outstanding by Loan Type
              </h4>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Personal Loan (38%)</span>
                    <span className="font-semibold text-foreground">₹28,00,500</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: '38%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Education Loan (26%)</span>
                    <span className="font-semibold text-foreground">₹19,16,100</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full" style={{ width: '26%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Medical Loan (18%)</span>
                    <span className="font-semibold text-foreground">₹13,26,550</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-pink-500 rounded-full" style={{ width: '18%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Vehicle & Relocation (18%)</span>
                    <span className="font-semibold text-foreground">₹13,26,600</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-teal-500 rounded-full" style={{ width: '18%' }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border bg-card shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                Monthly Recovery Trend
              </h4>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between border-b pb-1">
                  <span className="text-muted-foreground">Oct 2025</span>
                  <span className="font-semibold text-foreground">₹32,15,400 (100%)</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-muted-foreground">Nov 2025</span>
                  <span className="font-semibold text-foreground">₹34,80,000 (99.8%)</span>
                </div>
                <div className="flex justify-between border-b pb-1">
                  <span className="text-muted-foreground">Dec 2025</span>
                  <span className="font-semibold text-emerald-600">₹35,48,250 (99.6%)</span>
                </div>
                <div className="flex justify-between pt-1 text-muted-foreground text-[11px]">
                  <span>Average Recovery Efficiency</span>
                  <span className="font-bold text-emerald-600">99.8%</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border bg-card shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                Disbursement vs Recovery
              </h4>
              <div className="space-y-3 text-xs pt-1">
                <div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Total Disbursed:</span>
                    <span className="font-semibold text-foreground">₹4,28,50,000</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Recovered to Date:</span>
                    <span className="font-semibold text-emerald-600">₹3,54,80,250 (82.8%)</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '82.8%' }} />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  ₹73,69,750 principal remains active across 245 open loan accounts.
                </p>
              </div>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search loan ID, employee, dept..."
                  value={outstandingSearch}
                  onChange={(e) => setOutstandingSearch(e.target.value)}
                  className="pl-8 text-xs h-9 bg-card"
                />
              </div>

              <select
                value={outstandingTypeFilter}
                onChange={(e) => setOutstandingTypeFilter(e.target.value)}
                className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
              >
                <option value="All Types">All Types</option>
                <option value="Personal">Personal Loan</option>
                <option value="Education">Education Loan</option>
                <option value="Medical">Medical Loan</option>
                <option value="Relocation">Relocation Loan</option>
                <option value="Vehicle">Vehicle Loan</option>
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('csv')}
              className="gap-1.5 text-xs h-9"
            >
              <Download className="h-3.5 w-3.5" /> Export Report CSV
            </Button>
          </div>

          {/* Outstanding Table */}
          <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs font-semibold text-foreground">Loan ID</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Employee</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Department</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Policy</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Disbursed</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Recovered</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Outstanding</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Next EMI</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Next Due Date</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Tenure Left</TableHead>
                  <TableHead className="text-xs font-semibold text-foreground">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOutstanding.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="h-32 text-center text-xs text-muted-foreground">
                      No outstanding loans found matching filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOutstanding.map((item) => (
                    <TableRow key={item.publicId} className="hover:bg-muted/20 text-xs">
                      <TableCell className="font-mono font-medium text-blue-600">{item.loanId}</TableCell>
                      <TableCell>
                        <span className="font-medium text-foreground">{item.employeeName}</span>
                        <span className="block text-[11px] text-muted-foreground">{item.employeeCode}</span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{item.department}</TableCell>
                      <TableCell>
                        <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getPolicyColor(item.policy)}`}>
                          {item.policy}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{formatCurrency(item.disbursedAmount)}</TableCell>
                      <TableCell className="text-emerald-600 font-semibold">{formatCurrency(item.principalRecovered)}</TableCell>
                      <TableCell className="font-bold text-amber-600">{formatCurrency(item.outstandingPrincipal)}</TableCell>
                      <TableCell>{formatCurrency(item.nextEmi)}</TableCell>
                      <TableCell className="text-muted-foreground">{item.nextDueDate}</TableCell>
                      <TableCell>{item.remainingTenure} Mos</TableCell>
                      <TableCell>
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {item.loanStatus}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {/* 5. Connected Drawers */}
      {/* Drawer 1: Loan Reconciliation Details Drawer (Main Screenshot Match) */}
      <LoanReconciliationDetailsDrawer
        open={reconcileDrawerOpen}
        onOpenChange={setReconcileDrawerOpen}
        item={selectedReconcileItem}
        loading={applyActionMutation.isPending}
        onApplyAction={async (actionType, notes) => {
          if (!selectedReconcileItem) return;
          await applyActionMutation.mutateAsync({
            recordId: selectedReconcileItem.publicId,
            actionType,
            notes,
          });
        }}
      />

      {/* Drawer 2: Loan Ledger Detail Drawer */}
      <LoanLedgerDetailDrawer
        open={ledgerDrawerOpen}
        onOpenChange={setLedgerDrawerOpen}
        item={selectedLedgerItem}
      />

      {/* Drawer 3: Recovery Transaction Detail Drawer */}
      <RecoveryTransactionDetailDrawer
        open={recoveryDrawerOpen}
        onOpenChange={setRecoveryDrawerOpen}
        item={selectedRecoveryItem}
      />
    </div>
  );
};

export default LoanReconciliationPage;
