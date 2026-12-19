import { useState, useMemo, type FC } from 'react';
import { useSearchParams } from 'react-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Layers,
  IndianRupee,
  ArrowLeftRight,
  Coins,
  AlertTriangle,
  FileText,
  FileSpreadsheet,
  FileCode,
  Download,
  Eye,
  Trash2,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Home,
  Plus,
  Play,
  TrendingUp,
  PieChart,
  BarChart2,
  Building2,
  Globe,
  Award,
  Receipt,
  Percent,
  FileCheck2,
  Settings,
  Sparkles,
  ShieldCheck,
  ChevronDown,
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
import { notify } from '@/services/notification/toast.service';
import {
  companyLoanKeys,
  companyLoansApi,
  DEFAULT_LOAN_REPORTS_DASHBOARD,
  DEFAULT_STANDARD_REPORTS_CATALOGUE,
  DEFAULT_ANALYTICAL_REPORTS_CATALOGUE,
  DEFAULT_REGULATORY_REPORTS_CATALOGUE,
  DEFAULT_RECENT_REPORTS,
  DEFAULT_CUSTOM_REPORTS,
  type ReportCardMeta,
  type RecentReportItem,
  type CustomReportDefinition,
  type GenerateReportParams,
} from '@/services/hrms/companyLoans';

import { GenerateReportDrawer } from '../../components/drawers/GenerateReportDrawer';
import { ReportDetailsDrawer } from '../../components/drawers/ReportDetailsDrawer';

export interface LoanReportsPageProps {
  embedded?: boolean;
}

type ReportCategory = 'standard' | 'analytical' | 'regulatory' | 'custom';

