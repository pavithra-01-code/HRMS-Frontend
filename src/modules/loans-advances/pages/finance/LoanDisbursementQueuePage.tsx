import { useState, useMemo, type FC } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Home,
  ChevronRight,
  FileText,
  CheckCircle2,
  IndianRupee,
  Wallet,
  Download,
  Eye,
  MoreVertical,
  RotateCcw,
  Check,
  AlertTriangle,
  XCircle,
  Clock,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LoanDisbursementDrawer } from '../../components/drawers/LoanDisbursementDrawer';
import {
  companyLoanKeys,
  companyLoansApi,
  type LoanDisbursementQueueItem,
  type FinanceDisbursementRecord,
  type DisbursementSummary,
} from '@/services/hrms/companyLoans';
import { notify } from '@/services/notification/toast.service';

type StatusTab = 'Pending' | 'Disbursed' | 'Failed' | 'Cancelled';

export default function LoanDisbursementQueuePage({ embedded = false }: { embedded?: boolean } = {}) {
  const qc = useQueryClient();

  // State
  const [activeTab, setActiveTab] = useState<StatusTab>('Pending');
  const [search, setSearch] = useState('');
  const [loanTypeFilter, setLoanTypeFilter] = useState('All');
  const [companyFilter, setCompanyFilter] = useState('All');
  const [approvalStatusFilter, setApprovalStatusFilter] = useState('All');
  const [appliedDateFilter, setAppliedDateFilter] = useState('');

  // Selection & Pagination
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Drawer & Modal State
  const [selectedItem, setSelectedItem] = useState<LoanDisbursementQueueItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  // Queries
  const { data: summary } = useQuery<DisbursementSummary>({
    queryKey: companyLoanKeys.disbursementSummary(),
    queryFn: companyLoansApi.disbursementSummary,
  });

  const { data: rawQueue = [], isLoading } = useQuery<LoanDisbursementQueueItem[]>({
    queryKey: companyLoanKeys.disbursementQueue(activeTab),
    queryFn: () => companyLoansApi.disbursementQueue(activeTab),
  });

  // Mutations
  const disburseMutation = useMutation({
    mutationFn: (record: FinanceDisbursementRecord) =>
      companyLoansApi.recordFinanceDisbursement(record),
    onSuccess: (item) => {
      notify.success(`Loan ${item.applicationId || ''} disbursed successfully. Repayment schedule activated.`);
      setDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to record disbursement'),
  });

  const bulkDisburseMutation = useMutation({
    mutationFn: (ids: string[]) => companyLoansApi.bulkDisburse(ids),
    onSuccess: (res) => {
      notify.success(`Successfully disbursed ${res.count} loan(s).`);
      setSelectedIds([]);
      setBulkModalOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to bulk disburse'),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ loanPublicId, reason }: { loanPublicId: string; reason: string }) =>
      companyLoansApi.cancelDisbursement(loanPublicId, reason),
    onSuccess: () => {
      notify.success('Disbursement request cancelled.');
      setDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to cancel disbursement'),
  });

  const retryMutation = useMutation({
    mutationFn: (loanPublicId: string) => companyLoansApi.retryDisbursement(loanPublicId),
    onSuccess: () => {
      notify.success('Disbursement retried and moved to Pending queue.');
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to retry disbursement'),
  });

  // Handlers
  const handleOpenDisburse = (item: LoanDisbursementQueueItem) => {
    setSelectedItem(item);
    setDrawerOpen(true);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = paginatedItems.map((item) => item.loanPublicId || item.publicId);
      setSelectedIds(Array.from(new Set([...selectedIds, ...allIds])));
    } else {
      const pageIds = new Set(paginatedItems.map((item) => item.loanPublicId || item.publicId));
      setSelectedIds(selectedIds.filter((id) => !pageIds.has(id)));
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds([...selectedIds, id]);
    } else {
      setSelectedIds(selectedIds.filter((x) => x !== id));
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setLoanTypeFilter('All');
    setCompanyFilter('All');
    setApprovalStatusFilter('All');
    setAppliedDateFilter('');
    setCurrentPage(1);
  };

  const handleExport = (type: 'csv' | 'pdf') => {
    if (type === 'csv') {
      const headers = [
        'Application ID',
        'Employee Code',
        'Employee Name',
        'Policy',
        'Loan Amount',
        'Tenure',
        'Interest Rate',
        'Approval Status',
        'Approved On',
      ];
      const rows = filteredItems.map((item) => [
        item.applicationId || '',
        item.employeeCode || '',
        item.employeeName,
        item.policyName || item.loanType,
        item.requestedPrincipal,
        `${item.tenureMonths || 24} Months`,
        `${item.interestRateAnnual || 10}%`,
        item.approvalStatus || 'Finance Approved',
        item.approvedDate || item.disbursedOn || '',
      ]);
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `loan_disbursement_queue_${activeTab.toLowerCase()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify.success('Disbursement queue exported as CSV.');
    } else {
      window.print();
    }
  };

  // Filtered dataset
  const filteredItems = useMemo(() => {
    return rawQueue.filter((item) => {
      // Text search
      if (search) {
        const q = search.toLowerCase();
        const matches =
          (item.applicationId && item.applicationId.toLowerCase().includes(q)) ||
          (item.employeeName && item.employeeName.toLowerCase().includes(q)) ||
          (item.employeeCode && item.employeeCode.toLowerCase().includes(q)) ||
          (item.policyName && item.policyName.toLowerCase().includes(q)) ||
          (item.loanType && item.loanType.toLowerCase().includes(q));
        if (!matches) return false;
      }

      // Loan type filter
      if (loanTypeFilter !== 'All') {
        const itemType = (item.policyName || item.loanType).toLowerCase();
        if (!itemType.includes(loanTypeFilter.toLowerCase())) return false;
      }

      // Company filter
      if (companyFilter !== 'All') {
        if (item.companyName && !item.companyName.toLowerCase().includes(companyFilter.toLowerCase())) {
          return false;
        }
      }

      // Approval status filter
      if (approvalStatusFilter !== 'All') {
        if (
          item.approvalStatus &&
          !item.approvalStatus.toLowerCase().includes(approvalStatusFilter.toLowerCase())
        ) {
          return false;
        }
      }

      // Applied Date filter
      if (appliedDateFilter) {
        if (item.appliedDate && !item.appliedDate.startsWith(appliedDateFilter)) {
          return false;
        }
      }

      return true;
    });
  }, [rawQueue, search, loanTypeFilter, companyFilter, approvalStatusFilter, appliedDateFilter]);

  // Pagination
  const totalCount = filteredItems.length;
  const totalPages = Math.ceil(totalCount / pageSize) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const isAllPageSelected =
    paginatedItems.length > 0 &&
    paginatedItems.every((item) => selectedIds.includes(item.loanPublicId || item.publicId));

  // Helper avatar initials
  const getInitials = (name: string) => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
    return (name.substring(0, 2) || 'EM').toUpperCase();
  };

  // Helper for policy badge color
  const getPolicyBadgeStyle = (policy: string) => {
    const p = policy.toLowerCase();
    if (p.includes('personal')) {
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800';
    }
    if (p.includes('education')) {
      return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    }
    if (p.includes('medical')) {
      return 'bg-pink-50 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 border-pink-200 dark:border-pink-800';
    }
    if (p.includes('relocation')) {
      return 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border-teal-200 dark:border-teal-800';
    }
    if (p.includes('vehicle')) {
      return 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    }
    if (p.includes('advance')) {
      return 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800';
    }
    return 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800';
  };

  // Helper avatar bg color
  const getAvatarBg = (index: number) => {
    const colors = [
      'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
      'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
      'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
      'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
      'bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
      'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300',
      'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300',
      'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
    ];
    return colors[index % colors.length];
  };

  // Always derive KPIs from the live queue — never use mock card defaults.
  const livePending = activeTab === 'Pending' ? filteredItems : rawQueue;
  const pendingAmount = livePending.reduce((sum, item) => sum + (item.requestedPrincipal || 0), 0);
  const pendingCount = livePending.length;
  const approvedCount = livePending.length;
  const totalApprovedAmount = pendingAmount;
  const readyToDisburseAmount = pendingAmount;

  const tabCounts = {
    Pending: activeTab === 'Pending' ? filteredItems.length : (summary?.pendingCount ?? pendingCount),
    Disbursed: summary?.disbursedCount ?? 0,
    Failed: summary?.failedCount ?? 0,
    Cancelled: summary?.cancelledCount ?? 0,
  };

  return (
    <div
      className={
        embedded
          ? 'space-y-5 bg-white dark:bg-zinc-950'
          : 'space-y-5 p-6 bg-white dark:bg-zinc-950 min-h-screen'
      }
    >
      {!embedded && (
        <>
          {/* 1. Breadcrumb */}
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Home className="h-3.5 w-3.5 text-zinc-400" />
            <ChevronRight className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-600" />
            <span>Loans & Advances</span>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-300 dark:text-zinc-600" />
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">Disbursement Queue</span>
          </div>

          {/* 2. Heading and Subtitle */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              Loan Disbursement Queue
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
              Review approved loan applications and process disbursements to employees.
            </p>
          </div>
        </>
      )}

      {/* 3. Summary KPI Cards (4 cards matching screenshot) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Pending Disbursement */}
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <FileText className="h-6 w-6 stroke-[1.75]" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Pending Disbursement
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
              {pendingCount}
            </div>
          </div>
        </div>

        {/* Card 2: Approved for Disbursement */}
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary border border-primary/25 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6 stroke-[1.75]" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Approved for Disbursement
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
              {approvedCount}
            </div>
          </div>
        </div>

        {/* Card 3: Total Approved Amount */}
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <IndianRupee className="h-6 w-6 stroke-[1.75]" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Total Approved Amount
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
              ₹{totalApprovedAmount.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Card 4: Ready to Disburse */}
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Wallet className="h-6 w-6 stroke-[1.75]" />
          </div>
          <div>
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Ready to Disburse
            </div>
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
              ₹{readyToDisburseAmount.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Tabs & Header Actions Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-0">
        {/* Status Tabs */}
        <div className="flex items-center gap-6 text-sm font-medium">
          {(['Pending', 'Disbursed', 'Failed', 'Cancelled'] as StatusTab[]).map((tab) => {
            const count = tabCounts[tab];
            const label =
              tab === 'Pending'
                ? `Pending Disbursement (${count})`
                : `${tab} (${count})`;
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  setCurrentPage(1);
                  setSelectedIds([]);
                }}
                className={`pb-3 border-b-2 transition-colors relative cursor-pointer ${
                  isActive
                    ? 'border-primary text-primary font-semibold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center gap-2.5 pb-2 sm:pb-0">
          {/* Export Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export</span>
                <ChevronRight className="h-3 w-3 rotate-90" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="text-xs">
              <DropdownMenuItem onClick={() => handleExport('csv')}>
                Export to CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('pdf')}>
                Print / Save PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Bulk Disburse Button */}
          {activeTab === 'Pending' && (
            <Button
              size="sm"
              onClick={() => setBulkModalOpen(true)}
              disabled={selectedIds.length === 0}
              className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs px-3.5 shadow-2xs gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <IndianRupee className="h-3.5 w-3.5" />
              <span>Bulk Disburse {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}</span>
            </Button>
          )}
        </div>
      </div>

      {/* 5. Search and Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[280px] max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search by application ID, employee or policy..."
            className="pl-9 h-9 text-xs bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
          />
        </div>

        {/* Loan Type Filter */}
        <select
          value={loanTypeFilter}
          onChange={(e) => {
            setLoanTypeFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-hidden"
        >
          <option value="All">All Loan Types</option>
          <option value="Personal">Personal Loan</option>
          <option value="Education">Education Loan</option>
          <option value="Medical">Medical Loan</option>
          <option value="Relocation">Relocation Loan</option>
          <option value="Vehicle">Vehicle Loan</option>
          <option value="Salary Advance">Salary Advance</option>
          <option value="Emergency">Emergency Loan</option>
        </select>

        {/* Company Filter */}
        <select
          value={companyFilter}
          onChange={(e) => {
            setCompanyFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-hidden"
        >
          <option value="All">All Companies</option>
          <option value="Aetram Technologies">Aetram Technologies</option>
          <option value="Aetram Financial">Aetram Financial</option>
          <option value="Aetram Global">Aetram Global</option>
        </select>

        {/* Approval Status Filter */}
        <select
          value={approvalStatusFilter}
          onChange={(e) => {
            setApprovalStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="h-9 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 text-xs text-zinc-700 dark:text-zinc-300 focus:outline-hidden"
        >
          <option value="All">All Approval Status</option>
          <option value="Finance Approved">Finance Approved</option>
          <option value="Disbursed">Disbursed</option>
          <option value="Pending Verification">Pending Verification</option>
        </select>

        {/* Applied Date Filter */}
        <Input
          type="date"
          value={appliedDateFilter}
          onChange={(e) => {
            setAppliedDateFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="h-9 w-[155px] text-xs bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
        />

        {/* Reset Filter Button */}
        {(search || loanTypeFilter !== 'All' || companyFilter !== 'All' || approvalStatusFilter !== 'All' || appliedDateFilter) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetFilters}
            className="h-9 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 gap-1"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </Button>
        )}
      </div>

      {/* 6. Main Table View */}
      <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400 font-medium">
                <th className="py-3 px-4 w-10">
                  <Checkbox
                    checked={isAllPageSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all rows"
                    className="border-zinc-300 dark:border-zinc-600 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                  />
                </th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">Application ID</th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">Employee</th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">Policy</th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">Loan Amount</th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">Tenure</th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">Interest</th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">Approval Status</th>
                <th className="py-3 px-3 font-semibold text-zinc-600 dark:text-zinc-300">
                  {activeTab === 'Disbursed' ? 'Disbursed On' : activeTab === 'Cancelled' ? 'Cancelled On' : 'Approved On'}
                </th>
                <th className="py-3 px-4 text-right font-semibold text-zinc-600 dark:text-zinc-300">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/80">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-zinc-500">
                    <div className="flex items-center justify-center gap-2">
                      <Clock className="h-4 w-4 animate-spin text-emerald-600" />
                      <span>Loading disbursement queue...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-zinc-500">
                    No loan applications found in this queue.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, idx) => {
                  const itemId = item.loanPublicId || item.publicId;
                  const isChecked = selectedIds.includes(itemId);

                  return (
                    <tr
                      key={itemId}
                      className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4">
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={(checked) => handleSelectOne(itemId, !!checked)}
                          aria-label={`Select ${item.applicationId}`}
                          className="border-zinc-300 dark:border-zinc-600 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                        />
                      </td>

                      {/* Application ID */}
                      <td className="py-3.5 px-3 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        {item.applicationId || 'LA-2026-0018'}
                      </td>

                      {/* Employee with Avatar */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${getAvatarBg(
                              idx,
                            )}`}
                          >
                            {getInitials(item.employeeName)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {item.employeeName}
                            </div>
                            <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {item.employeeCode || 'EMP00145'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Policy Badge */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getPolicyBadgeStyle(
                            item.policyName || item.loanType,
                          )}`}
                        >
                          {item.policyName || item.loanType}
                        </span>
                      </td>

                      {/* Loan Amount */}
                      <td className="py-3.5 px-3 font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        ₹{(item.requestedPrincipal || 500000).toLocaleString('en-IN')}
                      </td>

                      {/* Tenure */}
                      <td className="py-3.5 px-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                        {item.tenureMonths || 24} Months
                      </td>

                      {/* Interest */}
                      <td className="py-3.5 px-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                        {item.interestRateAnnual !== undefined
                          ? `${item.interestRateAnnual.toFixed(2)}%`
                          : '10.00%'}{' '}
                        <span className="text-zinc-500">({item.interestMethod || 'Reducing'})</span>
                      </td>

                      {/* Approval Status Badge */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {activeTab === 'Disbursed' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Disbursed
                          </span>
                        ) : activeTab === 'Failed' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800">
                            Failed
                          </span>
                        ) : activeTab === 'Cancelled' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
                            Cancelled
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {item.approvalStatus || 'Finance Approved'}
                          </span>
                        )}
                      </td>

                      {/* Approved On / Disbursed On */}
                      <td className="py-3.5 px-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {activeTab === 'Disbursed'
                          ? item.disbursedOn || '18 Nov 2026'
                          : activeTab === 'Cancelled'
                          ? item.cancelledDate || '18 Nov 2026'
                          : item.approvedDate || '17 Nov 2026'}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {/* Eye: View details */}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDisburse(item)}
                            className="h-7 w-7 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            title="View Application Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>

                          {/* Rupee icon: Disburse (only if pending) */}
                          {activeTab === 'Pending' && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenDisburse(item)}
                              className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                              title="Process Disbursement"
                            >
                              <IndianRupee className="h-3.5 w-3.5" />
                            </Button>
                          )}

                          {/* Retry icon: Failed tab */}
                          {activeTab === 'Failed' && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => retryMutation.mutate(item.loanPublicId || item.publicId)}
                              className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
                              title="Retry Disbursement"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </Button>
                          )}

                          {/* More dropdown */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                              >
                                <MoreVertical className="h-3.5 w-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="text-xs">
                              <DropdownMenuItem onClick={() => handleOpenDisburse(item)}>
                                View Details & Audit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  navigator.clipboard.writeText(item.applicationId || '');
                                  notify.success(`Copied ${item.applicationId} to clipboard.`);
                                }}
                              >
                                Copy Application ID
                              </DropdownMenuItem>
                              {activeTab === 'Pending' && (
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedItem(item);
                                    setDrawerOpen(true);
                                  }}
                                  className="text-red-600"
                                >
                                  Cancel Request
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 7. Pagination Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 text-xs text-zinc-600 dark:text-zinc-400">
          <div>
            Showing{' '}
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            -{' '}
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {Math.min(currentPage * pageSize, totalCount)}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
              {totalCount}
            </span>{' '}
            applications
          </div>

          <div className="flex items-center gap-2">
            {/* Page Buttons */}
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-7 w-7 text-xs border-zinc-200 dark:border-zinc-700"
              >
                &lt;
              </Button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? 'default' : 'outline'}
                  size="icon"
                  onClick={() => setCurrentPage(page)}
                  className={`h-7 w-7 text-xs ${
                    currentPage === page
                      ? 'bg-primary hover:bg-primary/90 text-primary-foreground border-primary'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {page}
                </Button>
              ))}

              <Button
                variant="outline"
                size="icon"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-7 w-7 text-xs border-zinc-200 dark:border-zinc-700"
              >
                &gt;
              </Button>
            </div>

            {/* Page Size Selector */}
            <div className="flex items-center gap-1.5 ml-3">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-7 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs"
              >
                <option value={8}>8 per page</option>
                <option value={10}>10 per page</option>
                <option value={20}>20 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 8. Right-Side Disbursement Drawer */}
      <LoanDisbursementDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        item={selectedItem}
        onDisburse={(rec) => disburseMutation.mutateAsync(rec)}
        onCancelDisbursement={(loanPublicId, reason) =>
          cancelMutation.mutateAsync({ loanPublicId, reason })
        }
        loading={disburseMutation.isPending || cancelMutation.isPending}
      />

      {/* 9. Bulk Disburse Confirmation Modal */}
      {bulkModalOpen && (
        <div className="fixed inset-0 z-60 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl max-w-lg w-full p-6 shadow-2xl border border-zinc-200 dark:border-zinc-800 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <IndianRupee className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  Bulk Disburse Loans
                </h3>
                <p className="text-xs text-zinc-500">
                  You have selected {selectedIds.length} loan application(s) for disbursement.
                </p>
              </div>
            </div>

            <div className="bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-lg text-xs space-y-2 border border-zinc-200 dark:border-zinc-700">
              <div className="flex justify-between font-medium">
                <span className="text-zinc-500">Selected Count:</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">{selectedIds.length}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-zinc-500">Default Payment Mode:</span>
                <span>Bank Transfer (NEFT/RTGS)</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-zinc-500">Disbursement Effective Date:</span>
                <span>{new Date().toISOString().slice(0, 10)}</span>
              </div>
            </div>

            <p className="text-xs text-zinc-500">
              Each selected loan will be transitioned to <em>Disbursed</em>, amortization schedules activated, and payroll deductions linked to the next payroll run.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setBulkModalOpen(false)}
                disabled={bulkDisburseMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => bulkDisburseMutation.mutate(selectedIds)}
                disabled={bulkDisburseMutation.isPending}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              >
                {bulkDisburseMutation.isPending ? 'Processing Bulk...' : `Disburse ${selectedIds.length} Loans`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
