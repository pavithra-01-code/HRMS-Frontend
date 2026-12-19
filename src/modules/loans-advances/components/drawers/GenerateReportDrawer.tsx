import { useState, useEffect, useMemo, type FC } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FileText,
  FileSpreadsheet,
  FileCode,
  Calendar,
  Building2,
  Users,
  Search,
  Check,
  Download,
  Filter,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react';
import type { ReportCardMeta, GenerateReportParams } from '@/services/hrms/companyLoans';

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

type ReportPeriodOption = { value: string; label: string };

/** Build Report Period options from "today" so years stay current (e.g. 2026 / 2027). */
function buildReportPeriodOptions(now = new Date()): ReportPeriodOption[] {
  const year = now.getFullYear();
  const monthIndex = now.getMonth(); // 0-11
  const options: ReportPeriodOption[] = [];

  for (let offset = 0; offset < 3; offset++) {
    const d = new Date(year, monthIndex - offset, 1);
    const label = `${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}`;
    options.push({
      value: label,
      label: offset === 0 ? `${label} (Current Month)` : label,
    });
  }

  // Indian FY Apr–Mar
  const fyStartYear = monthIndex >= 3 ? year : year - 1;
  const fyLabel = `FY ${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`;
  const prevFyStart = fyStartYear - 1;
  const prevFyLabel = `FY ${prevFyStart}-${String(prevFyStart + 1).slice(-2)}`;

  // Calendar quarter within FY (Q1=Apr-Jun … Q4=Jan-Mar)
  const fyMonth = (monthIndex + 9) % 12; // Apr=0 … Mar=11
  const fyQuarter = Math.floor(fyMonth / 3) + 1;
  if (fyQuarter >= 2) {
    options.push({
      value: `Q${fyQuarter} ${fyLabel}`,
      label: `Q${fyQuarter} ${fyLabel}`,
    });
  }
  if (fyQuarter >= 3) {
    options.push({
      value: `Q${fyQuarter - 1} ${fyLabel}`,
      label: `Q${fyQuarter - 1} ${fyLabel}`,
    });
  } else if (fyQuarter === 1) {
    options.push({ value: `Q4 ${prevFyLabel}`, label: `Q4 ${prevFyLabel}` });
    options.push({ value: `Q3 ${prevFyLabel}`, label: `Q3 ${prevFyLabel}` });
  } else {
    options.push({ value: `Q1 ${fyLabel}`, label: `Q1 ${fyLabel}` });
    options.push({ value: `Q4 ${prevFyLabel}`, label: `Q4 ${prevFyLabel}` });
  }

  options.push({
    value: fyLabel,
    label: `${fyLabel} (Year to Date)`,
  });
  // Include next calendar year snapshot option when useful for forward planning
  options.push({
    value: `FY ${fyStartYear + 1}-${String(fyStartYear + 2).slice(-2)}`,
    label: `FY ${fyStartYear + 1}-${String(fyStartYear + 2).slice(-2)} (Next FY)`,
  });
  options.push({
    value: 'As of Date',
    label: 'As of Date (Latest Snapshot)',
  });

  return options;
}

export interface GenerateReportDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: ReportCardMeta | null;
  onGenerate: (params: GenerateReportParams) => Promise<void>;
  generating?: boolean;
}

