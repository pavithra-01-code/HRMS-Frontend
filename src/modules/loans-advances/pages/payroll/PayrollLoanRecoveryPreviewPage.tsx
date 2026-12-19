import { useState, useMemo, useEffect, type FC } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Users,
  IndianRupee,
  Coins,
  Search,
  RotateCcw,
  Play,
  Calendar,
  Eye,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Home,
  FileCheck,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { notify } from '@/services/notification/toast.service';
import {
  companyLoanKeys,
  companyLoansApi,
  type PayrollRecoveryItem,
  DEFAULT_PAYROLL_PERIODS,
  DEFAULT_RECOVERY_SUMMARY,
} from '@/services/hrms/companyLoans';
import { LoanRecoveryDetailsDrawer } from '../../components/drawers/LoanRecoveryDetailsDrawer';

type TabKey = 'preview' | 'exceptions' | 'deferred' | 'completed';

export interface PayrollLoanRecoveryPreviewPageProps {
  embedded?: boolean;
}

export const PayrollLoanRecoveryPreviewPage: FC<PayrollLoanRecoveryPreviewPageProps> = ({
  embedded = false,
}) => {
  const qc = useQueryClient();

  // Selected period
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');

  // Active Tab
  const [activeTab, setActiveTab] = useState<TabKey>('preview');

  // Search & Filters
  const [search, setSearch] = useState('');
  const [loanTypeFilter, setLoanTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Selected rows
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<PayrollRecoveryItem | null>(null);

  // Process confirmation modal
  const [processModalOpen, setProcessModalOpen] = useState(false);

  // Queries
  const { data: periods = DEFAULT_PAYROLL_PERIODS } = useQuery({
    queryKey: companyLoanKeys.recoveryPeriods(),
    queryFn: companyLoansApi.recoveryPeriods,
  });

  useEffect(() => {
    if (selectedPeriod) return;
    const current = periods.find((p) => p.isCurrent)?.name ?? periods[0]?.name;
    if (current) setSelectedPeriod(current);
  }, [periods, selectedPeriod]);

  const { data: summary = DEFAULT_RECOVERY_SUMMARY, refetch: refetchSummary } = useQuery({
    queryKey: companyLoanKeys.recoverySummary(selectedPeriod),
    queryFn: () => companyLoansApi.recoverySummary(selectedPeriod),
    enabled: Boolean(selectedPeriod),
  });

  const {
    data: itemsData,
    isLoading,
    refetch: refetchItems,
  } = useQuery({
    queryKey: companyLoanKeys.recoveryItems({
      period: selectedPeriod,
      tab: activeTab,
      loanType: loanTypeFilter,
      status: statusFilter,
      search,
    }),
    queryFn: () =>
      companyLoansApi.recoveryItems({
        period: selectedPeriod,
        tab: activeTab,
        loanType: loanTypeFilter,
        status: statusFilter,
        search,
      }),
    enabled: Boolean(selectedPeriod),
  });

  // Mutations
  const recalculateMutation = useMutation({
    mutationFn: () => companyLoansApi.recalculateRecovery(selectedPeriod),
    onSuccess: () => {
      notify.success(`Loan recovery preview recalculated for ${selectedPeriod}`);
      refetchSummary();
      refetchItems();
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to recalculate recoveries'),
  });

  const processMutation = useMutation({
    mutationFn: () => companyLoansApi.processRecovery(selectedPeriod),
    onSuccess: (res) => {
      notify.success(
        res?.message ||
          `LOAN_EMI mapped into employee payroll setups for ${selectedPeriod}`,
      );
      setProcessModalOpen(false);
      refetchSummary();
      refetchItems();
      qc.invalidateQueries({ queryKey: companyLoanKeys.all });
    },
    onError: (err: any) => notify.error(err, 'Failed to process recoveries'),
  });

  // Filtered and paginated list
  const allItems = itemsData?.items || [];
  const totalCount = itemsData?.totalCount || allItems.length;

  const totalPages = Math.max(1, Math.ceil(allItems.length / pageSize));
  const currentPageItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return allItems.slice(start, start + pageSize);
  }, [allItems, page, pageSize]);

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(currentPageItems.map((i) => i.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const isAllSelected =
    currentPageItems.length > 0 &&
    currentPageItems.every((item) => selectedIds.includes(item.id));

  // Open item drawer
  const handleOpenDrawer = (item: PayrollRecoveryItem) => {
    setSelectedItem(item);
    setDrawerOpen(true);
  };

  // Policy badge coloring
  const getPolicyBadge = (policyName: string) => {
    const p = policyName.toLowerCase();
    if (p.includes('personal')) {
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300';
    }
    if (p.includes('education')) {
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300';
    }
    if (p.includes('medical')) {
      return 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950 dark:text-pink-300';
    }
    if (p.includes('relocation')) {
      return 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950 dark:text-teal-300';
    }
    if (p.includes('vehicle')) {
      return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300';
    }
    if (p.includes('salary')) {
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300';
    }
    if (p.includes('emergency')) {
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300';
    }
    return 'bg-zinc-100 text-zinc-800 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-200';
  };

  // Status badge coloring
  const getStatusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('to recover')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300';
    }
    if (s.includes('partial')) {
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300';
    }
    if (s.includes('deferred')) {
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300';
    }
    if (s.includes('blocked') || s.includes('failed')) {
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300';
    }
    return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300';
  };

  // Initial generator for avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  // Avatar color generator
  const getAvatarColor = (name: string) => {
    const colors = [
      'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
      'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
      'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
      'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
      'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    ];
    let sum = 0;
    for (let i = 0; i < name.length; i++) {
      sum += name.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  return (
    <div className="space-y-6">
      {/* 1. Breadcrumb */}
      {!embedded && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Home className="h-3.5 w-3.5" />
          <span>›</span>
          <span>Loans & Advances</span>
          <span>›</span>
          <span className="text-foreground font-medium">Payroll Recovery Preview</span>
        </div>
      )}

      {/* 2. Page Header */}
      {!embedded && (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Payroll Recovery Preview
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Preview loan EMI recoveries for the selected payroll period before processing the payroll.
          </p>
        </div>
      )}

      {/* 3. Four Dashboard Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Payroll Period */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/40">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground">Payroll Period</p>
            <div className="mt-0.5 relative inline-block">
              <select
                value={selectedPeriod}
                onChange={(e) => {
                  setSelectedPeriod(e.target.value);
                  setPage(1);
                }}
                className="appearance-none font-bold text-lg text-foreground bg-transparent pr-6 cursor-pointer focus:outline-hidden"
              >
                {periods.map((p) => (
                  <option key={p.id} value={p.name} className="bg-background text-foreground text-sm font-normal">
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-4 w-4 text-muted-foreground absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Card 2: Employees with Recovery */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/40">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Employees with Recovery</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              {summary.employeesWithRecovery}
            </p>
          </div>
        </div>

        {/* Card 3: Total Recovery (EMI) */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 border border-cyan-100 dark:border-cyan-900/40">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Recovery (EMI)</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              ₹{summary.totalRecovery.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Card 4: Total Outstanding */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/40">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Total Outstanding</p>
            <p className="text-2xl font-bold text-foreground mt-0.5">
              ₹{summary.totalOutstanding.toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* 4. Horizontal Underline Tabs Row & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b gap-3 pb-0">
        <div className="flex items-center gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => {
              setActiveTab('preview');
              setPage(1);
            }}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'preview'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Recovery Preview ({summary.previewCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('exceptions');
              setPage(1);
            }}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'exceptions'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Exceptions ({summary.exceptionsCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('deferred');
              setPage(1);
            }}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'deferred'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Deferred ({summary.deferredCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('completed');
              setPage(1);
            }}
            className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'completed'
                ? 'border-primary text-primary font-semibold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Completed ({summary.completedCount})
          </button>
        </div>

        {/* Action Buttons: Recalculate & Process Recovery */}
        <div className="flex items-center gap-2.5 pb-2 sm:pb-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => recalculateMutation.mutate()}
            disabled={recalculateMutation.isPending}
            className="gap-1.5 text-xs h-9 border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 font-medium"
          >
            <RotateCcw className={`h-3.5 w-3.5 ${recalculateMutation.isPending ? 'animate-spin' : ''}`} />
            Recalculate
          </Button>
          <Button
            size="sm"
            onClick={() => setProcessModalOpen(true)}
            disabled={processMutation.isPending}
            className="gap-1.5 text-xs h-9 bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Process Recovery
          </Button>
        </div>
      </div>

      {/* 5. Filters and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by employee, loan ID or policy..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Loan Types Filter */}
          <select
            value={loanTypeFilter}
            onChange={(e) => {
              setLoanTypeFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-3 text-xs focus:outline-hidden"
          >
            <option value="all">All Loan Types</option>
            <option value="Personal Loan">Personal Loan</option>
            <option value="Education Loan">Education Loan</option>
            <option value="Medical Loan">Medical Loan</option>
            <option value="Relocation Loan">Relocation Loan</option>
            <option value="Vehicle Loan">Vehicle Loan</option>
            <option value="Salary Advance">Salary Advance</option>
            <option value="Emergency Loan">Emergency Loan</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border border-input bg-background px-3 text-xs focus:outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="To Recover">To Recover</option>
            <option value="Partial Recovery">Partial Recovery</option>
            <option value="Deferred">Deferred</option>
            <option value="Blocked">Blocked</option>
            <option value="Completed">Completed</option>
          </select>

          {/* Payroll Period Badge / Selector */}
          <div className="inline-flex items-center gap-1.5 h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground">
            <span className="text-muted-foreground">Payroll Period:</span>
            <span className="font-semibold">{selectedPeriod}</span>
            <Calendar className="h-3.5 w-3.5 ml-0.5 text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* 6. Employee Recovery Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40 text-xs">
              <TableHead className="w-10 pl-4">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
              </TableHead>
              <TableHead className="font-semibold">Employee</TableHead>
              <TableHead className="font-semibold">Emp Code</TableHead>
              <TableHead className="font-semibold">Loan ID</TableHead>
              <TableHead className="font-semibold">Policy</TableHead>
              <TableHead className="font-semibold text-right">EMI (Recovery)</TableHead>
              <TableHead className="font-semibold text-right">Outstanding</TableHead>
              <TableHead className="font-semibold text-center">Recovery Status</TableHead>
              <TableHead className="w-20 text-center font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-xs text-muted-foreground">
                  <div className="flex items-center justify-center gap-2">
                    <RotateCcw className="h-4 w-4 animate-spin text-emerald-600" />
                    Loading loan recoveries...
                  </div>
                </TableCell>
              </TableRow>
            ) : currentPageItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-xs text-muted-foreground">
                  No loan recoveries found matching the current criteria.
                </TableCell>
              </TableRow>
            ) : (
              currentPageItems.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                return (
                  <TableRow
                    key={item.id}
                    className={`text-xs hover:bg-muted/30 transition-colors ${
                      isSelected ? 'bg-primary/10' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <TableCell className="pl-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => handleSelectRow(item.id, e.target.checked)}
                        className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                      />
                    </TableCell>

                    {/* Employee with Avatar */}
                    <TableCell>
                      <div
                        className="flex items-center gap-2.5 cursor-pointer"
                        onClick={() => handleOpenDrawer(item)}
                      >
                        <div
                          className={`h-7 w-7 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${getAvatarColor(
                            item.employeeName,
                          )}`}
                        >
                          {getInitials(item.employeeName)}
                        </div>
                        <span className="font-semibold text-foreground hover:text-primary">
                          {item.employeeName}
                        </span>
                      </div>
                    </TableCell>

                    {/* Emp Code */}
                    <TableCell className="font-mono text-muted-foreground">
                      {item.employeeCode}
                    </TableCell>

                    {/* Loan ID */}
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => handleOpenDrawer(item)}
                        className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
                      >
                        {item.loanId}
                      </button>
                    </TableCell>

                    {/* Policy Pill */}
                    <TableCell>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getPolicyBadge(
                          item.policyName,
                        )}`}
                      >
                        {item.policyName}
                      </span>
                    </TableCell>

                    {/* EMI (Recovery) */}
                    <TableCell className="text-right font-medium text-foreground">
                      ₹{item.monthlyEmi.toLocaleString('en-IN')}
                    </TableCell>

                    {/* Outstanding */}
                    <TableCell className="text-right font-medium text-muted-foreground">
                      ₹{item.outstandingBalance.toLocaleString('en-IN')}
                    </TableCell>

                    {/* Recovery Status Pill */}
                    <TableCell className="text-center">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${getStatusBadge(
                          item.recoveryStatus,
                        )}`}
                      >
                        {item.recoveryStatus}
                      </span>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDrawer(item)}
                          title="View Details"
                          className="h-7 w-7 text-muted-foreground hover:text-primary"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground">
                              <MoreVertical className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="text-xs">
                            <DropdownMenuItem onClick={() => handleOpenDrawer(item)}>
                              View Recovery Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedItem(item);
                                setDrawerOpen(true);
                              }}
                            >
                              View Repayment Schedule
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
        <div className="flex flex-col sm:flex-row items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground gap-3">
          <div>
            Showing{' '}
            <span className="font-medium text-foreground">
              {allItems.length === 0 ? 0 : (page - 1) * pageSize + 1}
            </span>{' '}
            -{' '}
            <span className="font-medium text-foreground">
              {Math.min(page * pageSize, allItems.length)}
            </span>{' '}
            of <span className="font-medium text-foreground">{totalCount}</span> recoveries
          </div>

          <div className="flex items-center gap-4">
            {/* Page number buttons */}
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="h-8 w-8 rounded border-gray-300 dark:border-zinc-700"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <Button
                  key={pageNum}
                  variant={pageNum === page ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPage(pageNum)}
                  className={`h-8 w-8 p-0 rounded font-semibold text-xs ${
                    pageNum === page
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                      : 'border-gray-300 dark:border-zinc-700 text-foreground'
                  }`}
                >
                  {pageNum}
                </Button>
              ))}

              <Button
                variant="outline"
                size="icon"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="h-8 w-8 rounded border-gray-300 dark:border-zinc-700"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            {/* Page size dropdown */}
            <div className="flex items-center gap-2">
              <span>Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-8 rounded border border-input bg-background px-2 text-xs focus:outline-hidden"
              >
                <option value={8}>8 per page</option>
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 8. Right-Side Drawer (Main table remains visible behind) */}
      <LoanRecoveryDetailsDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        item={selectedItem}
        selectedPeriod={selectedPeriod}
      />

      {/* 9. Confirmation Modal for Process Recovery */}
      <Dialog open={processModalOpen} onOpenChange={setProcessModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-zinc-900 dark:text-zinc-100">
              <FileCheck className="h-5 w-5 text-emerald-600" />
              Confirm Loan Recovery Processing
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-600 dark:text-zinc-400 pt-2 space-y-2">
              <p>
                Map scheduled loan EMI into employee payroll setups (LOAN_EMI) for{' '}
                <strong className="text-zinc-900 dark:text-zinc-100">{selectedPeriod}</strong>?
              </p>
              <div className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Eligible Recoveries:</span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{summary.employeesWithRecovery}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Scheduled EMI:</span>
                  <span className="font-bold text-emerald-600">₹{summary.totalRecovery.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <p className="text-[11px] text-zinc-500">
                This writes LOAN_EMI onto each employee&apos;s Global Payroll setup so it appears when assigning
                salary structure. Payroll run will not double-deduct; ledger balances update when the run is locked.
              </p>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setProcessModalOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => processMutation.mutate()}
              disabled={processMutation.isPending}
              className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-medium"
            >
              {processMutation.isPending ? 'Processing...' : 'Confirm & Process'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PayrollLoanRecoveryPreviewPage;
