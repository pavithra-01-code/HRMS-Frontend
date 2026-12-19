import { useState, useMemo, useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Eye,
  Pencil,
  MoreVertical,
  History,
  Building2,
  Layers,
  CheckCircle2,
  FileText,
  Users,
  Coins,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Calculator,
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { LoanStatusBadge, LoanTypeBadge } from '../../components/LoanStatusBadge';
import { LoanPolicyDrawer } from '../../components/drawers/LoanPolicyDrawer';
import { PolicySimulatorDrawer } from '../../components/drawers/PolicySimulatorDrawer';
import {
  companyLoanKeys,
  companyLoansApi,
  DEFAULT_COMPANY_LOAN_POLICIES,
  DEFAULT_POLICY_SUMMARY_METRICS,
  type LoanPolicy,
  type LoanPolicyWrite,
} from '@/services/hrms/companyLoans';
import { LOAN_TYPES } from '../../constants/loansAdvances.constants';
import { notify } from '@/services/notification/toast.service';
import { useSubtabSwitches } from '@/hooks/modules/useSubtabSwitches';

// Sub-pages for tab switching
import PolicyAuditPage from './PolicyAuditPage';
import LoanDisbursementQueuePage from '../../pages/finance/LoanDisbursementQueuePage';
import PayrollLoanRecoveryPreviewPage from '../../pages/payroll/PayrollLoanRecoveryPreviewPage';
import LoanReconciliationPage from '../../pages/finance/LoanReconciliationPage';
import LoanReportsPage from '../../pages/finance/LoanReportsPage';

export interface LoanPoliciesPageProps {
  embedded?: boolean;
  onNavigateTab?: (tab: string) => void;
}

type TabKey =
  | 'policies'
  | 'disbursement'
  | 'recovery'
  | 'reconciliation'
  | 'reports'
  | 'audit';

export default function LoanPoliciesPage({
  embedded = false,
  onNavigateTab,
}: LoanPoliciesPageProps = {}) {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const validTabs: TabKey[] = ['policies', 'disbursement', 'recovery', 'reconciliation', 'reports', 'audit'];
  const initialTab: TabKey =
    rawTab && validTabs.includes(rawTab as TabKey) ? (rawTab as TabKey) : 'policies';
  const [selectedTab, setActiveTab] = useState<TabKey>(initialTab);

  useEffect(() => {
    if (rawTab && validTabs.includes(rawTab as TabKey) && rawTab !== selectedTab) {
      setActiveTab(rawTab as TabKey);
    }
  }, [rawTab, selectedTab]);

  // Tabs switched off in Access Control → Modules are hidden. This page is opened from Payroll
  // and from Global Payroll → Payroll Setup, each with its own switches.
  const { pathname } = useLocation();
  const subtabs = useSubtabSwitches(
    pathname.startsWith('/global-payroll')
      ? 'global-payroll.payroll-setup'
      : 'payroll.loan-and-advance-policies',
  );
  const tabOn = (tab: TabKey) => subtabs.isOn(tab);
  const activeTab: TabKey = tabOn(selectedTab)
    ? selectedTab
    : (validTabs.find(tabOn) ?? selectedTab);

  const [search, setSearch] = useState('');
  const [loanTypeFilter, setLoanTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [effectiveDateFilter, setEffectiveDateFilter] = useState('');

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<LoanPolicy | null>(null);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | 'view'>('create');
  const [simulatorOpen, setSimulatorOpen] = useState(
    () => searchParams.get('simulator') === '1' || rawTab === 'simulator',
  );

  // Legacy ?tab=simulator or ?simulator=1 → stay on policies and open calculator drawer.
  useEffect(() => {
    if (rawTab !== 'simulator' && searchParams.get('simulator') !== '1') return;
    setActiveTab('policies');
    setSimulatorOpen(true);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('tab');
      next.delete('simulator');
      return next;
    }, { replace: true });
  }, [rawTab, searchParams, setSearchParams]);

  // Queries
  const {
    data: policies = DEFAULT_COMPANY_LOAN_POLICIES,
    isLoading: policiesLoading,
    isError: isPoliciesError,
    error: policiesError,
    refetch: refetchPolicies,
  } = useQuery({
    queryKey: companyLoanKeys.policies(),
    queryFn: companyLoansApi.policies,
    initialData: DEFAULT_COMPANY_LOAN_POLICIES,
  });

  const {
    data: metrics = DEFAULT_POLICY_SUMMARY_METRICS,
    isError: isMetricsError,
    refetch: refetchMetrics,
  } = useQuery({
    queryKey: companyLoanKeys.summaryMetrics(),
    queryFn: companyLoansApi.policySummaryMetrics,
    initialData: DEFAULT_POLICY_SUMMARY_METRICS,
  });

  // Mutations
  const upsertMutation = useMutation({
    mutationFn: (data: LoanPolicyWrite) => companyLoansApi.upsertPolicy(data),
    onSuccess: () => {
      notify.success('Policy saved successfully');
      setDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.policies() });
      qc.invalidateQueries({ queryKey: companyLoanKeys.summaryMetrics() });
    },
    onError: (err: any) => notify.error(err, 'Failed to save policy'),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      companyLoansApi.togglePolicyStatus(id, isActive),
    onSuccess: () => {
      notify.success('Policy status updated');
      qc.invalidateQueries({ queryKey: companyLoanKeys.policies() });
      qc.invalidateQueries({ queryKey: companyLoanKeys.summaryMetrics() });
    },
    onError: (err: any) => notify.error(err, 'Failed to update status'),
  });

  const duplicateMutation = useMutation({
    mutationFn: ({ id, code, name }: { id: string; code: string; name: string }) =>
      companyLoansApi.duplicatePolicy(id, { newPolicyCode: code, newName: name }),
    onSuccess: () => {
      notify.success('Policy duplicated successfully');
      qc.invalidateQueries({ queryKey: companyLoanKeys.policies() });
      qc.invalidateQueries({ queryKey: companyLoanKeys.summaryMetrics() });
    },
    onError: (err: any) => notify.error(err, 'Failed to duplicate policy'),
  });

  const handleCreate = () => {
    setEditingPolicy(null);
    setDrawerMode('create');
    setDrawerOpen(true);
  };

  const handleEdit = (policy: LoanPolicy) => {
    setEditingPolicy(policy);
    setDrawerMode('edit');
    setDrawerOpen(true);
  };

  const handleView = (policy: LoanPolicy) => {
    setEditingPolicy(policy);
    setDrawerMode('view');
    setDrawerOpen(true);
  };

  const handleDuplicate = (policy: LoanPolicy) => {
    const newCode = `${policy.policyCode}-COPY`;
    const newName = `${policy.name} (Copy)`;
    duplicateMutation.mutate({ id: policy.publicId, code: newCode, name: newName });
  };

  const handleToggleStatus = (policy: LoanPolicy) => {
    toggleStatusMutation.mutate({ id: policy.publicId, isActive: !policy.isActive });
  };

  // Filter policies
  const filteredPolicies = useMemo(() => {
    return policies.filter((p) => {
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.policyCode.toLowerCase().includes(search.toLowerCase());
      const matchType = !loanTypeFilter || p.loanType.toLowerCase() === loanTypeFilter.toLowerCase();
      const statusStr =
        p.currentVersion?.approvalStatus === 'Draft'
          ? 'Draft'
          : p.isActive
          ? 'Active'
          : 'Inactive';
      const matchStatus = !statusFilter || statusStr.toLowerCase() === statusFilter.toLowerCase();
      const matchDate = !effectiveDateFilter || p.effectiveFrom === effectiveDateFilter;
      return matchSearch && matchType && matchStatus && matchDate;
    });
  }, [policies, search, loanTypeFilter, statusFilter, effectiveDateFilter]);

  // Format date helper: YYYY-MM-DD -> DD MMM YYYY
  const formatDateDisplay = (dateStr?: string | null) => {
    if (!dateStr) return '-';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
        const year = parts[0];
        const monthNum = parseInt(parts[1], 10) - 1;
        const day = parts[2];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthName = months[monthNum] ?? parts[1];
        return `${day.padStart(2, '0')} ${monthName} ${year}`;
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  // Format currency: 1000000 -> ₹10,00,000
  const formatCurrencyINR = (amount?: number | null) => {
    if (amount === undefined || amount === null) return '-';
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  // Format interest rate display
  const formatInterestRate = (rate?: number | null, method?: string | null) => {
    const r = rate ?? 0;
    const formattedRate = r.toFixed(2) + '%';
    const m = (method || '').toLowerCase();
    if (r === 0 || m.includes('free')) {
      return `${formattedRate} (Interest Free)`;
    }
    if (m.includes('flat') || m.includes('fixed')) {
      return `${formattedRate} (Fixed)`;
    }
    return `${formattedRate} (Reducing)`;
  };

  // KPI Metrics (Defaults from mockup specification)
  const totalPoliciesCount = metrics?.totalPolicies ?? policies.length;
  const activePoliciesCount =
    metrics?.activePolicies ?? policies.filter((p) => p.isActive).length;
  const totalLoanRequestsCount = metrics?.totalLoanRequests ?? 42;
  const activeLoansCount = metrics?.activeLoans ?? 28;
  const outstandingBalanceAmount = metrics?.totalOutstandingBalance ?? 7450000;

  const handleTabClick = (tab: TabKey) => {
    setActiveTab(tab);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tab === 'policies') {
        next.delete('tab');
      } else {
        next.set('tab', tab);
      }
      return next;
    });
    if (onNavigateTab) {
      onNavigateTab(tab);
    }
  };

  return (
    <div className={`space-y-6 ${embedded ? '' : 'p-6 max-w-[1400px] mx-auto'}`}>
      {/* 1. Top Breadcrumb */}
      {!embedded && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Building2 className="h-4 w-4 text-primary" />
          <span className="font-medium hover:text-foreground cursor-pointer">Loans & Advances</span>
          <span className="text-muted-foreground/60">&gt;</span>
          <span className="text-foreground font-semibold">
            {activeTab === 'policies'
              ? 'Loan Policies'
              : activeTab === 'disbursement'
              ? 'Disbursement Queue'
              : activeTab === 'recovery'
              ? 'Payroll Recovery Preview'
              : activeTab === 'reconciliation'
              ? 'Reconciliation & Ledger'
              : activeTab === 'reports'
              ? 'Reports'
              : 'Audit Log'}
          </span>
        </div>
      )}

      {/* 2. Page Title & Subtitle */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {activeTab === 'policies'
            ? 'Loan & Advance Policies'
            : activeTab === 'disbursement'
            ? 'Loan Disbursement Queue'
            : activeTab === 'recovery'
            ? 'Payroll Recovery Preview'
            : activeTab === 'reconciliation'
            ? 'Loan Reconciliation & Ledger'
            : activeTab === 'reports'
            ? 'Company Loans & Advances Reports'
            : 'Loan Policy Audit Trail'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {activeTab === 'policies'
            ? 'Configure company loan products, eligibility, repayment, payroll recovery and approval workflows.'
            : activeTab === 'disbursement'
            ? 'Review approved loan applications and process disbursements to employees.'
            : activeTab === 'recovery'
            ? 'Simulate and verify scheduled monthly loan repayments against upcoming payroll runs.'
            : activeTab === 'reconciliation'
            ? 'Reconcile disbursements against actual payroll recoveries and detect variances.'
            : activeTab === 'reports'
            ? 'Generate analytical summaries and ledger reports across employee loan facilities.'
            : 'Immutable ledger and version history for company loan policies and approval decisions.'}
        </p>
      </div>

      {/* 3. Horizontal Underline Tabs Row & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b gap-3 pb-0">
        <div className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabOn('policies') && (<button
            type="button"
            onClick={() => handleTabClick('policies')}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'policies'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Loan Policies
          </button>)}
          {tabOn('disbursement') && (<button
            type="button"

            onClick={() => handleTabClick('disbursement')}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'disbursement'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Disbursement Queue
          </button>)}
          {tabOn('recovery') && (<button
            type="button"
            onClick={() => handleTabClick('recovery')}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'recovery'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Payroll Recovery Preview
          </button>)}
          {tabOn('reconciliation') && (<button
            type="button"
            onClick={() => handleTabClick('reconciliation')}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'reconciliation'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Reconciliation & Ledger
          </button>)}
          {tabOn('reports') && (<button
            type="button"
            onClick={() => handleTabClick('reports')}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'reports'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Reports
          </button>)}
          {tabOn('audit') && (<button
            type="button"
            onClick={() => handleTabClick('audit')}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'audit'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Audit Log
          </button>)}
        </div>

        {activeTab === 'policies' && (
          <div className="flex shrink-0 items-center gap-2.5 pb-2 sm:pb-0">
            {tabOn('audit') && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleTabClick('audit')}
              className="gap-1.5 text-xs h-9 border-gray-300 dark:border-zinc-700"
            >
              <History className="h-3.5 w-3.5" /> Audit History
            </Button>
            )}
            {subtabs.isOn('simulator') && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-9 border-gray-300 dark:border-zinc-700"
                  onClick={() => setSimulatorOpen(true)}
                >
                  <Calculator className="h-4 w-4" />
                  <span className="sr-only">Policy Simulator</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Policy Simulator</TooltipContent>
            </Tooltip>
            )}
            <Button
              onClick={handleCreate}
              size="sm"
              className="gap-1.5 text-xs h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            >
              <Plus className="h-4 w-4" /> Create Policy
            </Button>
          </div>
        )}
      </div>

      {/* Error Alert Banner - only if no policies available */}
      {activeTab === 'policies' && (isPoliciesError || isMetricsError) && policies.length === 0 && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
            <div>
              <p className="font-semibold text-sm">Failed to connect to backend loan service</p>
              <p className="text-xs text-red-700 dark:text-red-400/80">
                {(policiesError as any)?.message || 'An error occurred while fetching company loan policies.'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="border-red-300 hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/40"
            onClick={() => {
              refetchPolicies();
              refetchMetrics();
            }}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {/* 4. Five Metric KPI Cards - shown on policies tab */}
      {activeTab === 'policies' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* Total Policies */}
          <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/25">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Policies</p>
              <p className="text-2xl font-bold text-foreground mt-0.5">
                {totalPoliciesCount}
              </p>
            </div>
          </div>

          {/* Active Policies */}
          <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/25">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Active Policies</p>
              <p className="text-2xl font-bold text-foreground mt-0.5">
                {activePoliciesCount}
              </p>
            </div>
          </div>

          {/* Total Loan Requests */}
          <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/25">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Loan Requests</p>
              <p className="text-2xl font-bold text-foreground mt-0.5">
                {totalLoanRequestsCount}
              </p>
            </div>
          </div>

          {/* Active Loans */}
          <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/25">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Active Loans</p>
              <p className="text-2xl font-bold text-foreground mt-0.5">
                {activeLoansCount}
              </p>
            </div>
          </div>

          {/* Outstanding Balance */}
          <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/25">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Outstanding Balance</p>
              <p className="text-2xl font-bold text-foreground mt-0.5">
                {formatCurrencyINR(outstandingBalanceAmount)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Render Active Tab Content */}
      {activeTab === 'disbursement' && <LoanDisbursementQueuePage embedded />}
      {activeTab === 'recovery' && <PayrollLoanRecoveryPreviewPage embedded={true} />}
      {activeTab === 'reconciliation' && <LoanReconciliationPage embedded={true} />}
      {activeTab === 'reports' && <LoanReportsPage embedded={true} />}
      {activeTab === 'audit' && <PolicyAuditPage />}

      {activeTab === 'policies' && (
        <div className="space-y-4">
          {/* 5. Filters Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by policy name or code..."
                className="pl-9 h-9 text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
              value={loanTypeFilter}
              onChange={(e) => setLoanTypeFilter(e.target.value)}
            >
              <option value="">All Loan Types</option>
              {LOAN_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Draft">Draft</option>
            </select>
            <div className="relative">
              <Input
                type="date"
                placeholder="Effective Date"
                className="h-9 text-sm w-[160px]"
                value={effectiveDateFilter}
                onChange={(e) => setEffectiveDateFilter(e.target.value)}
              />
            </div>
            {(search || loanTypeFilter || statusFilter || effectiveDateFilter) && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-9"
                onClick={() => {
                  setSearch('');
                  setLoanTypeFilter('');
                  setStatusFilter('');
                  setEffectiveDateFilter('');
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>

          {/* 6. Main Policies Table */}
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5 pl-4">
                    Policy Code
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5">
                    Policy Name
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5">
                    Loan Type
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5">
                    Max Amount
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5">
                    Max Tenure
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5">
                    Interest Rate
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5 text-center">
                    Status
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5">
                    Effective Date
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-foreground uppercase tracking-wider py-3.5 text-center pr-4">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {policiesLoading && policies.length === 0 ? (
                  [1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
                    <TableRow key={idx}>
                      <TableCell className="pl-4">
                        <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-44 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-16 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="mx-auto h-4 w-16 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell>
                        <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                      </TableCell>
                      <TableCell className="text-center pr-4">
                        <div className="mx-auto h-4 w-16 animate-pulse rounded bg-muted" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : filteredPolicies.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12">
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <Layers className="h-10 w-10 text-muted-foreground/60" />
                        <div className="space-y-1">
                          <p className="font-medium text-base">
                            {policies.length === 0
                              ? 'No company loan policies configured yet'
                              : 'No policies match your filters'}
                          </p>
                          <p className="text-xs text-muted-foreground max-w-sm">
                            {policies.length === 0
                              ? 'Create your first company loan or salary advance policy to establish eligibility rules, interest models, and payroll recovery terms.'
                              : 'Try adjusting your search terms or clearing selected status and type filters.'}
                          </p>
                        </div>
                        {policies.length === 0 ? (
                          <Button
                            onClick={handleCreate}
                            size="sm"
                            className="mt-2 gap-1.5 bg-[#10B981] hover:bg-[#059669] text-white"
                          >
                            <Plus className="h-4 w-4" /> Create First Policy
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSearch('');
                              setLoanTypeFilter('');
                              setStatusFilter('');
                              setEffectiveDateFilter('');
                            }}
                          >
                            Reset Filters
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPolicies.map((policy) => {
                    const v = policy.currentVersion;
                    const statusStr =
                      v?.approvalStatus === 'Draft'
                        ? 'Draft'
                        : policy.isActive
                        ? 'Active'
                        : 'Inactive';

                    return (
                      <TableRow key={policy.publicId} className="hover:bg-muted/30">
                        {/* Policy Code */}
                        <TableCell className="font-semibold text-sm pl-4 text-foreground">
                          {policy.policyCode}
                        </TableCell>

                        {/* Policy Name */}
                        <TableCell className="font-medium text-sm text-foreground">
                          {policy.name}
                        </TableCell>

                        {/* Loan Type Badge */}
                        <TableCell>
                          <LoanTypeBadge loanType={policy.loanType} />
                        </TableCell>

                        {/* Max Amount */}
                        <TableCell className="text-sm font-medium text-foreground">
                          {formatCurrencyINR(v?.maxAmount)}
                        </TableCell>

                        {/* Max Tenure */}
                        <TableCell className="text-sm text-foreground">
                          {v?.maxTenureMonths ? `${v.maxTenureMonths} Months` : '-'}
                        </TableCell>

                        {/* Interest Rate */}
                        <TableCell className="text-sm text-foreground">
                          {formatInterestRate(v?.interestRateAnnual, v?.interestMethod)}
                        </TableCell>

                        {/* Status Badge */}
                        <TableCell className="text-center">
                          <LoanStatusBadge status={statusStr} />
                        </TableCell>

                        {/* Effective Date */}
                        <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                          {formatDateDisplay(policy.effectiveFrom)}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-center pr-4">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleView(policy)}
                              title="View Details"
                              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(policy)}
                              title="Edit Policy"
                              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  title="More actions"
                                  className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-40">
                                <DropdownMenuItem onClick={() => handleDuplicate(policy)}>
                                  Duplicate
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleToggleStatus(policy)}>
                                  {policy.isActive ? 'Deactivate' : 'Activate'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleTabClick('audit')}>
                                  Audit History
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

            {/* 7. Pagination Footer */}
            <div className="flex items-center justify-between px-4 py-3 border-t bg-card text-xs text-muted-foreground">
              <div>
                Showing 1 - {filteredPolicies.length} of {filteredPolicies.length} policies
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded border-gray-300"
                  disabled
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0 rounded font-semibold border-gray-300 bg-muted/40 text-foreground"
                >
                  1
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded border-gray-300"
                  disabled
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <span>Show</span>
                <select className="h-8 rounded border border-input bg-background px-2 text-xs focus:outline-none">
                  <option value="10">10 per page</option>
                  <option value="25">25 per page</option>
                  <option value="50">50 per page</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      <PolicySimulatorDrawer open={simulatorOpen} onOpenChange={setSimulatorOpen} />

      {/* 8. Create / Edit Policy Drawer */}
      <LoanPolicyDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        policy={editingPolicy}
        mode={drawerMode}
        onSave={async (data, isDraft) => {
          await upsertMutation.mutateAsync({
            ...data,
            isActive: !isDraft,
          });
        }}
        loading={upsertMutation.isPending}
      />
    </div>
  );
}