export const GenerateReportDrawer: FC<GenerateReportDrawerProps> = ({
  open,
  onOpenChange,
  report,
  onGenerate,
  generating = false,
}) => {
  const periodOptions = useMemo(() => buildReportPeriodOptions(), []);
  const defaultPeriod = periodOptions[0]?.value ?? '';

  // Common Form States
  const [period, setPeriod] = useState<string>(defaultPeriod);
  const [company, setCompany] = useState<string>('All Companies');
  const [loanType, setLoanType] = useState<string>('All Loan Types');
  const [loanStatus, setLoanStatus] = useState<string>('All Statuses');
  const [department, setDepartment] = useState<string>('All Departments');
  const [employeeSearch, setEmployeeSearch] = useState<string>('');
  const [outputFormat, setOutputFormat] = useState<'PDF' | 'Excel' | 'CSV'>('PDF');

  // Dynamic Report Specific Filters
  const [ageingBucket, setAgeingBucket] = useState<string>('All Buckets');
  const [paymentMode, setPaymentMode] = useState<string>('All Methods');
  const [closureType, setClosureType] = useState<string>('All Types');
  const [balanceRange, setBalanceRange] = useState<string>('All Balances');

  // Report Options Checkboxes
  const [options, setOptions] = useState<Record<string, boolean>>({
    employeeDetails: true,
    financialDecomposition: true,
    nextEmiDueDate: true,
    ageingAnalysis: true,
    paymentReferences: true,
    policyDetails: false,
    deferredRecoveries: true,
    varianceBreakdown: false,
  });

  useEffect(() => {
    if (open && report) {
      setPeriod(defaultPeriod);
      setCompany('All Companies');
      setLoanType('All Loan Types');
      setLoanStatus('All Statuses');
      setDepartment('All Departments');
      setEmployeeSearch('');
      setOutputFormat('PDF');
      setAgeingBucket('All Buckets');
      setPaymentMode('All Methods');
      setClosureType('All Types');
      setBalanceRange('All Balances');
    }
  }, [open, report, defaultPeriod]);

  if (!report) return null;

  const toggleOption = (key: string) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedOptionLabels: string[] = [];
    if (options.employeeDetails) selectedOptionLabels.push('Include Employee Details');
    if (options.financialDecomposition) selectedOptionLabels.push('Include Principal and Interest Breakdown');
    if (options.nextEmiDueDate) selectedOptionLabels.push('Include Next EMI and Due Date');
    if (options.ageingAnalysis) selectedOptionLabels.push('Include Ageing Analysis');
    if (options.paymentReferences) selectedOptionLabels.push('Include Transaction References');
    if (options.policyDetails) selectedOptionLabels.push('Include Policy Details');
    if (options.deferredRecoveries) selectedOptionLabels.push('Include Deferred Recoveries');
    if (options.varianceBreakdown) selectedOptionLabels.push('Include Reconciliation Variance');

    const additionalFilters: Record<string, string> = {};
    if (report.id === 'overdue-loans' && ageingBucket !== 'All Buckets') {
      additionalFilters['Ageing Bucket'] = ageingBucket;
    }
    if (report.id === 'disbursement-register' && paymentMode !== 'All Methods') {
      additionalFilters['Payment Mode'] = paymentMode;
    }
    if (report.id === 'loan-closure' && closureType !== 'All Types') {
      additionalFilters['Closure Type'] = closureType;
    }
    if (report.id === 'outstanding-loans' && balanceRange !== 'All Balances') {
      additionalFilters['Balance Range'] = balanceRange;
    }

    await onGenerate({
      reportId: report.id,
      reportName: report.name,
      category: report.category,
      period,
      company,
      loanType,
      loanStatus,
      department,
      employeeName: employeeSearch ? employeeSearch.trim() : undefined,
      additionalFilters,
      options: selectedOptionLabels,
      outputFormat,
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl p-0 flex flex-col max-h-screen overflow-hidden bg-background border-l shadow-2xl"
      >
        {/* Fixed Drawer Header */}
        <SheetHeader className="p-6 pb-4 border-b shrink-0 text-left bg-background">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-600 flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <SheetTitle className="text-xl font-bold tracking-tight text-foreground">
                Generate Report – {report.name}
              </SheetTitle>
              <p className="text-xs text-muted-foreground mt-1 font-normal leading-relaxed">
                {report.description}
              </p>
            </div>
          </div>
        </SheetHeader>

        {/* Scrollable Form Body */}
        <form id="generate-report-form" onSubmit={handleGenerateSubmit} className="flex-1 min-h-0 overflow-y-auto [scrollbar-width:thin] p-6 space-y-6">
          {/* Section 1: Report Configuration */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-emerald-600" />
              1. Report Configuration & Scope
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Period */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Report Period <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                  >
                    {periodOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Company */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Company</label>
                <select
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Companies">All Companies</option>
                  <option value="Aetram Corp">Aetram Corp</option>
                  <option value="Aetram Technologies">Aetram Technologies</option>
                  <option value="Aetram Financials">Aetram Financials</option>
                </select>
              </div>

              {/* Loan Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Loan Type</label>
                <select
                  value={loanType}
                  onChange={(e) => setLoanType(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Loan Types">All Loan Types</option>
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="Salary Advance">Salary Advance</option>
                  <option value="Education Loan">Education Loan</option>
                  <option value="Medical Loan">Medical Loan</option>
                  <option value="Relocation Loan">Relocation Loan</option>
                  <option value="Vehicle Loan">Vehicle Loan</option>
                  <option value="Emergency Loan">Emergency Loan</option>
                </select>
              </div>

              {/* Loan Status */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Loan Status</label>
                <select
                  value={loanStatus}
                  onChange={(e) => setLoanStatus(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Statuses">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Closed">Closed</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Disbursed">Disbursed</option>
                  <option value="PartiallyRepaid">Partially Repaid</option>
                </select>
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Departments">All Departments</option>
                  <option value="Technology">Technology</option>
                  <option value="Operations">Operations</option>
                  <option value="Human Resources">Human Resources</option>
                  <option value="Finance">Finance</option>
                  <option value="Sales">Sales</option>
                  <option value="Marketing">Marketing</option>
                </select>
              </div>

              {/* Employee Search */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Filter Employee</label>
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Search by code or name..."
                    value={employeeSearch}
                    onChange={(e) => setEmployeeSearch(e.target.value)}
                    className="pl-8 text-xs h-9 bg-card"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Report-Specific Section */}
            {report.id === 'overdue-loans' && (
              <div className="p-3.5 rounded-xl border bg-muted/20 space-y-2">
                <label className="text-xs font-semibold text-foreground">Overdue Ageing Bucket</label>
                <select
                  value={ageingBucket}
                  onChange={(e) => setAgeingBucket(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Buckets">All Buckets (0–90+ Days)</option>
                  <option value="0–30 Days">0–30 Days (Early Warning)</option>
                  <option value="31–60 Days">31–60 Days</option>
                  <option value="61–90 Days">61–90 Days</option>
                  <option value="> 90 Days">&gt; 90 Days (Delinquent)</option>
                </select>
              </div>
            )}

            {report.id === 'disbursement-register' && (
              <div className="p-3.5 rounded-xl border bg-muted/20 space-y-2">
                <label className="text-xs font-semibold text-foreground">Payment Method</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Methods">All Methods</option>
                  <option value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</option>
                  <option value="Payroll Direct Credit">Payroll Direct Credit</option>
                  <option value="Company Cheque">Company Cheque</option>
                </select>
              </div>
            )}

            {report.id === 'loan-closure' && (
              <div className="p-3.5 rounded-xl border bg-muted/20 space-y-2">
                <label className="text-xs font-semibold text-foreground">Settlement / Closure Type</label>
                <select
                  value={closureType}
                  onChange={(e) => setClosureType(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Types">All Types</option>
                  <option value="Tenure Maturity">Tenure Maturity (Normal Scheduled)</option>
                  <option value="Early Foreclosure">Early Pre-closure (Lump sum)</option>
                  <option value="Full Settlement">Full Final Settlement</option>
                </select>
              </div>
            )}

            {report.id === 'outstanding-loans' && (
              <div className="p-3.5 rounded-xl border bg-muted/20 space-y-2">
                <label className="text-xs font-semibold text-foreground">Outstanding Balance Bracket</label>
                <select
                  value={balanceRange}
                  onChange={(e) => setBalanceRange(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium focus:outline-hidden"
                >
                  <option value="All Balances">All Balances</option>
                  <option value="< ₹1,00,000">&lt; ₹1,00,000</option>
                  <option value="₹1,00,000 - ₹5,00,000">₹1,00,000 – ₹5,00,000</option>
                  <option value="> ₹5,00,000">&gt; ₹5,00,000</option>
                </select>
              </div>
            )}
          </div>

          {/* Section 2: Report Options */}
          <div className="space-y-3 pt-3 border-t">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CheckSquare className="h-3.5 w-3.5 text-emerald-600" />
              2. Report Content & Financial Columns
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label
                onClick={() => toggleOption('employeeDetails')}
                className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={options.employeeDetails}
                  onChange={() => toggleOption('employeeDetails')}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className="font-medium">Employee Details (Name, Code, Dept)</span>
              </label>

              <label
                onClick={() => toggleOption('financialDecomposition')}
                className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={options.financialDecomposition}
                  onChange={() => toggleOption('financialDecomposition')}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className="font-medium">Principal & Interest Breakdown</span>
              </label>

              <label
                onClick={() => toggleOption('nextEmiDueDate')}
                className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={options.nextEmiDueDate}
                  onChange={() => toggleOption('nextEmiDueDate')}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className="font-medium">Next EMI & Due Date</span>
              </label>

              <label
                onClick={() => toggleOption('ageingAnalysis')}
                className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={options.ageingAnalysis}
                  onChange={() => toggleOption('ageingAnalysis')}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className="font-medium">Ageing Analysis & Tenure Left</span>
              </label>

              <label
                onClick={() => toggleOption('paymentReferences')}
                className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={options.paymentReferences}
                  onChange={() => toggleOption('paymentReferences')}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className="font-medium">Vouchers & Payment References</span>
              </label>

              <label
                onClick={() => toggleOption('deferredRecoveries')}
                className="flex items-center gap-2 p-2 rounded-lg border cursor-pointer hover:bg-muted/30 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={options.deferredRecoveries}
                  onChange={() => toggleOption('deferredRecoveries')}
                  className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <span className="font-medium">Deferred Recoveries & Carried Over</span>
              </label>
            </div>
          </div>

          {/* Section 3: Output Format */}
          <div className="space-y-3 pt-3 border-t">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Download className="h-3.5 w-3.5 text-emerald-600" />
              3. Output Format
            </h4>

            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setOutputFormat('PDF')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  outputFormat === 'PDF'
                    ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                    : 'border-border bg-card hover:bg-muted/30 text-muted-foreground'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <FileText className={`h-5 w-5 ${outputFormat === 'PDF' ? 'text-emerald-600' : 'text-muted-foreground'}`} />
                  {outputFormat === 'PDF' && <Check className="h-4 w-4 text-emerald-600" />}
                </div>
                <div className="mt-2">
                  <p className="text-xs font-bold text-foreground">PDF Document</p>
                  <p className="text-[10px] text-muted-foreground">Printable executive layout</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setOutputFormat('Excel')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  outputFormat === 'Excel'
                    ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                    : 'border-border bg-card hover:bg-muted/30 text-muted-foreground'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <FileSpreadsheet className={`h-5 w-5 ${outputFormat === 'Excel' ? 'text-emerald-600' : 'text-muted-foreground'}`} />
                  {outputFormat === 'Excel' && <Check className="h-4 w-4 text-emerald-600" />}
                </div>
                <div className="mt-2">
                  <p className="text-xs font-bold text-foreground">Excel (XLSX)</p>
                  <p className="text-[10px] text-muted-foreground">Formulas & spreadsheet</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setOutputFormat('CSV')}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                  outputFormat === 'CSV'
                    ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                    : 'border-border bg-card hover:bg-muted/30 text-muted-foreground'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <FileCode className={`h-5 w-5 ${outputFormat === 'CSV' ? 'text-emerald-600' : 'text-muted-foreground'}`} />
                  {outputFormat === 'CSV' && <Check className="h-4 w-4 text-emerald-600" />}
                </div>
                <div className="mt-2">
                  <p className="text-xs font-bold text-foreground">CSV Data</p>
                  <p className="text-[10px] text-muted-foreground">Structured raw export</p>
                </div>
              </button>
            </div>
          </div>
        </form>

        {/* Fixed Drawer Footer */}
        <div className="p-4 px-6 border-t bg-background shrink-0 flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 px-5"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form="generate-report-form"
            disabled={generating}
            className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs h-9 px-5 shadow-xs"
          >
            {generating ? (
              <>
                <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Generating Report...
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Generate Report
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