export const LoanReportsPage: FC<LoanReportsPageProps> = ({ embedded = false }) => {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  // Category Tab
  const initialCategory = (searchParams.get('category') as ReportCategory) || 'standard';
  const [activeCategory, setActiveCategory] = useState<ReportCategory>(initialCategory);

  // Global Company Filter
  const [companyScope, setCompanyScope] = useState<string>('All Companies');

  // Search in Recent Reports
  const [recentSearch, setRecentSearch] = useState<string>('');

  // Analytical Filters
  const [analyticsYear, setAnalyticsYear] = useState<string>('FY 2025-26');
  const [analyticsDept, setAnalyticsDept] = useState<string>('All Departments');

  // Drawers State
  const [generateDrawerOpen, setGenerateDrawerOpen] = useState(false);
  const [selectedReportToGenerate, setSelectedReportToGenerate] = useState<ReportCardMeta | null>(null);

  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [selectedReportForDetails, setSelectedReportForDetails] = useState<RecentReportItem | null>(null);

  // Custom Report Builder State
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState('Management');
  const [customDataSource, setCustomDataSource] = useState('Loan Accounts');
  const [customGroupBy, setCustomGroupBy] = useState('Department');
  const [customSortBy, setCustomSortBy] = useState('Disbursed Amount');
  const [customFormat, setCustomFormat] = useState<'PDF' | 'Excel' | 'CSV'>('Excel');
  const [selectedColumns, setSelectedColumns] = useState<string[]>([
    'Loan ID',
    'Employee Name',
    'Department',
    'Disbursed Amount',
    'Outstanding Principal',
    'Status',
  ]);

  // Queries
  const { data: dashboard = DEFAULT_LOAN_REPORTS_DASHBOARD } = useQuery({
    queryKey: companyLoanKeys.reportsDashboard(companyScope),
    queryFn: () => companyLoansApi.reportsDashboard(companyScope),
    initialData: DEFAULT_LOAN_REPORTS_DASHBOARD,
  });

  const { data: recentReports = DEFAULT_RECENT_REPORTS } = useQuery({
    queryKey: companyLoanKeys.recentReports(),
    queryFn: () => companyLoansApi.recentReports(),
    initialData: DEFAULT_RECENT_REPORTS,
  });

  const { data: customReports = DEFAULT_CUSTOM_REPORTS } = useQuery({
    queryKey: companyLoanKeys.customReports(),
    queryFn: () => companyLoansApi.customReportDefinitions(),
    initialData: DEFAULT_CUSTOM_REPORTS,
  });

  // Mutations
  const generateMutation = useMutation({
    mutationFn: (params: GenerateReportParams) => companyLoansApi.generateReport(params),
    onSuccess: (newReport) => {
      notify.success(`${newReport.reportName} generated successfully.`);
      setGenerateDrawerOpen(false);
      qc.invalidateQueries({ queryKey: companyLoanKeys.recentReports() });
      triggerFileDownload(newReport);
    },
    onError: (err: any) => notify.error(err, 'Failed to generate report'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => companyLoansApi.deleteRecentReport(id),
    onSuccess: () => {
      notify.success('Report removed from recent history.');
      qc.invalidateQueries({ queryKey: companyLoanKeys.recentReports() });
    },
    onError: (err: any) => notify.error(err, 'Failed to delete report'),
  });

  const saveCustomMutation = useMutation({
    mutationFn: (def: CustomReportDefinition) => companyLoansApi.saveCustomReportDefinition(def),
    onSuccess: () => {
      notify.success('Custom report definition saved successfully.');
      qc.invalidateQueries({ queryKey: companyLoanKeys.customReports() });
      setCustomName('');
    },
    onError: (err: any) => notify.error(err, 'Failed to save custom report'),
  });

  const handleCategoryChange = (cat: ReportCategory) => {
    setActiveCategory(cat);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('category', cat);
      return next;
    });
  };

  const handleOpenGenerate = (report: ReportCardMeta) => {
    setSelectedReportToGenerate(report);
    setGenerateDrawerOpen(true);
  };

  const handleOpenDetails = (item: RecentReportItem) => {
    setSelectedReportForDetails(item);
    setDetailsDrawerOpen(true);
  };

  const formatCurrency = (val?: number | null) => {
    if (val === undefined || val === null) return '₹0';
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const triggerFileDownload = (report: RecentReportItem) => {
    const headers = ['Report ID', 'Report Name', 'Period', 'Generated Date', 'Status', 'Record Count'];
    const row = [report.id, report.reportName, report.period, report.generatedOn, report.status, report.recordCount];

    if (report.outputFormat === 'PDF') {
      // Create printable summary
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), row.join(',')].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', report.fileReference.replace('.pdf', '.csv'));
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify.info(`Downloaded metadata for ${report.reportName}. Use print for document output.`);
    } else {
      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), row.join(',')].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', report.fileReference);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      notify.success(`File ${report.fileReference} downloaded successfully.`);
    }
  };

  const filteredRecentReports = useMemo(() => {
    if (!recentSearch) return recentReports;
    const q = recentSearch.toLowerCase();
    return recentReports.filter(
      (r) =>
        r.reportName.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.period.toLowerCase().includes(q) ||
        r.generatedBy.toLowerCase().includes(q)
    );
  }, [recentReports, recentSearch]);

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'PDF':
        return <FileText className="h-4 w-4 text-rose-600" />;
      case 'Excel':
        return <FileSpreadsheet className="h-4 w-4 text-emerald-600" />;
      case 'CSV':
        return <FileCode className="h-4 w-4 text-blue-600" />;
      default:
        return <FileText className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getRecentStatusBadge = (status: string) => {
    switch (status) {
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CheckCircle2 className="h-3 w-3" /> Completed
          </span>
        );
      case 'Processing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-400">
            <div className="h-2 w-2 rounded-full bg-sky-500 animate-ping" /> Processing
          </span>
        );
      case 'Queued':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200">
            <Clock className="h-3 w-3" /> Queued
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  const handleSaveCustomReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) {
      notify.error('Please enter a custom report name.');
      return;
    }

    saveCustomMutation.mutate({
      id: `cust-${Date.now()}`,
      name: customName.trim(),
      category: customCategory,
      dataSource: customDataSource,
      columns: selectedColumns,
      filters: { company: companyScope },
      groupBy: customGroupBy,
      sortBy: customSortBy,
      outputFormat: customFormat,
      createdAt: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    });
  };

  const toggleColumn = (col: string) => {
    setSelectedColumns((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Top Breadcrumb */}
      {!embedded && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Home className="h-3.5 w-3.5 text-muted-foreground" />
          <span>›</span>
          <span className="hover:text-foreground cursor-pointer">Loans & Advances</span>
          <span>›</span>
          <span className="text-foreground font-medium">Reports</span>
        </div>
      )}

      {/* 2. Page Header */}
      {!embedded && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Loan Reports</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Generate, schedule and audit company loans, disbursements, payroll recoveries and regulatory compliance reports.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs text-muted-foreground font-medium">Company Scope:</span>
            <select
              value={companyScope}
              onChange={(e) => setCompanyScope(e.target.value)}
              className="h-9 appearance-none rounded-lg border border-input bg-card px-3 pr-8 text-xs font-medium shadow-xs focus:outline-hidden"
            >
              <option value="All Companies">All Companies</option>
              <option value="Aetram Corp">Aetram Corp</option>
              <option value="Aetram Technologies">Aetram Technologies</option>
              <option value="Aetram Financials">Aetram Financials</option>
            </select>
          </div>
        </div>
      )}

      {/* 3. Five KPI Summary Cards */}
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

        {/* Card 5: Overdue Loans */}
        <div className="flex items-center gap-3.5 rounded-xl border bg-card p-4 shadow-xs">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/40">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Overdue Loans</p>
            <p className="text-2xl font-bold text-rose-600 mt-0.5">{dashboard.overdueLoans}</p>
          </div>
        </div>
      </div>

      {/* 4. Four Report Category Horizontal Tabs */}
      <div className="flex border-b gap-6 overflow-x-auto [scrollbar-width:none]">
        <button
          type="button"
          onClick={() => handleCategoryChange('standard')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeCategory === 'standard'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Standard Reports
        </button>
        <button
          type="button"
          onClick={() => handleCategoryChange('analytical')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeCategory === 'analytical'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Analytical Reports
        </button>
        <button
          type="button"
          onClick={() => handleCategoryChange('regulatory')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeCategory === 'regulatory'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Regulatory Reports
        </button>
        <button
          type="button"
          onClick={() => handleCategoryChange('custom')}
          className={`py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            activeCategory === 'custom'
              ? 'border-primary text-primary font-semibold'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Custom Reports
        </button>
      </div>

      {/* ========================================================= */}
      {/* 1. STANDARD REPORTS TAB                                   */}
      {/* ========================================================= */}
      {activeCategory === 'standard' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEFAULT_STANDARD_REPORTS_CATALOGUE.map((report) => (
            <div
              key={report.id}
              className="p-5 rounded-xl border bg-card shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-foreground">{report.name}</h3>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      Standard
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {report.description}
                  </p>
                </div>
              </div>

              {/* Sample Fields Pills */}
              <div className="pt-2 border-t">
                <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block mb-1.5">
                  Report Scope:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {report.fields.slice(0, 5).map((f, idx) => (
                    <span
                      key={idx}
                      className="inline-block px-2 py-0.5 rounded text-[11px] bg-muted/60 text-muted-foreground border"
                    >
                      {f}
                    </span>
                  ))}
                  {report.fields.length > 5 && (
                    <span className="inline-block px-2 py-0.5 rounded text-[11px] bg-muted/40 text-muted-foreground">
                      +{report.fields.length - 5} more
                    </span>
                  )}
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-1 flex items-center justify-end">
                <Button
                  onClick={() => handleOpenGenerate(report)}
                  className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-8 px-4"
                >
                  <Download className="h-3.5 w-3.5" />
                  Generate Report
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. ANALYTICAL REPORTS TAB                                 */}
      {/* ========================================================= */}
      {activeCategory === 'analytical' && (
        <div className="space-y-6">
          {/* Analytics Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border bg-card shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-emerald-600" /> Filter Portfolio:
              </span>
              <select
                value={analyticsYear}
                onChange={(e) => setAnalyticsYear(e.target.value)}
                className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs font-medium focus:outline-hidden"
              >
                <option value="FY 2025-26">FY 2025-26</option>
                <option value="FY 2024-25">FY 2024-25</option>
                <option value="All Time">All Time</option>
              </select>

              <select
                value={analyticsDept}
                onChange={(e) => setAnalyticsDept(e.target.value)}
                className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs font-medium focus:outline-hidden"
              >
                <option value="All Departments">All Departments</option>
                <option value="Technology">Technology</option>
                <option value="Operations">Operations</option>
                <option value="Human Resources">Human Resources</option>
                <option value="Finance">Finance</option>
              </select>
            </div>

            <span className="text-xs text-muted-foreground">
              Real-time portfolio intelligence from general ledger
            </span>
          </div>

          {/* 3 Visual Analytics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Outstanding by Department */}
            <div className="p-4 rounded-xl border bg-card shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-blue-600" />
                  Department Exposure
                </h4>
                <span className="text-[10px] text-muted-foreground">245 active</span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Technology (38%)</span>
                    <span className="font-semibold text-foreground">₹28,00,500</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: '38%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Operations (26%)</span>
                    <span className="font-semibold text-foreground">₹19,16,100</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full" style={{ width: '26%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Finance (18%)</span>
                    <span className="font-semibold text-foreground">₹13,26,550</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-pink-500 rounded-full" style={{ width: '18%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-muted-foreground">Other Functions (18%)</span>
                    <span className="font-semibold text-foreground">₹13,26,600</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-teal-500 rounded-full" style={{ width: '18%' }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Monthly Recovery Efficiency */}
            <div className="p-4 rounded-xl border bg-card shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <BarChart2 className="h-3.5 w-3.5 text-emerald-600" />
                  Recovery Efficiency Trend
                </h4>
                <span className="text-[10px] font-semibold text-emerald-600">99.8% Avg</span>
              </div>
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
                <div className="flex justify-between pt-1 text-[11px] text-muted-foreground">
                  <span>Target Fulfillment</span>
                  <span className="font-bold text-emerald-600">On Track</span>
                </div>
              </div>
            </div>

            {/* Card 3: Capital Deployment */}
            <div className="p-4 rounded-xl border bg-card shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <PieChart className="h-3.5 w-3.5 text-purple-600" />
                  Portfolio Capital Allocation
                </h4>
                <span className="text-[10px] text-muted-foreground">₹4.28 Cr Disbursed</span>
              </div>
              <div className="space-y-3 text-xs pt-1">
                <div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Total Disbursed:</span>
                    <span className="font-semibold text-foreground">₹4,28,50,000</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-purple-600 rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Recovered Capital:</span>
                    <span className="font-semibold text-emerald-600">₹3,54,80,250 (82.8%)</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full mt-1 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '82.8%' }} />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  ₹73.69L active principal capital at risk across 245 open accounts.
                </p>
              </div>
            </div>
          </div>

          {/* Analytical Report Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DEFAULT_ANALYTICAL_REPORTS_CATALOGUE.map((report) => (
              <div
                key={report.id}
                className="p-5 rounded-xl border bg-card shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 border border-purple-200 dark:border-purple-800 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-foreground">{report.name}</h3>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300">
                        Analytical
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {report.description}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t flex flex-wrap gap-1.5">
                  {report.fields.map((f, idx) => (
                    <span
                      key={idx}
                      className="inline-block px-2 py-0.5 rounded text-[11px] bg-muted/60 text-muted-foreground border"
                    >
                      {f}
                    </span>
                  ))}
                </div>

                <div className="pt-1 flex items-center justify-end">
                  <Button
                    onClick={() => handleOpenGenerate(report)}
                    className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-8 px-4"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Generate Report
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. REGULATORY REPORTS TAB                                 */}
      {/* ========================================================= */}
      {activeCategory === 'regulatory' && (
        <div className="space-y-6">
          {/* Statutory Compliance Notice Banner */}
          <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-900/40 bg-sky-50/50 dark:bg-sky-950/20 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-sm">Regulatory Compliance Reporting Architecture</p>
              <p className="text-muted-foreground leading-relaxed">
                These reporting templates generate audited disclosures, country registers and perquisite valuation schedules (Section 17(2) / Form 12BA) based on authoritative company loan data and jurisdiction rules. 
                They operate as read-only reporting engines and strictly protect existing India TDS V1, Global Tax and Payroll calculations from modification.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DEFAULT_REGULATORY_REPORTS_CATALOGUE.map((report) => (
              <div
                key={report.id}
                className="p-5 rounded-xl border bg-card shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-10 w-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-sm text-foreground">{report.name}</h3>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                        Regulatory
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {report.description}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t flex flex-wrap gap-1.5">
                  {report.fields.map((f, idx) => (
                    <span
                      key={idx}
                      className="inline-block px-2 py-0.5 rounded text-[11px] bg-muted/60 text-muted-foreground border"
                    >
                      {f}
                    </span>
                  ))}
                </div>

                <div className="pt-1 flex items-center justify-end">
                  <Button
                    onClick={() => handleOpenGenerate(report)}
                    className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-8 px-4"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Generate Report
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. CUSTOM REPORTS TAB                                     */}
      {/* ========================================================= */}
      {activeCategory === 'custom' && (
        <div className="space-y-6">
          {/* Custom Report Builder Card */}
          <div className="p-6 rounded-xl border bg-card shadow-xs space-y-5">
            <div className="flex items-start justify-between border-b pb-4">
              <div>
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  Custom Loan Report Builder
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure custom reporting views using approved dataset columns, grouping and filters.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveCustomReport} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Report Name *</label>
                  <Input
                    placeholder="e.g. High Value Q3 Loans"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Category</label>
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                  >
                    <option value="Management">Management</option>
                    <option value="Departmental">Departmental</option>
                    <option value="Finance & Audit">Finance & Audit</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Data Source *</label>
                  <select
                    value={customDataSource}
                    onChange={(e) => setCustomDataSource(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                  >
                    <option value="Loan Accounts">Loan Accounts (Active / Closed)</option>
                    <option value="Disbursements">Disbursements & Banking</option>
                    <option value="Recovery Transactions">Recovery Transactions</option>
                    <option value="Loan Ledger">Authoritative Loan Ledger</option>
                    <option value="Reconciliation">Payroll Reconciliation</option>
                    <option value="Repayment Schedules">Repayment Schedules</option>
                  </select>
                </div>
              </div>

              {/* Columns Selector */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-semibold text-foreground">
                  Select Columns to Include:
                </label>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[
                    'Loan ID',
                    'Employee Name',
                    'Employee Code',
                    'Department',
                    'Policy',
                    'Disbursed Amount',
                    'Outstanding Principal',
                    'Interest Recovered',
                    'Next EMI',
                    'Next Due Date',
                    'Remaining Tenure',
                    'Status',
                  ].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleColumn(col)}
                      className={`px-3 py-1 rounded-lg border text-xs font-medium transition-colors ${
                        selectedColumns.includes(col)
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-muted/30 text-muted-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {selectedColumns.includes(col) ? '✓ ' : '+ '}
                      {col}
                    </button>
                  ))}
                </div>
              </div>

              {/* Group By & Sort By */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Group By</label>
                  <select
                    value={customGroupBy}
                    onChange={(e) => setCustomGroupBy(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                  >
                    <option value="None">None (Flat Records)</option>
                    <option value="Department">Department</option>
                    <option value="Policy">Loan Policy</option>
                    <option value="Status">Loan Status</option>
                    <option value="Company">Company</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Sort By</label>
                  <select
                    value={customSortBy}
                    onChange={(e) => setCustomSortBy(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                  >
                    <option value="Disbursed Amount">Disbursed Amount (High to Low)</option>
                    <option value="Outstanding Principal">Outstanding Principal</option>
                    <option value="Employee Name">Employee Name (A-Z)</option>
                    <option value="Loan ID">Loan ID (Ascending)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Default Output Format</label>
                  <select
                    value={customFormat}
                    onChange={(e) => setCustomFormat(e.target.value as any)}
                    className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                  >
                    <option value="Excel">Excel Spreadsheet (.xlsx)</option>
                    <option value="PDF">PDF Executive Document</option>
                    <option value="CSV">CSV Data File</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <Button
                  type="submit"
                  disabled={saveCustomMutation.isPending}
                  className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-9 px-5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save Configuration
                </Button>
              </div>
            </form>
          </div>

          {/* Saved Custom Reports */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Saved Custom Reports ({customReports.length})
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customReports.map((c) => (
                <div key={c.id} className="p-4 rounded-xl border bg-card shadow-xs flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground">{c.name}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {c.category}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Source: <span className="font-medium text-foreground">{c.dataSource}</span> • Format:{' '}
                      <span className="font-medium text-foreground">{c.outputFormat}</span> • Created {c.createdAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        handleOpenGenerate({
                          id: c.id,
                          name: c.name,
                          description: `Custom report from ${c.dataSource} grouped by ${c.groupBy}.`,
                          category: 'custom',
                          iconName: 'Sparkles',
                          fields: c.columns,
                        })
                      }
                      className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs h-8 px-3"
                    >
                      <Play className="h-3 w-3" /> Run
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. RECENT REPORTS TABLE (Always Visible at Bottom)        */}
      {/* ========================================================= */}
      <div className="space-y-3 pt-6 border-t">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold text-foreground">Recent Reports</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted font-semibold text-muted-foreground">
              {recentReports.length}
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search recent reports..."
              value={recentSearch}
              onChange={(e) => setRecentSearch(e.target.value)}
              className="pl-8 text-xs h-9 bg-card"
            />
          </div>
        </div>

        <div className="rounded-xl border bg-card shadow-xs overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 text-center">Fmt</TableHead>
                <TableHead className="text-xs font-semibold text-foreground">Report Name</TableHead>
                <TableHead className="text-xs font-semibold text-foreground">Period</TableHead>
                <TableHead className="text-xs font-semibold text-foreground">Generated On</TableHead>
                <TableHead className="text-xs font-semibold text-foreground">Generated By</TableHead>
                <TableHead className="text-xs font-semibold text-foreground">Status</TableHead>
                <TableHead className="text-xs font-semibold text-foreground text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRecentReports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-xs text-muted-foreground">
                    No recent reports found. Click "Generate Report" above to generate a new report.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRecentReports.map((row) => (
                  <TableRow key={row.id} className="hover:bg-muted/20 text-xs">
                    <TableCell className="text-center">{getFormatIcon(row.outputFormat)}</TableCell>

                    <TableCell>
                      <div>
                        <span className="font-semibold text-foreground">{row.reportName}</span>
                        <span className="block text-[11px] text-muted-foreground font-mono">{row.id}</span>
                      </div>
                    </TableCell>

                    <TableCell className="text-muted-foreground font-medium">{row.period}</TableCell>

                    <TableCell className="text-muted-foreground">{row.generatedOn}</TableCell>

                    <TableCell className="font-medium text-foreground">{row.generatedBy}</TableCell>

                    <TableCell>{getRecentStatusBadge(row.status)}</TableCell>

                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDetails(row)}
                          className="h-7 w-7 p-0"
                          title="View Details"
                        >
                          <Eye className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => triggerFileDownload(row)}
                          className="h-7 w-7 p-0"
                          title="Download Report"
                        >
                          <Download className="h-3.5 w-3.5 text-emerald-600 hover:text-emerald-700" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteMutation.mutate(row.id)}
                          disabled={deleteMutation.isPending}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-600"
                          title="Delete from Recent"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* 6. Connected Drawers */}
      {/* Drawer 1: Generate Report Drawer */}
      <GenerateReportDrawer
        open={generateDrawerOpen}
        onOpenChange={setGenerateDrawerOpen}
        report={selectedReportToGenerate}
        generating={generateMutation.isPending}
        onGenerate={async (params) => {
          await generateMutation.mutateAsync(params);
        }}
      />

      {/* Drawer 2: Report Details Drawer */}
      <ReportDetailsDrawer
        open={detailsDrawerOpen}
        onOpenChange={setDetailsDrawerOpen}
        report={selectedReportForDetails}
        onDownload={(item) => triggerFileDownload(item)}
      />
    </div>
  );
};

export default LoanReportsPage;
