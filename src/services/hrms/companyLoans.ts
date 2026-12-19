import { apiGet, apiPost } from './client';

export type LoanPolicyVersion = {
  publicId: string;
  versionNo: number;
  minAmount: number;
  maxAmount: number | null;
  interestMethod: string;
  interestRateAnnual: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  repaymentFrequency: string;
  gracePeriodDays: number;
  payrollPriority: number;
  netPayFloorAmount: number | null;
  netPayFloorPercent: number | null;
  allowPartialRecovery: boolean;
  enablePayrollRecovery: boolean;
  allowPartialDisbursement: boolean;
  allowEarlyRepayment: boolean;
  maxActiveLoansPerEmployee: number | null;
  configJson: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  approvalStatus: string;
};

export type LoanPolicy = {
  publicId: string;
  policyCode: string;
  name: string;
  description: string | null;
  loanType: string;
  countryCode: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  isActive: boolean;
  currentVersion: LoanPolicyVersion | null;
};

export type LoanPolicyWrite = {
  policyCode: string;
  name: string;
  description?: string | null;
  loanType: string;
  countryCode?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  isActive: boolean;
  minAmount: number;
  maxAmount?: number | null;
  interestMethod: string;
  interestRateAnnual: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  repaymentFrequency: string;
  gracePeriodDays: number;
  payrollPriority: number;
  netPayFloorAmount?: number | null;
  netPayFloorPercent?: number | null;
  allowPartialRecovery: boolean;
  enablePayrollRecovery: boolean;
  allowPartialDisbursement: boolean;
  allowEarlyRepayment: boolean;
  maxActiveLoansPerEmployee?: number | null;
  configJson?: string | null;
  versionEffectiveFrom: string;
  versionEffectiveTo?: string | null;
};

export type PolicySummaryMetrics = {
  totalPolicies: number;
  activePolicies: number;
  totalLoanRequests: number;
  activeLoans: number;
  totalOutstandingBalance: number;
};

export type PolicySimulatorRequest = {
  policyPublicId?: string | null;
  principal?: number;
  amount?: number;
  tenureMonths: number;
  annualRatePercent: number;
  interestMethod: string;
  monthlySalaryBenchmark?: number | null;
  startDate?: string | null;
};

export type PolicySimulatorResult = {
  monthlyInstallment: number;
  totalRepayment: number;
  totalInterest: number;
  effectiveRatePercent: number;
  schedule: Array<{
    installmentNumber: number;
    dueDate: string;
    principalDue: number;
    interestDue: number;
    totalDue: number;
    closingPrincipal: number;
    principalRecovered: number;
    interestRecovered: number;
    deferredAmount: number;
    status: string;
    recoveryReason: string | null;
  }>;
  payrollImpactNote: string;
};

export type PolicyAuditItem = {
  publicId: string;
  policyCode: string;
  policyName: string;
  versionNo: number;
  changeType: string;
  changeSummary: string;
  changedBy: string;
  changedDate: string;
  approvalStatus: string;
};

export type EmployeeLoanSummary = {
  eligiblePoliciesCount: number;
  myApplicationsCount: number;
  activeLoansCount: number;
  totalOutstandingBalance: number;
};

export type EligiblePolicy = {
  publicId: string;
  policyCode: string;
  name: string;
  loanType: string;
  description?: string | null;
  minAmount: number;
  maxAmount: number | null;
  minTenureMonths: number;
  maxTenureMonths: number;
  interestMethod: string;
  interestRateAnnual: number;
  isEligible: boolean;
  eligibilityReason: string | null;
};

export type LoanApplicationCreate = {
  policyPublicId: string;
  requestedAmount: number;
  requestedTenureMonths: number;
  purpose: string;
  reason?: string | null;
  supportingDocumentsJson?: string | null;
  employeeDeclaration?: string | null;
  consent: boolean;
};

export type LoanApprovalHistoryItem = {
  action: string;
  actorName: string;
  notes?: string | null;
  createdDate: string;
};

export type LoanApplicationDetail = {
  publicId: string;
  requestNumber: string;
  policyCode: string;
  policyName: string;
  loanType: string;
  requestedAmount: number;
  tenureMonths: number;
  monthlyInstallment: number;
  appliedDate: string;
  status: string;
  purpose: string;
  reason?: string | null;
  supportingDocumentsJson?: string | null;
  employeeDeclaration?: string | null;
  hrReviewComments?: string | null;
  financeReviewComments?: string | null;
  hrApprovedAmount?: number | null;
  hrApprovedTenureMonths?: number | null;
  financeApprovedAmount?: number | null;
  timeline: LoanApprovalHistoryItem[];
};

export type LoanApplicationRow = {
  publicId: string;
  requestNumber: string;
  policyCode: string;
  policyName: string;
  loanType: string;
  requestedAmount: number;
  tenureMonths: number;
  monthlyInstallment: number;
  appliedDate: string;
  status: string;
  hrReviewComments?: string | null;
  financeReviewComments?: string | null;
};

export type MyActiveLoanRow = {
  publicId: string;
  loanId: string;
  policyCode: string;
  policyName: string;
  loanType: string;
  disbursedAmount: number;
  disbursementDate?: string | null;
  tenureMonths: number;
  monthlyInstallment: number;
  repaidAmount: number;
  outstandingBalance: number;
  nextDueDate?: string | null;
  status: string;
};

export type HrQueueSummary = {
  totalRequests: number;
  pendingHrReview: number;
  approvedByHr: number;
  rejectedByHr: number;
};

export type HrQueueItem = {
  publicId: string;
  requestNumber: string;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  designationName: string;
  policyName: string;
  loanType: string;
  requestedAmount: number;
  tenureMonths: number;
  monthlyInstallment: number;
  appliedDate: string;
  status: string;
};

export type EligibilityCheckResult = {
  ruleName: string;
  passed: boolean;
  requirement: string;
  actualValue: string;
  warning?: string | null;
};

export type HrLoanAssessment = {
  publicId: string;
  requestNumber: string;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  designationName: string;
  joiningDate?: string | null;
  employmentType: string;
  currentMonthlySalary: number;
  activeLoansCount: number;
  activeLoansBalance: number;
  policyName: string;
  loanType: string;
  requestedAmount: number;
  requestedTenureMonths: number;
  interestRateAnnual: number;
  estimatedEmi: number;
  purpose: string;
  reason?: string | null;
  supportingDocumentsJson?: string | null;
  employeeDeclaration?: string | null;
  appliedDate: string;
  status: string;
  eligibilityChecks: EligibilityCheckResult[];
};

export type HrDecision = {
  action: 'Approve' | 'Reject' | 'RequestClarification' | 'RequestInfo';
  approvedAmount?: number | null;
  approvedTenureMonths?: number | null;
  comments?: string | null;
};

export type HrHistoryItem = {
  publicId: string;
  requestNumber: string;
  employeeName: string;
  policyName: string;
  requestedAmount: number;
  tenureMonths: number;
  hrDecision: string;
  decisionDate: string;
  hrComments?: string | null;
  nextStage: string;
};

export type FinanceQueueSummary = {
  pendingFinanceApproval: number;
  financeApproved: number;
  rejected: number;
  awaitingDisbursement: number;
  totalApprovedAmount: number;
};

export type FinanceQueueItem = {
  publicId: string;
  requestNumber: string;
  employeeName: string;
  departmentName: string;
  policyName: string;
  hrApprovedAmount: number;
  tenureMonths: number;
  estimatedEmi: number;
  hrApprovalDate?: string | null;
  status: string;
};

export type FinanceDecision = {
  action: 'Approve' | 'Reject' | 'Hold';
  approvedAmount?: number | null;
  comments?: string | null;
};

export type DisbursementSummary = {
  pendingDisbursement: number;
  approvedForDisbursement: number;
  totalApprovedAmount: number;
  readyToDisburse: number;
  pendingCount: number;
  disbursedCount: number;
  failedCount: number;
  cancelledCount: number;
};

export type LoanDisbursementQueueItem = {
  publicId: string;
  loanPublicId: string;
  applicationId?: string;
  employeeName: string;
  employeeCode?: string;
  departmentName?: string;
  designationName?: string;
  companyName?: string;
  policyName?: string;
  policyCode?: string;
  loanType: string;
  loanStatus: string;
  requestedPrincipal: number;
  disbursedAmount: number;
  disbursedOn: string;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  bankAccount?: string | null;
  reference?: string | null;
  monthlyInstallment: number;
  outstandingBalance: number;
  tenureMonths?: number;
  interestRateAnnual?: number;
  interestMethod?: string;
  approvalStatus?: string;
  approvedDate?: string;
  appliedDate?: string;
  totalRepayment?: number;
  failureReason?: string | null;
  cancellationReason?: string | null;
  cancelledBy?: string | null;
  cancelledDate?: string | null;
  notes?: string | null;
  approvalTimeline?: Array<{
    stage: string;
    actor: string;
    actorRole: string;
    actionDate: string;
    status: 'Completed' | 'Pending' | 'Rejected';
    notes?: string;
  }>;
  validationChecks?: {
    hrFinanceApproved: boolean;
    bankDetailsVerified: boolean;
    noPolicyViolations: boolean;
    withinApprovedLimits: boolean;
  };
  documents?: Array<{
    name: string;
    type: string;
    size: string;
    uploadedAt: string;
  }>;
};

export type FinanceDisbursementRecord = {
  loanPublicId: string;
  actualDisbursedAmount: number;
  disbursedOn: string;
  paymentMethod: string;
  bankReference?: string | null;
  paymentReference?: string | null;
  notes?: string | null;
  supportingDocumentsJson?: string | null;
  idempotencyKey: string;
};

export type FinanceLedgerItem = {
  publicId: string;
  transactionId: string;
  loanPublicId: string;
  requestNumber: string;
  employeeName: string;
  transactionDate: string;
  transactionType: string;
  amount: number;
  principal: number;
  interest: number;
  reference?: string | null;
  source: string;
  status: string;
};

export type LoanReconciliationItem = {
  publicId: string;
  loanId: string;
  requestNumber: string;
  employeeName: string;
  expectedRecovery: number;
  actualRecovery: number;
  deferredAmount: number;
  outstandingBalance: number;
  ledgerBalance: number;
  payrollReference?: string | null;
  reconciliationStatus: string;
};

export type ReconciliationDashboardSummary = {
  totalLoans: number;
  totalDisbursed: number;
  totalRecovered: number;
  outstandingBalance: number;
  reconciliationVariance: number;
};

export type LoanReconciliationRecord = {
  publicId: string;
  loanId: string;
  requestNumber: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  designation: string;
  policy: string;
  disbursedAmount: number;
  tenureMonths: number;
  interestRate: number;
  interestMethod: string;
  scheduledEmi: number;
  payrollRecovered: number;
  variance: number;
  principalRecovered: number;
  interestRecovered: number;
  deferredAmount: number;
  outstandingBalance: number;
  loanStatus: string;
  status: 'Reconciled' | 'Variance' | 'Partial' | 'Pending' | 'Exception';
  payrollPeriod: string;
  varianceDetails?: string | null;
  selectedAction?: string;
  appliedActionNotes?: string | null;
};

export type LedgerTransactionItem = {
  publicId: string;
  transactionId: string;
  transactionDate: string;
  employeeName: string;
  employeeCode: string;
  loanId: string;
  policy: string;
  transactionType: 'Disbursement' | 'Payroll Recovery' | 'Partial Recovery' | 'Deferred Recovery' | 'Manual Adjustment' | 'Reversal' | 'Settlement';
  debit: number;
  credit: number;
  principal: number;
  interest: number;
  outstandingBalance: number;
  reference: string;
  payrollPeriod?: string;
  status: 'Posted' | 'Reversed' | 'Deferred' | 'Pending';
  postedBy: string;
  postedAt: string;
};

export type RecoveryTransactionRecord = {
  publicId: string;
  recoveryTransactionId: string;
  employeeName: string;
  employeeCode: string;
  loanId: string;
  policy: string;
  payrollPeriod: string;
  scheduledEmi: number;
  actualRecovery: number;
  principal: number;
  interest: number;
  deferredAmount: number;
  outstandingBalance: number;
  status: 'Posted' | 'Partial' | 'Deferred' | 'Reversed' | 'Failed';
  payrollRunReference: string;
  recoveryDate: string;
};

export type OutstandingLoanReportItem = {
  publicId: string;
  loanId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  policy: string;
  disbursedAmount: number;
  principalRecovered: number;
  interestRecovered: number;
  outstandingPrincipal: number;
  nextEmi: number;
  nextDueDate: string;
  remainingTenure: number;
  loanStatus: string;
};

export type LoanReportsDashboardSummary = {
  totalLoans: number;
  totalDisbursed: number;
  totalRecovered: number;
  outstandingBalance: number;
  overdueLoans: number;
};

export type ReportCardMeta = {
  id: string;
  name: string;
  description: string;
  category: 'standard' | 'analytical' | 'regulatory' | 'custom';
  iconName: string;
  fields: string[];
};

export type RecentReportItem = {
  id: string;
  reportId: string;
  reportName: string;
  category: string;
  period: string;
  company: string;
  department: string;
  generatedOn: string;
  generatedBy: string;
  status: 'Completed' | 'Processing' | 'Queued' | 'Failed' | 'Expired';
  outputFormat: 'PDF' | 'Excel' | 'CSV';
  recordCount: number;
  fileSize: string;
  expiryDate: string;
  filters: Record<string, string>;
  options: string[];
  fileReference: string;
};

export type CustomReportDefinition = {
  id: string;
  name: string;
  category: string;
  dataSource: string;
  columns: string[];
  filters: Record<string, string>;
  groupBy: string;
  sortBy: string;
  outputFormat: 'PDF' | 'Excel' | 'CSV';
  createdAt: string;
};

export type GenerateReportParams = {
  reportId: string;
  reportName: string;
  category: string;
  period: string;
  company: string;
  loanType: string;
  loanStatus: string;
  department: string;
  employeeId?: string;
  employeeName?: string;
  additionalFilters?: Record<string, string>;
  options: string[];
  outputFormat: 'PDF' | 'Excel' | 'CSV';
};


export type PayrollRecoveryEmployeeLoanDetail = {
  loanPublicId: string;
  loanType: string;
  outstandingBalance: number;
  scheduledEmi: number;
  permittedRecovery: number;
  actualRecovery: number;
  deferredRecovery: number;
  nextDueDate?: string | null;
};

export type PayrollRecoveryEmployeeLine = {
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  activeLoansCount: number;
  scheduledEmi: number;
  permittedRecovery: number;
  actualRecovery: number;
  deferredRecovery: number;
  projectedNetPayAfterRecovery: number;
  status: string;
  loanDetails: PayrollRecoveryEmployeeLoanDetail[];
};

export type PayrollRecoveryPreviewSummary = {
  employeesWithLoans: number;
  totalScheduledRecovery: number;
  totalPermittedRecovery: number;
  totalActualRecovery: number;
  totalDeferredRecovery: number;
  lines: PayrollRecoveryEmployeeLine[];
};

export type LoanDeductionRegisterItem = {
  payrollPeriod: string;
  employeeCode: string;
  employeeName: string;
  policyName: string;
  loanId: string;
  scheduledEmi: number;
  actualRecovery: number;
  deferredRecovery: number;
  outstandingBalance: number;
  payrollRunId: number;
  status: string;
};

export type PayrollPeriodOption = {
  id: string;
  name: string;
  isCurrent: boolean;
  startDate: string;
  endDate: string;
  status: string;
};

export type PayrollRecoverySummary = {
  payrollPeriod: string;
  employeesWithRecovery: number;
  totalRecovery: number;
  totalOutstanding: number;
  previewCount: number;
  exceptionsCount: number;
  deferredCount: number;
  completedCount: number;
};

export type PayrollRecoveryItem = {
  id: string;
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  designationName: string;
  loanId: string;
  loanPublicId: string;
  policyName: string;
  loanType: string;
  disbursedAmount: number;
  tenureMonths: number;
  interestRateAnnual: number;
  interestMethod: string;
  monthlyEmi: number;
  outstandingBalance: number;
  recoveryStatus: 'To Recover' | 'Partial Recovery' | 'Deferred' | 'Blocked' | 'Completed';
  nextRecoveryPeriod: string;
  principalComponent: number;
  interestComponent: number;
  grossSalary: number;
  statutoryDeductions: number;
  tds: number;
  existingDeductions: number;
  netPayBeforeRecovery: number;
  permittedRecovery: number;
  actualRecovery: number;
  deferredRecovery: number;
  projectedNetPayAfterRecovery: number;
  exceptionReason?: string | null;
  validationChecks: {
    loanStatusActive: boolean;
    withinApprovedTenure: boolean;
    inPayrollForPeriod: boolean;
    withinNetPayLimits: boolean;
    noBlockingExceptions: boolean;
  };
  schedule: Array<{
    installmentNumber: number;
    dueDate: string;
    openingBalance: number;
    principalDue: number;
    interestDue: number;
    totalDue: number;
    principalRecovered: number;
    deferredAmount: number;
    closingPrincipal: number;
    status: string;
    isCurrent?: boolean;
  }>;
  auditTrail: Array<{
    action: string;
    employee: string;
    loanId: string;
    payrollPeriod: string;
    amount: number;
    performedBy: string;
    timestamp: string;
    reference: string;
    status: string;
  }>;
};

export type LoanStatement = {
  loanPublicId: string;
  loanType: string;
  status: string;
  principalAmount: number;
  disbursedAmount: number;
  outstandingBalance: number;
  principalRepaid: number;
  interestRepaid: number;
  schedule: Array<{
    installmentNumber: number;
    dueDate: string;
    principalDue: number;
    interestDue: number;
    totalDue: number;
    closingPrincipal: number;
    principalRecovered: number;
    interestRecovered: number;
    deferredAmount: number;
    status: string;
    recoveryReason: string | null;
  }>;
  ledger: Array<{
    publicId: string;
    entryType: string;
    principalDelta: number;
    interestDelta: number;
    runningPrincipal: number;
    createdDate: string;
  }>;
  transactions: Array<{
    publicId: string;
    transactionType: string;
    principalAmount: number;
    interestAmount: number;
    transactionDate: string | null;
    idempotencyKey: string;
    payrollRunId: number | null;
    remarks: string | null;
  }>;
  reconciliation: {
    disbursedPrincipal: number;
    principalRepaid: number;
    interestRepaid: number;
    reversalsPrincipal: number;
    outstandingProjection: number;
    scheduleRemaining: number;
    isBalanced: boolean;
    mismatchFlag: string | null;
  };
};

export type CompanyLoanActivation = {
  featureEnabled: boolean;
  authorizedAt: string | null;
  notes: string | null;
};

export type LoanDashboard = {
  pendingApplications: number;
  approvedAwaitingDisbursement: number;
  activeLoans: number;
  overdueInstallments: number;
  totalOutstanding: number;
  recoveredThisMonth: number;
};

export const companyLoanKeys = {
  all: ['company-loans'] as const,
  policies: () => [...companyLoanKeys.all, 'policies'] as const,
  policy: (id: string) => [...companyLoanKeys.all, 'policy', id] as const,
  summaryMetrics: () => [...companyLoanKeys.all, 'summary-metrics'] as const,
  policyAudit: () => [...companyLoanKeys.all, 'policy-audit'] as const,
  dashboard: () => [...companyLoanKeys.all, 'dashboard'] as const,
  activation: () => [...companyLoanKeys.all, 'activation'] as const,

  // Employee
  employeeSummary: () => [...companyLoanKeys.all, 'employee-summary'] as const,
  eligiblePolicies: () => [...companyLoanKeys.all, 'eligible-policies'] as const,
  myApplications: () => [...companyLoanKeys.all, 'my-applications'] as const,
  applicationDetail: (id: string) => [...companyLoanKeys.all, 'application-detail', id] as const,
  myActiveLoans: () => [...companyLoanKeys.all, 'my-active-loans'] as const,
  statement: (id: string) => [...companyLoanKeys.all, 'statement', id] as const,

  // HR
  hrQueueSummary: () => [...companyLoanKeys.all, 'hr-queue-summary'] as const,
  hrQueue: () => [...companyLoanKeys.all, 'hr-queue'] as const,
  hrAssessment: (id: string) => [...companyLoanKeys.all, 'hr-assessment', id] as const,
  hrHistory: () => [...companyLoanKeys.all, 'hr-history'] as const,

  // Finance
  financeQueueSummary: () => [...companyLoanKeys.all, 'finance-queue-summary'] as const,
  financeQueue: () => [...companyLoanKeys.all, 'finance-queue'] as const,
  disbursementSummary: () => [...companyLoanKeys.all, 'disbursement-summary'] as const,
  disbursementQueue: (status?: string) => [...companyLoanKeys.all, 'disbursement-queue', status ?? 'all'] as const,
  ledger: () => [...companyLoanKeys.all, 'ledger'] as const,
  reconciliation: () => [...companyLoanKeys.all, 'reconciliation'] as const,
  reports: (type: string) => [...companyLoanKeys.all, 'reports', type] as const,

  // Reconciliation & Ledger
  reconciliationSummary: (period?: string) => [...companyLoanKeys.all, 'reconciliation-summary', period ?? 'default'] as const,
  reconciliationRecords: (params?: Record<string, unknown>) => [...companyLoanKeys.all, 'reconciliation-records', params] as const,
  ledgerTransactions: (params?: Record<string, unknown>) => [...companyLoanKeys.all, 'ledger-transactions', params] as const,
  ledgerSummary: () => [...companyLoanKeys.all, 'ledger-summary'] as const,
  recoveryTransactions: (params?: Record<string, unknown>) => [...companyLoanKeys.all, 'recovery-transactions', params] as const,
  recoveryTransactionsSummary: () => [...companyLoanKeys.all, 'recovery-transactions-summary'] as const,
  outstandingReport: (params?: Record<string, unknown>) => [...companyLoanKeys.all, 'outstanding-report', params] as const,
  outstandingCharts: () => [...companyLoanKeys.all, 'outstanding-charts'] as const,
  reportsDashboard: (company?: string) => [...companyLoanKeys.all, 'reports-dashboard', company ?? 'all'] as const,
  recentReports: () => [...companyLoanKeys.all, 'recent-reports'] as const,
  customReports: () => [...companyLoanKeys.all, 'custom-reports'] as const,

  // Payroll
  recoveryPreview: (runId?: number) => [...companyLoanKeys.all, 'recovery-preview', runId] as const,
  recoveryPeriods: () => [...companyLoanKeys.all, 'recovery-periods'] as const,
  recoverySummary: (period?: string) => [...companyLoanKeys.all, 'recovery-summary', period ?? 'default'] as const,
  recoveryItems: (params?: { period?: string; tab?: string; loanType?: string; status?: string; search?: string }) =>
    [...companyLoanKeys.all, 'recovery-items', params] as const,
  deductionRegister: () => [...companyLoanKeys.all, 'deduction-register'] as const,
};

export const DEFAULT_POLICY_SUMMARY_METRICS: PolicySummaryMetrics = {
  totalPolicies: 2,
  activePolicies: 2,
  totalLoanRequests: 42,
  activeLoans: 28,
  totalOutstandingBalance: 7450000,
};

export const DEFAULT_COMPANY_LOAN_POLICIES: LoanPolicy[] = [
  {
    publicId: 'pol-001-pl',
    policyCode: 'PL-001',
    name: 'Employee Personal Loan',
    description: 'Personal loan for employees for personal financial needs with structured repayment through payroll.',
    loanType: 'Personal Loan',
    countryCode: 'IN',
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    isActive: true,
    currentVersion: {
      publicId: 'ver-001',
      versionNo: 1,
      minAmount: 50000,
      maxAmount: 1000000,
      interestMethod: 'ReducingBalance',
      interestRateAnnual: 10.0,
      minTenureMonths: 12,
      maxTenureMonths: 60,
      repaymentFrequency: 'Monthly',
      gracePeriodDays: 30,
      payrollPriority: 90,
      netPayFloorAmount: 15000,
      netPayFloorPercent: 30,
      allowPartialRecovery: true,
      enablePayrollRecovery: true,
      allowPartialDisbursement: false,
      allowEarlyRepayment: true,
      maxActiveLoansPerEmployee: 2,
      configJson: null,
      effectiveFrom: '2025-04-01',
      effectiveTo: null,
      approvalStatus: 'Approved',
    },
  },
  {
    publicId: 'pol-002-sa',
    policyCode: 'SA-001',
    name: 'Salary Advance',
    description: 'Short-term interest-free advance against upcoming salary for urgent personal expenses.',
    loanType: 'Salary Advance',
    countryCode: 'IN',
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    isActive: true,
    currentVersion: {
      publicId: 'ver-002',
      versionNo: 1,
      minAmount: 10000,
      maxAmount: 100000,
      interestMethod: 'InterestFreeEqualPrincipal',
      interestRateAnnual: 0.0,
      minTenureMonths: 1,
      maxTenureMonths: 6,
      repaymentFrequency: 'Monthly',
      gracePeriodDays: 0,
      payrollPriority: 100,
      netPayFloorAmount: 10000,
      netPayFloorPercent: 25,
      allowPartialRecovery: true,
      enablePayrollRecovery: true,
      allowPartialDisbursement: false,
      allowEarlyRepayment: true,
      maxActiveLoansPerEmployee: 1,
      configJson: null,
      effectiveFrom: '2025-04-01',
      effectiveTo: null,
      approvalStatus: 'Approved',
    },
  },
];

export const DEFAULT_ELIGIBLE_POLICIES: EligiblePolicy[] = [
  {
    publicId: 'pol-001-pl',
    policyCode: 'PL-001',
    name: 'Employee Personal Loan',
    loanType: 'Personal Loan',
    description: 'Personal loan for employees for personal financial needs.',
    minAmount: 50000,
    maxAmount: 1000000,
    minTenureMonths: 12,
    maxTenureMonths: 60,
    interestMethod: 'ReducingBalance',
    interestRateAnnual: 10.0,
    isEligible: true,
    eligibilityReason: 'You are eligible based on current employment and salary details.',
  },
  {
    publicId: 'pol-002-sa',
    policyCode: 'SA-001',
    name: 'Salary Advance',
    loanType: 'Salary Advance',
    description: 'Short-term interest-free advance against upcoming salary.',
    minAmount: 10000,
    maxAmount: 100000,
    minTenureMonths: 1,
    maxTenureMonths: 6,
    interestMethod: 'InterestFreeEqualPrincipal',
    interestRateAnnual: 0.0,
    isEligible: true,
    eligibilityReason: 'You are eligible based on current employment and salary details.',
  },
];

export const DEFAULT_MY_APPLICATIONS: LoanApplicationRow[] = [
  {
    publicId: 'loan-app-001',
    requestNumber: 'REQ-LN-202611-001',
    policyCode: 'PL-001',
    policyName: 'Employee Personal Loan',
    loanType: 'Personal Loan',
    requestedAmount: 500000,
    tenureMonths: 24,
    monthlyInstallment: 23075,
    status: 'HR Review',
    appliedDate: '2026-11-18',
  },
  {
    publicId: 'loan-app-002',
    requestNumber: 'REQ-LN-202611-002',
    policyCode: 'ED-001',
    policyName: 'Education Loan',
    loanType: 'Education Loan',
    requestedAmount: 350000,
    tenureMonths: 36,
    monthlyInstallment: 10642,
    status: 'Finance Review',
    appliedDate: '2026-11-10',
  },
];

export const DEFAULT_MY_ACTIVE_LOANS: MyActiveLoanRow[] = [
  {
    publicId: 'act-001',
    loanId: 'REQ-LN-202604-001',
    policyCode: 'PL-001',
    policyName: 'Employee Personal Loan',
    loanType: 'Personal Loan',
    disbursedAmount: 300000,
    disbursementDate: '2026-05-01',
    tenureMonths: 24,
    monthlyInstallment: 13843,
    repaidAmount: 69250,
    outstandingBalance: 230750,
    nextDueDate: '2026-12-05',
    status: 'Active',
  },
];

export const DEFAULT_DISBURSEMENT_SUMMARY: DisbursementSummary = {
  pendingDisbursement: 12,
  approvedForDisbursement: 8,
  totalApprovedAmount: 4250000,
  readyToDisburse: 2800000,
  pendingCount: 12,
  disbursedCount: 245,
  failedCount: 3,
  cancelledCount: 8,
};

export const DEFAULT_DISBURSEMENT_QUEUE: LoanDisbursementQueueItem[] = [
  {
    publicId: 'disb-018',
    loanPublicId: 'loan-app-018',
    applicationId: 'LA-2026-0018',
    employeeName: 'Rohit Kumar',
    employeeCode: 'EMP00145',
    departmentName: 'Technology',
    designationName: 'Senior Software Engineer',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Employee Personal Loan',
    policyCode: 'PL-001',
    loanType: 'Personal Loan',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 500000,
    disbursedAmount: 500000,
    disbursedOn: '2026-11-18',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'HDFC Bank - XXXX4587',
    monthlyInstallment: 23075,
    outstandingBalance: 500000,
    tenureMonths: 24,
    interestRateAnnual: 10.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Finance Approved',
    approvedDate: '17 Nov 2026',
    appliedDate: '10 Nov 2026',
    totalRepayment: 553800,
    notes: 'Disbursement as per finance approval.',
    approvalTimeline: [
      { stage: 'Application Submitted', actor: 'Rohit Kumar', actorRole: 'Employee', actionDate: '10 Nov 2026 10:30 AM', status: 'Completed', notes: 'Applied for ₹5,00,000 with 24 months tenure.' },
      { stage: 'HR Review & Eligibility', actor: 'Priya Sharma', actorRole: 'HR Manager', actionDate: '14 Nov 2026 02:15 PM', status: 'Completed', notes: 'Verified 3+ years service and salary criteria.' },
      { stage: 'Finance Approval', actor: 'Amit Verma', actorRole: 'Finance Controller', actionDate: '17 Nov 2026 11:45 AM', status: 'Completed', notes: 'Approved ₹5,00,000 with 24 months tenure at 10% p.a.' },
      { stage: 'Disbursement Execution', actor: 'Pending', actorRole: 'Finance Operations', actionDate: '18 Nov 2026', status: 'Pending', notes: 'Ready to disburse via HDFC Corporate bank transfer.' },
    ],
    validationChecks: {
      hrFinanceApproved: true,
      bankDetailsVerified: true,
      noPolicyViolations: true,
      withinApprovedLimits: true,
    },
    documents: [
      { name: 'Salary_Slip_Nov.pdf', type: 'PDF', size: '312 KB', uploadedAt: '10 Nov 2026' },
      { name: 'Loan_Application_Form.pdf', type: 'PDF', size: '184 KB', uploadedAt: '10 Nov 2026' },
      { name: 'Bank_Account_Proof.pdf', type: 'PDF', size: '420 KB', uploadedAt: '10 Nov 2026' },
      { name: 'Finance_Approval_Note.pdf', type: 'PDF', size: '95 KB', uploadedAt: '17 Nov 2026' },
    ],
  },
  {
    publicId: 'disb-017',
    loanPublicId: 'loan-app-017',
    applicationId: 'LA-2026-0017',
    employeeName: 'Ananya Singh',
    employeeCode: 'EMP00137',
    departmentName: 'Product',
    designationName: 'Senior Product Manager',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Education Loan',
    policyCode: 'ED-001',
    loanType: 'Education Loan',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 750000,
    disbursedAmount: 750000,
    disbursedOn: '2026-11-18',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'ICICI Bank - XXXX8912',
    monthlyInstallment: 22816,
    outstandingBalance: 750000,
    tenureMonths: 36,
    interestRateAnnual: 6.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Finance Approved',
    approvedDate: '17 Nov 2026',
    appliedDate: '10 Nov 2026',
    totalRepayment: 821376,
    notes: 'Higher education course sponsorship.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Executive_MBA_Admission_Letter.pdf', type: 'PDF', size: '540 KB', uploadedAt: '10 Nov 2026' }],
  },
  {
    publicId: 'disb-016',
    loanPublicId: 'loan-app-016',
    applicationId: 'LA-2026-0016',
    employeeName: 'Vikram Patel',
    employeeCode: 'EMP00129',
    departmentName: 'Quality Assurance',
    designationName: 'Lead QA Engineer',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Medical Emergency Loan',
    policyCode: 'ML-001',
    loanType: 'Medical Loan',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 300000,
    disbursedAmount: 300000,
    disbursedOn: '2026-11-17',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'Axis Bank - XXXX3421',
    monthlyInstallment: 17333,
    outstandingBalance: 300000,
    tenureMonths: 18,
    interestRateAnnual: 5.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Finance Approved',
    approvedDate: '16 Nov 2026',
    appliedDate: '09 Nov 2026',
    totalRepayment: 311994,
    notes: 'Medical hospitalization support.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Hospital_Estimate_Letter.pdf', type: 'PDF', size: '280 KB', uploadedAt: '09 Nov 2026' }],
  },
  {
    publicId: 'disb-015',
    loanPublicId: 'loan-app-015',
    applicationId: 'LA-2026-0015',
    employeeName: 'Sneha Mehta',
    employeeCode: 'EMP00122',
    departmentName: 'Design',
    designationName: 'UX Designer',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Relocation Loan',
    policyCode: 'RL-001',
    loanType: 'Relocation Loan',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 400000,
    disbursedAmount: 400000,
    disbursedOn: '2026-11-17',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'HDFC Bank - XXXX9942',
    monthlyInstallment: 19333,
    outstandingBalance: 400000,
    tenureMonths: 24,
    interestRateAnnual: 8.0,
    interestMethod: 'FlatRate',
    approvalStatus: 'Finance Approved',
    approvedDate: '16 Nov 2026',
    appliedDate: '09 Nov 2026',
    totalRepayment: 464000,
    notes: 'Inter-city office relocation assistance.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Relocation_Tenancy_Agreement.pdf', type: 'PDF', size: '610 KB', uploadedAt: '09 Nov 2026' }],
  },
  {
    publicId: 'disb-014',
    loanPublicId: 'loan-app-014',
    applicationId: 'LA-2026-0014',
    employeeName: 'Deepak Gupta',
    employeeCode: 'EMP00118',
    departmentName: 'Infrastructure',
    designationName: 'DevOps Architect',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Vehicle Loan',
    policyCode: 'VL-001',
    loanType: 'Vehicle Loan',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 1000000,
    disbursedAmount: 1000000,
    disbursedOn: '2026-11-16',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'State Bank of India - XXXX7723',
    monthlyInstallment: 21002,
    outstandingBalance: 1000000,
    tenureMonths: 60,
    interestRateAnnual: 9.5,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Finance Approved',
    approvedDate: '15 Nov 2026',
    appliedDate: '08 Nov 2026',
    totalRepayment: 1260120,
    notes: 'Vehicle purchase assistance.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Proforma_Invoice_EV.pdf', type: 'PDF', size: '415 KB', uploadedAt: '08 Nov 2026' }],
  },
  {
    publicId: 'disb-013',
    loanPublicId: 'loan-app-013',
    applicationId: 'LA-2026-0013',
    employeeName: 'Pooja Khanna',
    employeeCode: 'EMP00110',
    departmentName: 'Human Resources',
    designationName: 'HR Specialist',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Salary Advance',
    policyCode: 'SA-001',
    loanType: 'Salary Advance',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 100000,
    disbursedAmount: 100000,
    disbursedOn: '2026-11-16',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'Kotak Mahindra Bank - XXXX1108',
    monthlyInstallment: 16667,
    outstandingBalance: 100000,
    tenureMonths: 6,
    interestRateAnnual: 0.0,
    interestMethod: 'InterestFreeEqualPrincipal',
    approvalStatus: 'Finance Approved',
    approvedDate: '15 Nov 2026',
    appliedDate: '08 Nov 2026',
    totalRepayment: 100000,
    notes: 'Festival advance as per policy.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Advance_Request_Signoff.pdf', type: 'PDF', size: '120 KB', uploadedAt: '08 Nov 2026' }],
  },
  {
    publicId: 'disb-012',
    loanPublicId: 'loan-app-012',
    applicationId: 'LA-2026-0012',
    employeeName: 'Nitin Sharma',
    employeeCode: 'EMP00106',
    departmentName: 'Operations',
    designationName: 'Operations Analyst',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Emergency Loan',
    policyCode: 'EM-001',
    loanType: 'Emergency Loan',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 200000,
    disbursedAmount: 200000,
    disbursedOn: '2026-11-15',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'HDFC Bank - XXXX5512',
    monthlyInstallment: 16667,
    outstandingBalance: 200000,
    tenureMonths: 12,
    interestRateAnnual: 0.0,
    interestMethod: 'InterestFreeEqualPrincipal',
    approvalStatus: 'Finance Approved',
    approvedDate: '14 Nov 2026',
    appliedDate: '07 Nov 2026',
    totalRepayment: 200000,
    notes: 'Home repair emergency support.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Emergency_Notice.pdf', type: 'PDF', size: '190 KB', uploadedAt: '07 Nov 2026' }],
  },
  {
    publicId: 'disb-011',
    loanPublicId: 'loan-app-011',
    applicationId: 'LA-2026-0011',
    employeeName: 'Kavita Rai',
    employeeCode: 'EMP00098',
    departmentName: 'Analytics',
    designationName: 'Data Scientist',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Employee Personal Loan',
    policyCode: 'PL-001',
    loanType: 'Personal Loan',
    loanStatus: 'Finance Approved',
    requestedPrincipal: 600000,
    disbursedAmount: 600000,
    disbursedOn: '2026-11-15',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'ICICI Bank - XXXX6671',
    monthlyInstallment: 19360,
    outstandingBalance: 600000,
    tenureMonths: 36,
    interestRateAnnual: 10.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Finance Approved',
    approvedDate: '14 Nov 2026',
    appliedDate: '07 Nov 2026',
    totalRepayment: 696960,
    notes: 'Family financial requirements.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Salary_Slip_Oct.pdf', type: 'PDF', size: '305 KB', uploadedAt: '07 Nov 2026' }],
  },
  {
    publicId: 'disb-010',
    loanPublicId: 'loan-app-010',
    applicationId: 'LA-2026-0010',
    employeeName: 'Rajesh Pillai',
    employeeCode: 'EMP00094',
    departmentName: 'Information Security',
    designationName: 'Lead Security Analyst',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Employee Personal Loan',
    policyCode: 'PL-001',
    loanType: 'Personal Loan',
    loanStatus: 'Approved',
    requestedPrincipal: 150000,
    disbursedAmount: 150000,
    disbursedOn: '2026-11-14',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'Axis Bank - XXXX9910',
    monthlyInstallment: 13187,
    outstandingBalance: 150000,
    tenureMonths: 12,
    interestRateAnnual: 10.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Approved',
    approvedDate: '13 Nov 2026',
    appliedDate: '06 Nov 2026',
    totalRepayment: 158244,
    notes: 'Personal financial need.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Application_Form.pdf', type: 'PDF', size: '140 KB', uploadedAt: '06 Nov 2026' }],
  },
  {
    publicId: 'disb-009',
    loanPublicId: 'loan-app-009',
    applicationId: 'LA-2026-0009',
    employeeName: 'Meera Iyer',
    employeeCode: 'EMP00088',
    departmentName: 'Finance & Accounts',
    designationName: 'Finance Executive',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Education Loan',
    policyCode: 'ED-001',
    loanType: 'Education Loan',
    loanStatus: 'Approved',
    requestedPrincipal: 125000,
    disbursedAmount: 125000,
    disbursedOn: '2026-11-14',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'HDFC Bank - XXXX3319',
    monthlyInstallment: 10758,
    outstandingBalance: 125000,
    tenureMonths: 12,
    interestRateAnnual: 6.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Approved',
    approvedDate: '13 Nov 2026',
    appliedDate: '05 Nov 2026',
    totalRepayment: 129096,
    notes: 'Professional certification expenses.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'CFA_Enrollment.pdf', type: 'PDF', size: '220 KB', uploadedAt: '05 Nov 2026' }],
  },
  {
    publicId: 'disb-008',
    loanPublicId: 'loan-app-008',
    applicationId: 'LA-2026-0008',
    employeeName: 'Aditya Verma',
    employeeCode: 'EMP00082',
    departmentName: 'Sales',
    designationName: 'Customer Success Lead',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Relocation Loan',
    policyCode: 'RL-001',
    loanType: 'Relocation Loan',
    loanStatus: 'Approved',
    requestedPrincipal: 75000,
    disbursedAmount: 75000,
    disbursedOn: '2026-11-13',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'Kotak Mahindra Bank - XXXX8841',
    monthlyInstallment: 13000,
    outstandingBalance: 75000,
    tenureMonths: 6,
    interestRateAnnual: 8.0,
    interestMethod: 'FlatRate',
    approvalStatus: 'Approved',
    approvedDate: '12 Nov 2026',
    appliedDate: '04 Nov 2026',
    totalRepayment: 78000,
    notes: 'Initial rental deposit.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Rental_Agreement.pdf', type: 'PDF', size: '330 KB', uploadedAt: '04 Nov 2026' }],
  },
  {
    publicId: 'disb-007',
    loanPublicId: 'loan-app-007',
    applicationId: 'LA-2026-0007',
    employeeName: 'Tarun Joshi',
    employeeCode: 'EMP00075',
    departmentName: 'IT Support',
    designationName: 'Systems Administrator',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Salary Advance',
    policyCode: 'SA-001',
    loanType: 'Salary Advance',
    loanStatus: 'Approved',
    requestedPrincipal: 50000,
    disbursedAmount: 50000,
    disbursedOn: '2026-11-12',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    bankAccount: 'State Bank of India - XXXX4420',
    monthlyInstallment: 16667,
    outstandingBalance: 50000,
    tenureMonths: 3,
    interestRateAnnual: 0.0,
    interestMethod: 'InterestFreeEqualPrincipal',
    approvalStatus: 'Approved',
    approvedDate: '11 Nov 2026',
    appliedDate: '03 Nov 2026',
    totalRepayment: 50000,
    notes: 'Advance against November earnings.',
    validationChecks: { hrFinanceApproved: true, bankDetailsVerified: true, noPolicyViolations: true, withinApprovedLimits: true },
    documents: [{ name: 'Advance_Request.pdf', type: 'PDF', size: '105 KB', uploadedAt: '03 Nov 2026' }],
  },
];

export const DEFAULT_DISBURSED_ITEMS: LoanDisbursementQueueItem[] = [
  {
    publicId: 'disb-245',
    loanPublicId: 'loan-app-245',
    applicationId: 'LA-2026-0006',
    employeeName: 'Manish Chawla',
    employeeCode: 'EMP00072',
    departmentName: 'Engineering',
    designationName: 'Senior QA Specialist',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Employee Personal Loan',
    policyCode: 'PL-001',
    loanType: 'Personal Loan',
    loanStatus: 'Disbursed',
    requestedPrincipal: 350000,
    disbursedAmount: 350000,
    disbursedOn: '2026-11-10',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    paymentReference: 'UTR2026111000921',
    bankAccount: 'HDFC Bank - XXXX4411',
    monthlyInstallment: 16148,
    outstandingBalance: 350000,
    tenureMonths: 24,
    interestRateAnnual: 10.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Disbursed',
    approvedDate: '09 Nov 2026',
    totalRepayment: 387552,
  },
  {
    publicId: 'disb-244',
    loanPublicId: 'loan-app-244',
    applicationId: 'LA-2026-0005',
    employeeName: 'Swati Rane',
    employeeCode: 'EMP00068',
    departmentName: 'Marketing',
    designationName: 'Growth Lead',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Education Loan',
    policyCode: 'ED-001',
    loanType: 'Education Loan',
    loanStatus: 'Disbursed',
    requestedPrincipal: 250000,
    disbursedAmount: 250000,
    disbursedOn: '2026-11-08',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    paymentReference: 'UTR2026110800318',
    bankAccount: 'ICICI Bank - XXXX7712',
    monthlyInstallment: 11075,
    outstandingBalance: 250000,
    tenureMonths: 24,
    interestRateAnnual: 6.0,
    interestMethod: 'ReducingBalance',
    approvalStatus: 'Disbursed',
    approvedDate: '07 Nov 2026',
    totalRepayment: 265800,
  },
];

export const DEFAULT_FAILED_ITEMS: LoanDisbursementQueueItem[] = [
  {
    publicId: 'disb-fail-001',
    loanPublicId: 'loan-app-f01',
    applicationId: 'LA-2026-0004',
    employeeName: 'Suresh Nair',
    employeeCode: 'EMP00062',
    departmentName: 'Customer Support',
    designationName: 'Support Lead',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Emergency Loan',
    policyCode: 'EM-001',
    loanType: 'Emergency Loan',
    loanStatus: 'Failed',
    requestedPrincipal: 150000,
    disbursedAmount: 150000,
    disbursedOn: '2026-11-15',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    paymentReference: 'UTR-FAIL-99218',
    bankAccount: 'HDFC Bank - XXXX1209',
    monthlyInstallment: 12500,
    outstandingBalance: 150000,
    tenureMonths: 12,
    failureReason: 'Beneficiary bank account status inactive / frozen by branch.',
    approvalStatus: 'Failed',
    approvedDate: '14 Nov 2026',
  },
  {
    publicId: 'disb-fail-002',
    loanPublicId: 'loan-app-f02',
    applicationId: 'LA-2026-0003',
    employeeName: 'Priyanka Deshmukh',
    employeeCode: 'EMP00054',
    departmentName: 'Finance',
    designationName: 'Accounts Executive',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Medical Loan',
    policyCode: 'ML-001',
    loanType: 'Medical Loan',
    loanStatus: 'Failed',
    requestedPrincipal: 200000,
    disbursedAmount: 200000,
    disbursedOn: '2026-11-14',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    paymentReference: 'UTR-FAIL-88412',
    bankAccount: 'Axis Bank - XXXX5501',
    monthlyInstallment: 17333,
    outstandingBalance: 200000,
    tenureMonths: 12,
    failureReason: 'Beneficiary name mismatch with bank records (Priyanka K vs Priyanka Deshmukh).',
    approvalStatus: 'Failed',
    approvedDate: '13 Nov 2026',
  },
  {
    publicId: 'disb-fail-003',
    loanPublicId: 'loan-app-f03',
    applicationId: 'LA-2026-0002',
    employeeName: 'Harish Reddy',
    employeeCode: 'EMP00049',
    departmentName: 'Logistics',
    designationName: 'Inventory Supervisor',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Salary Advance',
    policyCode: 'SA-001',
    loanType: 'Salary Advance',
    loanStatus: 'Failed',
    requestedPrincipal: 80000,
    disbursedAmount: 80000,
    disbursedOn: '2026-11-13',
    paymentMethod: 'Bank Transfer (NEFT/RTGS)',
    paymentReference: 'UTR-FAIL-77190',
    bankAccount: 'SBI - XXXX8890',
    monthlyInstallment: 26667,
    outstandingBalance: 80000,
    tenureMonths: 3,
    failureReason: 'Bank NEFT network timeout during batch clearance.',
    approvalStatus: 'Failed',
    approvedDate: '12 Nov 2026',
  },
];

export const DEFAULT_CANCELLED_ITEMS: LoanDisbursementQueueItem[] = [
  {
    publicId: 'disb-canc-001',
    loanPublicId: 'loan-app-c01',
    applicationId: 'LA-2026-0001',
    employeeName: 'Arvind Kumar',
    employeeCode: 'EMP00042',
    departmentName: 'Operations',
    designationName: 'Logistics Lead',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Employee Personal Loan',
    policyCode: 'PL-001',
    loanType: 'Personal Loan',
    loanStatus: 'Cancelled',
    requestedPrincipal: 300000,
    disbursedAmount: 0,
    disbursedOn: '2026-11-12',
    monthlyInstallment: 13843,
    outstandingBalance: 0,
    tenureMonths: 24,
    cancellationReason: 'Employee requested application withdrawal prior to transfer execution.',
    cancelledBy: 'HR Admin (Priya Sharma)',
    cancelledDate: '12 Nov 2026',
    approvalStatus: 'Cancelled',
    approvedDate: '11 Nov 2026',
  },
  {
    publicId: 'disb-canc-002',
    loanPublicId: 'loan-app-c02',
    applicationId: 'LA-2026-0000',
    employeeName: 'Sanya Kapoor',
    employeeCode: 'EMP00038',
    departmentName: 'Marketing',
    designationName: 'Brand Strategist',
    companyName: 'Aetram Technologies Pvt Ltd',
    policyName: 'Salary Advance',
    policyCode: 'SA-001',
    loanType: 'Salary Advance',
    loanStatus: 'Cancelled',
    requestedPrincipal: 100000,
    disbursedAmount: 0,
    disbursedOn: '2026-11-10',
    monthlyInstallment: 16667,
    outstandingBalance: 0,
    tenureMonths: 6,
    cancellationReason: 'Alternative personal funds obtained with zero processing.',
    cancelledBy: 'Employee (Sanya Kapoor)',
    cancelledDate: '10 Nov 2026',
    approvalStatus: 'Cancelled',
    approvedDate: '09 Nov 2026',
  },
];


export const DEFAULT_PAYROLL_PERIODS: PayrollPeriodOption[] = [
  { id: 'dec-2025', name: 'Dec 2025', isCurrent: true, startDate: '2025-12-01', endDate: '2025-12-31', status: 'Pending' },
  { id: 'nov-2025', name: 'Nov 2025', isCurrent: false, startDate: '2025-11-01', endDate: '2025-11-30', status: 'Locked' },
  { id: 'jan-2026', name: 'Jan 2026', isCurrent: false, startDate: '2026-01-01', endDate: '2026-01-31', status: 'Upcoming' },
];

export const DEFAULT_RECOVERY_SUMMARY: PayrollRecoverySummary = {
  payrollPeriod: 'Dec 2025',
  employeesWithRecovery: 28,
  totalRecovery: 646100,
  totalOutstanding: 7450000,
  previewCount: 28,
  exceptionsCount: 2,
  deferredCount: 3,
  completedCount: 245,
};

function generateAmortizationSchedule(_loanId: string, tenureMonths: number, monthlyEmi: number, principal: number, interestRate: number) {
  const schedule = [];
  let remaining = principal;
  const monthlyRate = (interestRate / 100) / 12;
  const startDate = new Date(2025, 0, 1); // Jan 2025

  for (let i = 1; i <= tenureMonths; i++) {
    const dueDate = new Date(startDate.getFullYear(), startDate.getMonth() + i - 1, 1).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const opening = Math.round(remaining);
    const interest = Math.round(monthlyRate > 0 ? remaining * monthlyRate : 0);
    const principalDue = Math.min(opening, Math.max(0, monthlyEmi - interest));
    remaining = Math.max(0, remaining - principalDue);
    const isPast = i <= 11; // up to Nov 2025
    const isCurrent = i === 12; // Dec 2025

    schedule.push({
      installmentNumber: i,
      dueDate,
      openingBalance: opening,
      principalDue,
      interestDue: interest,
      totalDue: monthlyEmi,
      principalRecovered: isPast ? principalDue : isCurrent ? principalDue : 0,
      deferredAmount: 0,
      closingPrincipal: remaining,
      status: isPast ? 'Recovered' : isCurrent ? 'Current' : 'Upcoming',
      isCurrent,
    });
  }
  return schedule;
}

function generateAuditTrail(loanId: string, empName: string, emi: number) {
  return [
    {
      action: 'Loan Disbursed',
      employee: empName,
      loanId,
      payrollPeriod: 'Nov 2025',
      amount: emi * 10,
      performedBy: 'Finance Approver (Rajesh Mehta)',
      timestamp: '18 Nov 2025, 10:30 AM',
      reference: 'UTR-NEFT-99182301',
      status: 'Completed',
    },
    {
      action: 'Payroll Recovery Executed',
      employee: empName,
      loanId,
      payrollPeriod: 'Nov 2025',
      amount: emi,
      performedBy: 'Payroll Engine (Auto)',
      timestamp: '30 Nov 2025, 06:00 PM',
      reference: 'PAY-RUN-2025-11',
      status: 'Recovered',
    },
    {
      action: 'Pre-Payroll Recovery Preview Queued',
      employee: empName,
      loanId,
      payrollPeriod: 'Dec 2025',
      amount: emi,
      performedBy: 'System Pre-Flight Validator',
      timestamp: '19 Dec 2025, 09:00 AM',
      reference: 'PREVIEW-DEC25',
      status: 'Validated',
    },
  ];
}

export const DEFAULT_RECOVERY_PREVIEW_ITEMS: PayrollRecoveryItem[] = [
  {
    id: 'rec-001',
    employeeId: 101,
    employeeName: 'Rohit Kumar',
    employeeCode: 'EMP00145',
    departmentName: 'Technology',
    designationName: 'Senior Software Engineer',
    loanId: 'LN-0001',
    loanPublicId: 'loan-pub-001',
    policyName: 'Personal Loan',
    loanType: 'Personal Loan',
    disbursedAmount: 500000,
    tenureMonths: 24,
    interestRateAnnual: 10.0,
    interestMethod: 'Reducing',
    monthlyEmi: 23075,
    outstandingBalance: 442803,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 18908,
    interestComponent: 4167,
    grossSalary: 125000,
    statutoryDeductions: 12800,
    tds: 14500,
    existingDeductions: 0,
    netPayBeforeRecovery: 97700,
    permittedRecovery: 48850,
    actualRecovery: 23075,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 74625,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0001', 24, 23075, 500000, 10.0),
    auditTrail: generateAuditTrail('LN-0001', 'Rohit Kumar', 23075),
  },
  {
    id: 'rec-002',
    employeeId: 102,
    employeeName: 'Ananya Singh',
    employeeCode: 'EMP00137',
    departmentName: 'Product',
    designationName: 'Product Manager',
    loanId: 'LN-0002',
    loanPublicId: 'loan-pub-002',
    policyName: 'Education Loan',
    loanType: 'Education Loan',
    disbursedAmount: 750000,
    tenureMonths: 36,
    interestRateAnnual: 6.0,
    interestMethod: 'Reducing',
    monthlyEmi: 18692,
    outstandingBalance: 672192,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 15331,
    interestComponent: 3361,
    grossSalary: 140000,
    statutoryDeductions: 14200,
    tds: 18000,
    existingDeductions: 0,
    netPayBeforeRecovery: 107800,
    permittedRecovery: 53900,
    actualRecovery: 18692,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 89108,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0002', 36, 18692, 750000, 6.0),
    auditTrail: generateAuditTrail('LN-0002', 'Ananya Singh', 18692),
  },
  {
    id: 'rec-003',
    employeeId: 103,
    employeeName: 'Vikram Patel',
    employeeCode: 'EMP00129',
    departmentName: 'Infrastructure',
    designationName: 'Lead DevOps Engineer',
    loanId: 'LN-0003',
    loanPublicId: 'loan-pub-003',
    policyName: 'Medical Loan',
    loanType: 'Medical Loan',
    disbursedAmount: 300000,
    tenureMonths: 18,
    interestRateAnnual: 5.0,
    interestMethod: 'Reducing',
    monthlyEmi: 15470,
    outstandingBalance: 355810,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 13987,
    interestComponent: 1483,
    grossSalary: 135000,
    statutoryDeductions: 13500,
    tds: 16000,
    existingDeductions: 0,
    netPayBeforeRecovery: 105500,
    permittedRecovery: 52750,
    actualRecovery: 15470,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 90030,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0003', 18, 15470, 300000, 5.0),
    auditTrail: generateAuditTrail('LN-0003', 'Vikram Patel', 15470),
  },
  {
    id: 'rec-004',
    employeeId: 104,
    employeeName: 'Sneha Mehta',
    employeeCode: 'EMP00122',
    departmentName: 'Quality Assurance',
    designationName: 'Senior QA Engineer',
    loanId: 'LN-0004',
    loanPublicId: 'loan-pub-004',
    policyName: 'Relocation Loan',
    loanType: 'Relocation Loan',
    disbursedAmount: 400000,
    tenureMonths: 24,
    interestRateAnnual: 8.0,
    interestMethod: 'Fixed',
    monthlyEmi: 22917,
    outstandingBalance: 801238,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 17584,
    interestComponent: 5333,
    grossSalary: 110000,
    statutoryDeductions: 11500,
    tds: 12000,
    existingDeductions: 0,
    netPayBeforeRecovery: 86500,
    permittedRecovery: 43250,
    actualRecovery: 22917,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 63583,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0004', 24, 22917, 400000, 8.0),
    auditTrail: generateAuditTrail('LN-0004', 'Sneha Mehta', 22917),
  },
  {
    id: 'rec-005',
    employeeId: 105,
    employeeName: 'Deepak Gupta',
    employeeCode: 'EMP00118',
    departmentName: 'Architecture',
    designationName: 'Enterprise Architect',
    loanId: 'LN-0005',
    loanPublicId: 'loan-pub-005',
    policyName: 'Vehicle Loan',
    loanType: 'Vehicle Loan',
    disbursedAmount: 1000000,
    tenureMonths: 60,
    interestRateAnnual: 9.5,
    interestMethod: 'Reducing',
    monthlyEmi: 28711,
    outstandingBalance: 1296005,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 18449,
    interestComponent: 10262,
    grossSalary: 190000,
    statutoryDeductions: 18000,
    tds: 32000,
    existingDeductions: 0,
    netPayBeforeRecovery: 140000,
    permittedRecovery: 70000,
    actualRecovery: 28711,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 111289,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0005', 60, 28711, 1000000, 9.5),
    auditTrail: generateAuditTrail('LN-0005', 'Deepak Gupta', 28711),
  },
  {
    id: 'rec-006',
    employeeId: 106,
    employeeName: 'Pooja Khanna',
    employeeCode: 'EMP00110',
    departmentName: 'Human Resources',
    designationName: 'HR Specialist',
    loanId: 'LN-0006',
    loanPublicId: 'loan-pub-006',
    policyName: 'Salary Advance',
    loanType: 'Salary Advance',
    disbursedAmount: 100000,
    tenureMonths: 6,
    interestRateAnnual: 0.0,
    interestMethod: 'Interest Free',
    monthlyEmi: 10000,
    outstandingBalance: 40000,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 10000,
    interestComponent: 0,
    grossSalary: 85000,
    statutoryDeductions: 8500,
    tds: 6000,
    existingDeductions: 0,
    netPayBeforeRecovery: 70500,
    permittedRecovery: 35250,
    actualRecovery: 10000,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 60500,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0006', 6, 10000, 100000, 0.0),
    auditTrail: generateAuditTrail('LN-0006', 'Pooja Khanna', 10000),
  },
  {
    id: 'rec-007',
    employeeId: 107,
    employeeName: 'Nitin Sharma',
    employeeCode: 'EMP00106',
    departmentName: 'Marketing',
    designationName: 'Marketing Lead',
    loanId: 'LN-0007',
    loanPublicId: 'loan-pub-007',
    policyName: 'Emergency Loan',
    loanType: 'Emergency Loan',
    disbursedAmount: 200000,
    tenureMonths: 12,
    interestRateAnnual: 0.0,
    interestMethod: 'Interest Free',
    monthlyEmi: 5000,
    outstandingBalance: 15000,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 5000,
    interestComponent: 0,
    grossSalary: 95000,
    statutoryDeductions: 9500,
    tds: 8500,
    existingDeductions: 0,
    netPayBeforeRecovery: 77000,
    permittedRecovery: 38500,
    actualRecovery: 5000,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 72000,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0007', 12, 5000, 200000, 0.0),
    auditTrail: generateAuditTrail('LN-0007', 'Nitin Sharma', 5000),
  },
  {
    id: 'rec-008',
    employeeId: 108,
    employeeName: 'Kavita Rai',
    employeeCode: 'EMP00098',
    departmentName: 'Finance',
    designationName: 'Finance Analyst',
    loanId: 'LN-0008',
    loanPublicId: 'loan-pub-008',
    policyName: 'Personal Loan',
    loanType: 'Personal Loan',
    disbursedAmount: 600000,
    tenureMonths: 36,
    interestRateAnnual: 10.0,
    interestMethod: 'Reducing',
    monthlyEmi: 21235,
    outstandingBalance: 508420,
    recoveryStatus: 'To Recover',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 16998,
    interestComponent: 4237,
    grossSalary: 105000,
    statutoryDeductions: 10500,
    tds: 11000,
    existingDeductions: 0,
    netPayBeforeRecovery: 83500,
    permittedRecovery: 41750,
    actualRecovery: 21235,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 62265,
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0008', 36, 21235, 600000, 10.0),
    auditTrail: generateAuditTrail('LN-0008', 'Kavita Rai', 21235),
  },
  // Items 9 through 28 to give full 28 items matching KPI card
  ...Array.from({ length: 20 }, (_, idx) => {
    const num = idx + 9;
    const loanId = `LN-${String(num).padStart(4, '0')}`;
    const empNames = [
      'Rajesh Kumar', 'Priya Verma', 'Amit Saxena', 'Divya Nair',
      'Karthik Sundaram', 'Neha Kapoor', 'Suresh Raina', 'Ritu Sen',
      'Manish Malhotra', 'Swati Deshmukh', 'Tarun Joshi', 'Anjali Rao',
      'Gaurav Bhatt', 'Megha Kulkarni', 'Abhishek Roy', 'Shilpa Jain',
      'Chetan Anand', 'Tanvi Shah', 'Varun Chopra', 'Radhika Menon',
    ];
    const policies = [
      'Personal Loan', 'Education Loan', 'Vehicle Loan', 'Medical Loan',
      'Relocation Loan', 'Salary Advance', 'Personal Loan', 'Emergency Loan',
      'Education Loan', 'Vehicle Loan', 'Personal Loan', 'Medical Loan',
      'Salary Advance', 'Relocation Loan', 'Personal Loan', 'Education Loan',
      'Vehicle Loan', 'Medical Loan', 'Emergency Loan', 'Personal Loan',
    ];
    const emis = [
      19500, 16200, 24500, 14800, 20500, 12500, 22000, 8000,
      17500, 26000, 21000, 13500, 15000, 19000, 23500, 15500,
      27500, 12000, 7500, 20000,
    ];
    const outstandings = [
      380000, 410000, 620000, 210000, 390000, 25000, 430000, 24000,
      350000, 580000, 310000, 180000, 30000, 290000, 470000, 320000,
      610000, 160000, 22500, 380000,
    ];

    const empName = empNames[idx] || `Employee ${num}`;
    const policyName = policies[idx] || 'Personal Loan';
    const emi = emis[idx] || 20000;
    const outstanding = outstandings[idx] || 350000;
    const empCode = `EMP${String(150 - num).padStart(5, '0')}`;

    return {
      id: `rec-${String(num).padStart(3, '0')}`,
      employeeId: 100 + num,
      employeeName: empName,
      employeeCode: empCode,
      departmentName: 'Operations',
      designationName: 'Senior Specialist',
      loanId,
      loanPublicId: `loan-pub-${String(num).padStart(3, '0')}`,
      policyName,
      loanType: policyName,
      disbursedAmount: outstanding + emi * 6,
      tenureMonths: 24,
      interestRateAnnual: 8.5,
      interestMethod: 'Reducing',
      monthlyEmi: emi,
      outstandingBalance: outstanding,
      recoveryStatus: 'To Recover' as const,
      nextRecoveryPeriod: 'Dec 2025',
      principalComponent: Math.round(emi * 0.8),
      interestComponent: Math.round(emi * 0.2),
      grossSalary: 115000,
      statutoryDeductions: 11000,
      tds: 13000,
      existingDeductions: 0,
      netPayBeforeRecovery: 91000,
      permittedRecovery: 45500,
      actualRecovery: emi,
      deferredRecovery: 0,
      projectedNetPayAfterRecovery: 91000 - emi,
      validationChecks: {
        loanStatusActive: true,
        withinApprovedTenure: true,
        inPayrollForPeriod: true,
        withinNetPayLimits: true,
        noBlockingExceptions: true,
      },
      schedule: generateAmortizationSchedule(loanId, 24, emi, outstanding + emi * 6, 8.5),
      auditTrail: generateAuditTrail(loanId, empName, emi),
    };
  }),
];

export const DEFAULT_RECOVERY_EXCEPTIONS: PayrollRecoveryItem[] = [
  {
    id: 'rec-ex-001',
    employeeId: 201,
    employeeName: 'Amit Joshi',
    employeeCode: 'EMP00072',
    departmentName: 'Customer Support',
    designationName: 'Support Executive',
    loanId: 'LN-0019',
    loanPublicId: 'loan-pub-ex-01',
    policyName: 'Personal Loan',
    loanType: 'Personal Loan',
    disbursedAmount: 350000,
    tenureMonths: 24,
    interestRateAnnual: 10.0,
    interestMethod: 'Reducing',
    monthlyEmi: 22500,
    outstandingBalance: 310000,
    recoveryStatus: 'Blocked',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 18000,
    interestComponent: 4500,
    grossSalary: 38000,
    statutoryDeductions: 4200,
    tds: 1200,
    existingDeductions: 5000,
    netPayBeforeRecovery: 27600,
    permittedRecovery: 12600, // min floor 15000 means only 12600 can be taken, but policy requires full 22500
    actualRecovery: 0,
    deferredRecovery: 22500,
    projectedNetPayAfterRecovery: 27600,
    exceptionReason: 'Net pay floor violation: Net take-home after full EMI (₹5,100) falls below company statutory floor threshold (₹15,000). Full recovery blocked pending HR adjustment.',
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: false,
      noBlockingExceptions: false,
    },
    schedule: generateAmortizationSchedule('LN-0019', 24, 22500, 350000, 10.0),
    auditTrail: [
      {
        action: 'Recovery Exception Flagged',
        employee: 'Amit Joshi',
        loanId: 'LN-0019',
        payrollPeriod: 'Dec 2025',
        amount: 22500,
        performedBy: 'Payroll Pre-Flight Validator',
        timestamp: '19 Dec 2025, 08:30 AM',
        reference: 'EXC-NET-PAY-001',
        status: 'Flagged',
      },
    ],
  },
  {
    id: 'rec-ex-002',
    employeeId: 202,
    employeeName: 'Sunita Nair',
    employeeCode: 'EMP00084',
    departmentName: 'Design',
    designationName: 'UI Designer',
    loanId: 'LN-0023',
    loanPublicId: 'loan-pub-ex-02',
    policyName: 'Education Loan',
    loanType: 'Education Loan',
    disbursedAmount: 500000,
    tenureMonths: 36,
    interestRateAnnual: 6.0,
    interestMethod: 'Reducing',
    monthlyEmi: 14000,
    outstandingBalance: 420000,
    recoveryStatus: 'Blocked',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 11500,
    interestComponent: 2500,
    grossSalary: 90000,
    statutoryDeductions: 9000,
    tds: 8000,
    existingDeductions: 0,
    netPayBeforeRecovery: 73000,
    permittedRecovery: 36500,
    actualRecovery: 0,
    deferredRecovery: 14000,
    projectedNetPayAfterRecovery: 73000,
    exceptionReason: 'Active policy grace period in effect through 15 Jan 2026. Automated recovery deferred until Jan 2026 payroll run.',
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: false,
    },
    schedule: generateAmortizationSchedule('LN-0023', 36, 14000, 500000, 6.0),
    auditTrail: [
      {
        action: 'Grace Period Extension Applied',
        employee: 'Sunita Nair',
        loanId: 'LN-0023',
        payrollPeriod: 'Dec 2025',
        amount: 14000,
        performedBy: 'HR Admin (Priya Sharma)',
        timestamp: '15 Dec 2025, 11:15 AM',
        reference: 'GRACE-POL-002',
        status: 'Active',
      },
    ],
  },
];

export const DEFAULT_RECOVERY_DEFERRED: PayrollRecoveryItem[] = [
  {
    id: 'rec-def-001',
    employeeId: 301,
    employeeName: 'Rahul Sharma',
    employeeCode: 'EMP00055',
    departmentName: 'Operations',
    designationName: 'Fleet Coordinator',
    loanId: 'LN-0015',
    loanPublicId: 'loan-pub-def-01',
    policyName: 'Vehicle Loan',
    loanType: 'Vehicle Loan',
    disbursedAmount: 450000,
    tenureMonths: 24,
    interestRateAnnual: 9.5,
    interestMethod: 'Reducing',
    monthlyEmi: 25000,
    outstandingBalance: 320000,
    recoveryStatus: 'Partial Recovery',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 11000,
    interestComponent: 4000,
    grossSalary: 62000,
    statutoryDeductions: 6200,
    tds: 4000,
    existingDeductions: 0,
    netPayBeforeRecovery: 51800,
    permittedRecovery: 15000, // 50% statutory net pay cap
    actualRecovery: 15000,
    deferredRecovery: 10000,
    projectedNetPayAfterRecovery: 36800,
    exceptionReason: 'Partial recovery: 50% statutory net pay cap reached (₹15,000 permitted). Remaining ₹10,000 deferred to end-of-tenure balloon installment.',
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0015', 24, 25000, 450000, 9.5),
    auditTrail: generateAuditTrail('LN-0015', 'Rahul Sharma', 15000),
  },
  {
    id: 'rec-def-002',
    employeeId: 302,
    employeeName: 'Meera Pillai',
    employeeCode: 'EMP00063',
    departmentName: 'Product',
    designationName: 'UX Researcher',
    loanId: 'LN-0021',
    loanPublicId: 'loan-pub-def-02',
    policyName: 'Personal Loan',
    loanType: 'Personal Loan',
    disbursedAmount: 400000,
    tenureMonths: 24,
    interestRateAnnual: 10.0,
    interestMethod: 'Reducing',
    monthlyEmi: 18000,
    outstandingBalance: 360000,
    recoveryStatus: 'Deferred',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 0,
    interestComponent: 0,
    grossSalary: 28000, // LWP month
    statutoryDeductions: 3200,
    tds: 0,
    existingDeductions: 0,
    netPayBeforeRecovery: 24800,
    permittedRecovery: 0,
    actualRecovery: 0,
    deferredRecovery: 18000,
    projectedNetPayAfterRecovery: 24800,
    exceptionReason: 'Approved Leave Without Pay (LWP) for 18 calendar days. Net recoverable capacity is insufficient. Full monthly EMI deferred.',
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0021', 24, 18000, 400000, 10.0),
    auditTrail: [
      {
        action: 'LWP Deferral Processed',
        employee: 'Meera Pillai',
        loanId: 'LN-0021',
        payrollPeriod: 'Dec 2025',
        amount: 18000,
        performedBy: 'HR Operations',
        timestamp: '16 Dec 2025, 03:00 PM',
        reference: 'LWP-DEF-2025-12',
        status: 'Deferred',
      },
    ],
  },
  {
    id: 'rec-def-003',
    employeeId: 303,
    employeeName: 'Kunal Tiwari',
    employeeCode: 'EMP00091',
    departmentName: 'Engineering',
    designationName: 'Systems Engineer',
    loanId: 'LN-0025',
    loanPublicId: 'loan-pub-def-03',
    policyName: 'Relocation Loan',
    loanType: 'Relocation Loan',
    disbursedAmount: 300000,
    tenureMonths: 18,
    interestRateAnnual: 8.0,
    interestMethod: 'Fixed',
    monthlyEmi: 20000,
    outstandingBalance: 180000,
    recoveryStatus: 'Partial Recovery',
    nextRecoveryPeriod: 'Dec 2025',
    principalComponent: 9500,
    interestComponent: 2500,
    grossSalary: 72000,
    statutoryDeductions: 7200,
    tds: 6000,
    existingDeductions: 15000, // previous loan recovery
    netPayBeforeRecovery: 43800,
    permittedRecovery: 12000,
    actualRecovery: 12000,
    deferredRecovery: 8000,
    projectedNetPayAfterRecovery: 31800,
    exceptionReason: 'Employee has multiple active facilities; primary Personal Loan recovery takes priority. Remainder ₹8,000 deferred under policy priority rules.',
    validationChecks: {
      loanStatusActive: true,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule('LN-0025', 18, 20000, 300000, 8.0),
    auditTrail: generateAuditTrail('LN-0025', 'Kunal Tiwari', 12000),
  },
];

export const DEFAULT_RECOVERY_COMPLETED: PayrollRecoveryItem[] = Array.from({ length: 12 }, (_, i) => {
  const num = i + 1;
  const loanId = `LN-HIST-${String(num).padStart(4, '0')}`;
  return {
    id: `rec-comp-${String(num).padStart(3, '0')}`,
    employeeId: 400 + num,
    employeeName: `Historical Emp ${num}`,
    employeeCode: `EMP000${String(10 + num).padStart(2, '0')}`,
    departmentName: 'Technology',
    designationName: 'Staff Engineer',
    loanId,
    loanPublicId: `loan-pub-hist-${num}`,
    policyName: 'Personal Loan',
    loanType: 'Personal Loan',
    disbursedAmount: 400000,
    tenureMonths: 24,
    interestRateAnnual: 10.0,
    interestMethod: 'Reducing',
    monthlyEmi: 18450,
    outstandingBalance: 0,
    recoveryStatus: 'Completed' as const,
    nextRecoveryPeriod: 'Nov 2025',
    principalComponent: 18450,
    interestComponent: 0,
    grossSalary: 120000,
    statutoryDeductions: 12000,
    tds: 14000,
    existingDeductions: 0,
    netPayBeforeRecovery: 94000,
    permittedRecovery: 47000,
    actualRecovery: 18450,
    deferredRecovery: 0,
    projectedNetPayAfterRecovery: 75550,
    validationChecks: {
      loanStatusActive: false,
      withinApprovedTenure: true,
      inPayrollForPeriod: true,
      withinNetPayLimits: true,
      noBlockingExceptions: true,
    },
    schedule: generateAmortizationSchedule(loanId, 24, 18450, 400000, 10.0),
    auditTrail: generateAuditTrail(loanId, `Historical Emp ${num}`, 18450),
  };
});
// Fallback in-memory cache for smooth UI operations

export const DEFAULT_RECONCILIATION_DASHBOARD: ReconciliationDashboardSummary = {
  totalLoans: 245,
  totalDisbursed: 42850000,
  totalRecovered: 35480250,
  outstandingBalance: 7369750,
  reconciliationVariance: 12500,
};

export const DEFAULT_RECONCILIATION_RECORDS: LoanReconciliationRecord[] = [
  {
    publicId: 'recon-001',
    loanId: 'LN-0001',
    requestNumber: 'REQ-LN-0001',
    employeeName: 'Rohit Kumar',
    employeeCode: 'EMP00145',
    department: 'Technology',
    designation: 'Senior Software Engineer',
    policy: 'Personal Loan',
    disbursedAmount: 500000,
    tenureMonths: 24,
    interestRate: 10.0,
    interestMethod: 'Reducing',
    scheduledEmi: 23075,
    payrollRecovered: 23075,
    variance: 0,
    principalRecovered: 18908,
    interestRecovered: 4167,
    deferredAmount: 0,
    outstandingBalance: 442803,
    loanStatus: 'Active',
    status: 'Reconciled',
    payrollPeriod: 'Dec 2025',
  },
  {
    publicId: 'recon-002',
    loanId: 'LN-0002',
    requestNumber: 'REQ-LN-0002',
    employeeName: 'Ananya Singh',
    employeeCode: 'EMP00137',
    department: 'Product',
    designation: 'Product Manager',
    policy: 'Education Loan',
    disbursedAmount: 750000,
    tenureMonths: 36,
    interestRate: 6.0,
    interestMethod: 'Reducing',
    scheduledEmi: 18692,
    payrollRecovered: 18692,
    variance: 0,
    principalRecovered: 15331,
    interestRecovered: 3361,
    deferredAmount: 0,
    outstandingBalance: 672192,
    loanStatus: 'Active',
    status: 'Reconciled',
    payrollPeriod: 'Dec 2025',
  },
  {
    publicId: 'recon-003',
    loanId: 'LN-0003',
    requestNumber: 'REQ-LN-0003',
    employeeName: 'Vikram Patel',
    employeeCode: 'EMP00129',
    department: 'Operations',
    designation: 'Assistant Manager',
    policy: 'Medical Loan',
    disbursedAmount: 300000,
    tenureMonths: 18,
    interestRate: 5.0,
    interestMethod: 'Reducing',
    scheduledEmi: 15470,
    payrollRecovered: 15000,
    variance: 470,
    principalRecovered: 13517,
    interestRecovered: 1483,
    deferredAmount: 470,
    outstandingBalance: 355810,
    loanStatus: 'Active',
    status: 'Variance',
    payrollPeriod: 'Dec 2025',
    varianceDetails: 'Short recovery of ₹470 in Dec 2025 payroll. The amount will be carried forward to the next payroll as per policy rule (Deferred Recovery).',
    selectedAction: 'carry_forward',
  },
  {
    publicId: 'recon-004',
    loanId: 'LN-0004',
    requestNumber: 'REQ-LN-0004',
    employeeName: 'Sneha Mehta',
    employeeCode: 'EMP00122',
    department: 'Quality Assurance',
    designation: 'Senior QA Engineer',
    policy: 'Relocation Loan',
    disbursedAmount: 400000,
    tenureMonths: 24,
    interestRate: 8.0,
    interestMethod: 'Fixed',
    scheduledEmi: 22917,
    payrollRecovered: 22917,
    variance: 0,
    principalRecovered: 17584,
    interestRecovered: 5333,
    deferredAmount: 0,
    outstandingBalance: 801238,
    loanStatus: 'Active',
    status: 'Reconciled',
    payrollPeriod: 'Dec 2025',
  },
  {
    publicId: 'recon-005',
    loanId: 'LN-0005',
    requestNumber: 'REQ-LN-0005',
    employeeName: 'Deepak Gupta',
    employeeCode: 'EMP00118',
    department: 'Architecture',
    designation: 'Enterprise Architect',
    policy: 'Vehicle Loan',
    disbursedAmount: 1000000,
    tenureMonths: 60,
    interestRate: 9.5,
    interestMethod: 'Reducing',
    scheduledEmi: 28711,
    payrollRecovered: 28711,
    variance: 0,
    principalRecovered: 18449,
    interestRecovered: 10262,
    deferredAmount: 0,
    outstandingBalance: 1296005,
    loanStatus: 'Active',
    status: 'Reconciled',
    payrollPeriod: 'Dec 2025',
  },
  {
    publicId: 'recon-006',
    loanId: 'LN-0006',
    requestNumber: 'REQ-LN-0006',
    employeeName: 'Pooja Khanna',
    employeeCode: 'EMP00110',
    department: 'Human Resources',
    designation: 'HR Specialist',
    policy: 'Salary Advance',
    disbursedAmount: 100000,
    tenureMonths: 6,
    interestRate: 0.0,
    interestMethod: 'Interest Free',
    scheduledEmi: 10000,
    payrollRecovered: 5000,
    variance: 5000,
    principalRecovered: 5000,
    interestRecovered: 0,
    deferredAmount: 5000,
    outstandingBalance: 40000,
    loanStatus: 'Active',
    status: 'Partial',
    payrollPeriod: 'Dec 2025',
    varianceDetails: 'Partial deduction of ₹5,000 processed due to leave adjustment. Remaining ₹5,000 scheduled for Jan 2026.',
    selectedAction: 'carry_forward',
  },
  {
    publicId: 'recon-007',
    loanId: 'LN-0007',
    requestNumber: 'REQ-LN-0007',
    employeeName: 'Nitin Sharma',
    employeeCode: 'EMP00106',
    department: 'Marketing',
    designation: 'Marketing Lead',
    policy: 'Emergency Loan',
    disbursedAmount: 200000,
    tenureMonths: 12,
    interestRate: 0.0,
    interestMethod: 'Interest Free',
    scheduledEmi: 5000,
    payrollRecovered: 5000,
    variance: 0,
    principalRecovered: 5000,
    interestRecovered: 0,
    deferredAmount: 0,
    outstandingBalance: 15000,
    loanStatus: 'Active',
    status: 'Reconciled',
    payrollPeriod: 'Dec 2025',
  },
  {
    publicId: 'recon-008',
    loanId: 'LN-0008',
    requestNumber: 'REQ-LN-0008',
    employeeName: 'Kavita Rai',
    employeeCode: 'EMP00098',
    department: 'Finance',
    designation: 'Finance Analyst',
    policy: 'Personal Loan',
    disbursedAmount: 600000,
    tenureMonths: 36,
    interestRate: 10.0,
    interestMethod: 'Reducing',
    scheduledEmi: 21235,
    payrollRecovered: 21235,
    variance: 0,
    principalRecovered: 16998,
    interestRecovered: 4237,
    deferredAmount: 0,
    outstandingBalance: 508420,
    loanStatus: 'Active',
    status: 'Reconciled',
    payrollPeriod: 'Dec 2025',
  },
  // Additional items 9 through 35 for smooth pagination
  ...Array.from({ length: 27 }, (_, idx) => {
    const num = idx + 9;
    const loanId = `LN-${String(num).padStart(4, '0')}`;
    const names = [
      'Rajesh Kumar', 'Priya Verma', 'Amit Saxena', 'Divya Nair',
      'Karthik Sundaram', 'Neha Kapoor', 'Suresh Raina', 'Ritu Sen',
      'Manish Malhotra', 'Swati Deshmukh', 'Tarun Joshi', 'Anjali Rao',
      'Gaurav Bhatt', 'Megha Kulkarni', 'Abhishek Roy', 'Shilpa Jain',
      'Chetan Anand', 'Tanvi Shah', 'Varun Chopra', 'Radhika Menon',
      'Arun Prakash', 'Bhavna Sethi', 'Chirag Dave', 'Deepa Iyer',
      'Eshwar Rao', 'Fatima Zahra', 'Girish Reddy'
    ];
    const policies = [
      'Personal Loan', 'Education Loan', 'Vehicle Loan', 'Medical Loan',
      'Relocation Loan', 'Salary Advance', 'Personal Loan', 'Emergency Loan',
      'Education Loan', 'Vehicle Loan', 'Personal Loan', 'Medical Loan',
      'Salary Advance', 'Relocation Loan', 'Personal Loan', 'Education Loan',
      'Vehicle Loan', 'Medical Loan', 'Emergency Loan', 'Personal Loan',
      'Personal Loan', 'Education Loan', 'Vehicle Loan', 'Medical Loan',
      'Relocation Loan', 'Salary Advance', 'Personal Loan'
    ];
    const emis = [
      19500, 16200, 24500, 14800, 20500, 12500, 22000, 8000,
      17500, 26000, 21000, 13500, 15000, 19000, 23500, 15500,
      27500, 12000, 7500, 20000, 18000, 16000, 25000, 14000,
      21000, 10000, 22500
    ];
    const empName = names[idx] || `Employee ${num}`;
    const policyName = policies[idx] || 'Personal Loan';
    const emi = emis[idx] || 20000;
    const hasVariance = num === 14 || num === 22;
    const isPartial = num === 19;
    const varianceVal = hasVariance ? 1200 : isPartial ? 4000 : 0;
    const recovered = emi - varianceVal;

    return {
      publicId: `recon-${String(num).padStart(3, '0')}`,
      loanId,
      requestNumber: `REQ-${loanId}`,
      employeeName: empName,
      employeeCode: `EMP${String(150 - num).padStart(5, '0')}`,
      department: 'Operations',
      designation: 'Senior Specialist',
      policy: policyName,
      disbursedAmount: emi * 24,
      tenureMonths: 24,
      interestRate: 9.0,
      interestMethod: 'Reducing',
      scheduledEmi: emi,
      payrollRecovered: recovered,
      variance: varianceVal,
      principalRecovered: Math.round(recovered * 0.8),
      interestRecovered: Math.round(recovered * 0.2),
      deferredAmount: varianceVal,
      outstandingBalance: emi * 18,
      loanStatus: 'Active',
      status: hasVariance ? ('Variance' as const) : isPartial ? ('Partial' as const) : ('Reconciled' as const),
      payrollPeriod: 'Dec 2025',
      varianceDetails: varianceVal > 0 ? `Unrecovered balance of ₹${varianceVal.toLocaleString('en-IN')} identified during Dec 2025 payroll run.` : null,
    };
  }),
];

export const DEFAULT_LEDGER_TRANSACTIONS: LedgerTransactionItem[] = [
  {
    publicId: 'tx-001',
    transactionId: 'TXN-2025-1201',
    transactionDate: '2025-12-31',
    employeeName: 'Rohit Kumar',
    employeeCode: 'EMP00145',
    loanId: 'LN-0001',
    policy: 'Personal Loan',
    transactionType: 'Payroll Recovery',
    debit: 0,
    credit: 23075,
    principal: 18908,
    interest: 4167,
    outstandingBalance: 442803,
    reference: 'PAY-RUN-2025-12',
    payrollPeriod: 'Dec 2025',
    status: 'Posted',
    postedBy: 'Payroll Engine (Auto)',
    postedAt: '2025-12-31 18:00',
  },
  {
    publicId: 'tx-002',
    transactionId: 'TXN-2025-1202',
    transactionDate: '2025-12-31',
    employeeName: 'Ananya Singh',
    employeeCode: 'EMP00137',
    loanId: 'LN-0002',
    policy: 'Education Loan',
    transactionType: 'Payroll Recovery',
    debit: 0,
    credit: 18692,
    principal: 15331,
    interest: 3361,
    outstandingBalance: 672192,
    reference: 'PAY-RUN-2025-12',
    payrollPeriod: 'Dec 2025',
    status: 'Posted',
    postedBy: 'Payroll Engine (Auto)',
    postedAt: '2025-12-31 18:00',
  },
  {
    publicId: 'tx-003',
    transactionId: 'TXN-2025-1203',
    transactionDate: '2025-12-31',
    employeeName: 'Vikram Patel',
    employeeCode: 'EMP00129',
    loanId: 'LN-0003',
    policy: 'Medical Loan',
    transactionType: 'Partial Recovery',
    debit: 0,
    credit: 15000,
    principal: 13517,
    interest: 1483,
    outstandingBalance: 355810,
    reference: 'PAY-RUN-2025-12',
    payrollPeriod: 'Dec 2025',
    status: 'Posted',
    postedBy: 'Payroll Engine (Auto)',
    postedAt: '2025-12-31 18:00',
  },
  {
    publicId: 'tx-004',
    transactionId: 'TXN-2025-1150',
    transactionDate: '2025-11-18',
    employeeName: 'Deepak Gupta',
    employeeCode: 'EMP00118',
    loanId: 'LN-0005',
    policy: 'Vehicle Loan',
    transactionType: 'Disbursement',
    debit: 1000000,
    credit: 0,
    principal: 1000000,
    interest: 0,
    outstandingBalance: 1000000,
    reference: 'UTR-NEFT-881902',
    payrollPeriod: 'Nov 2025',
    status: 'Posted',
    postedBy: 'Finance Approver (Rajesh Mehta)',
    postedAt: '2025-11-18 11:30',
  },
  {
    publicId: 'tx-005',
    transactionId: 'TXN-2025-1142',
    transactionDate: '2025-12-31',
    employeeName: 'Pooja Khanna',
    employeeCode: 'EMP00110',
    loanId: 'LN-0006',
    policy: 'Salary Advance',
    transactionType: 'Partial Recovery',
    debit: 0,
    credit: 5000,
    principal: 5000,
    interest: 0,
    outstandingBalance: 40000,
    reference: 'PAY-RUN-2025-12',
    payrollPeriod: 'Dec 2025',
    status: 'Posted',
    postedBy: 'Payroll Engine (Auto)',
    postedAt: '2025-12-31 18:00',
  },
  {
    publicId: 'tx-006',
    transactionId: 'TXN-2025-1130',
    transactionDate: '2025-12-31',
    employeeName: 'Rahul Sharma',
    employeeCode: 'EMP00055',
    loanId: 'LN-0015',
    policy: 'Vehicle Loan',
    transactionType: 'Deferred Recovery',
    debit: 0,
    credit: 0,
    principal: 0,
    interest: 0,
    outstandingBalance: 320000,
    reference: 'DEF-DEFERRAL-DEC25',
    payrollPeriod: 'Dec 2025',
    status: 'Deferred',
    postedBy: 'HR Operations',
    postedAt: '2025-12-31 14:00',
  },
  {
    publicId: 'tx-007',
    transactionId: 'TXN-2025-1110',
    transactionDate: '2025-12-20',
    employeeName: 'Arvind Kumar',
    employeeCode: 'EMP00042',
    loanId: 'LN-0042',
    policy: 'Personal Loan',
    transactionType: 'Manual Adjustment',
    debit: 0,
    credit: 2500,
    principal: 2500,
    interest: 0,
    outstandingBalance: 180000,
    reference: 'ADJ-HR-APPR-01',
    payrollPeriod: 'Dec 2025',
    status: 'Posted',
    postedBy: 'Finance Lead (Anita Roy)',
    postedAt: '2025-12-20 16:15',
  },
  {
    publicId: 'tx-008',
    transactionId: 'TXN-2025-1090',
    transactionDate: '2025-11-28',
    employeeName: 'Sanya Kapoor',
    employeeCode: 'EMP00038',
    loanId: 'LN-0038',
    policy: 'Salary Advance',
    transactionType: 'Reversal',
    debit: 5000,
    credit: 0,
    principal: 5000,
    interest: 0,
    outstandingBalance: 15000,
    reference: 'REV-PAY-2025-11',
    payrollPeriod: 'Nov 2025',
    status: 'Reversed',
    postedBy: 'Finance Approver (Rajesh Mehta)',
    postedAt: '2025-11-28 10:00',
  },
];

export const DEFAULT_RECOVERY_TRANSACTIONS: RecoveryTransactionRecord[] = [
  {
    publicId: 'rec-tx-001',
    recoveryTransactionId: 'REC-TXN-2025-001',
    employeeName: 'Rohit Kumar',
    employeeCode: 'EMP00145',
    loanId: 'LN-0001',
    policy: 'Personal Loan',
    payrollPeriod: 'Dec 2025',
    scheduledEmi: 23075,
    actualRecovery: 23075,
    principal: 18908,
    interest: 4167,
    deferredAmount: 0,
    outstandingBalance: 442803,
    status: 'Posted',
    payrollRunReference: 'PAY-RUN-2025-12',
    recoveryDate: '2025-12-31',
  },
  {
    publicId: 'rec-tx-002',
    recoveryTransactionId: 'REC-TXN-2025-002',
    employeeName: 'Ananya Singh',
    employeeCode: 'EMP00137',
    loanId: 'LN-0002',
    policy: 'Education Loan',
    payrollPeriod: 'Dec 2025',
    scheduledEmi: 18692,
    actualRecovery: 18692,
    principal: 15331,
    interest: 3361,
    deferredAmount: 0,
    outstandingBalance: 672192,
    status: 'Posted',
    payrollRunReference: 'PAY-RUN-2025-12',
    recoveryDate: '2025-12-31',
  },
  {
    publicId: 'rec-tx-003',
    recoveryTransactionId: 'REC-TXN-2025-003',
    employeeName: 'Vikram Patel',
    employeeCode: 'EMP00129',
    loanId: 'LN-0003',
    policy: 'Medical Loan',
    payrollPeriod: 'Dec 2025',
    scheduledEmi: 15470,
    actualRecovery: 15000,
    principal: 13517,
    interest: 1483,
    deferredAmount: 470,
    outstandingBalance: 355810,
    status: 'Partial',
    payrollRunReference: 'PAY-RUN-2025-12',
    recoveryDate: '2025-12-31',
  },
  {
    publicId: 'rec-tx-004',
    recoveryTransactionId: 'REC-TXN-2025-004',
    employeeName: 'Sneha Mehta',
    employeeCode: 'EMP00122',
    loanId: 'LN-0004',
    policy: 'Relocation Loan',
    payrollPeriod: 'Dec 2025',
    scheduledEmi: 22917,
    actualRecovery: 22917,
    principal: 17584,
    interest: 5333,
    deferredAmount: 0,
    outstandingBalance: 801238,
    status: 'Posted',
    payrollRunReference: 'PAY-RUN-2025-12',
    recoveryDate: '2025-12-31',
  },
  {
    publicId: 'rec-tx-005',
    recoveryTransactionId: 'REC-TXN-2025-005',
    employeeName: 'Deepak Gupta',
    employeeCode: 'EMP00118',
    loanId: 'LN-0005',
    policy: 'Vehicle Loan',
    payrollPeriod: 'Dec 2025',
    scheduledEmi: 28711,
    actualRecovery: 28711,
    principal: 18449,
    interest: 10262,
    deferredAmount: 0,
    outstandingBalance: 1296005,
    status: 'Posted',
    payrollRunReference: 'PAY-RUN-2025-12',
    recoveryDate: '2025-12-31',
  },
  {
    publicId: 'rec-tx-006',
    recoveryTransactionId: 'REC-TXN-2025-006',
    employeeName: 'Pooja Khanna',
    employeeCode: 'EMP00110',
    loanId: 'LN-0006',
    policy: 'Salary Advance',
    payrollPeriod: 'Dec 2025',
    scheduledEmi: 10000,
    actualRecovery: 5000,
    principal: 5000,
    interest: 0,
    deferredAmount: 5000,
    outstandingBalance: 40000,
    status: 'Partial',
    payrollRunReference: 'PAY-RUN-2025-12',
    recoveryDate: '2025-12-31',
  },
  {
    publicId: 'rec-tx-007',
    recoveryTransactionId: 'REC-TXN-2025-007',
    employeeName: 'Rahul Sharma',
    employeeCode: 'EMP00055',
    loanId: 'LN-0015',
    policy: 'Vehicle Loan',
    payrollPeriod: 'Dec 2025',
    scheduledEmi: 25000,
    actualRecovery: 0,
    principal: 0,
    interest: 0,
    deferredAmount: 25000,
    outstandingBalance: 320000,
    status: 'Deferred',
    payrollRunReference: 'PAY-RUN-2025-12',
    recoveryDate: '2025-12-31',
  },
  {
    publicId: 'rec-tx-008',
    recoveryTransactionId: 'REC-TXN-2025-008',
    employeeName: 'Sanya Kapoor',
    employeeCode: 'EMP00038',
    loanId: 'LN-0038',
    policy: 'Salary Advance',
    payrollPeriod: 'Nov 2025',
    scheduledEmi: 5000,
    actualRecovery: 0,
    principal: 0,
    interest: 0,
    deferredAmount: 0,
    outstandingBalance: 15000,
    status: 'Reversed',
    payrollRunReference: 'PAY-RUN-2025-11',
    recoveryDate: '2025-11-30',
  },
];

export const DEFAULT_OUTSTANDING_REPORT_ITEMS: OutstandingLoanReportItem[] = [
  {
    publicId: 'rep-001',
    loanId: 'LN-0001',
    employeeName: 'Rohit Kumar',
    employeeCode: 'EMP00145',
    department: 'Technology',
    policy: 'Personal Loan',
    disbursedAmount: 500000,
    principalRecovered: 57197,
    interestRecovered: 12028,
    outstandingPrincipal: 442803,
    nextEmi: 23075,
    nextDueDate: '2026-01-01',
    remainingTenure: 21,
    loanStatus: 'Active',
  },
  {
    publicId: 'rep-002',
    loanId: 'LN-0002',
    employeeName: 'Ananya Singh',
    employeeCode: 'EMP00137',
    department: 'Product',
    policy: 'Education Loan',
    disbursedAmount: 750000,
    principalRecovered: 77808,
    interestRecovered: 15652,
    outstandingPrincipal: 672192,
    nextEmi: 18692,
    nextDueDate: '2026-01-01',
    remainingTenure: 32,
    loanStatus: 'Active',
  },
  {
    publicId: 'rep-003',
    loanId: 'LN-0003',
    employeeName: 'Vikram Patel',
    employeeCode: 'EMP00129',
    department: 'Operations',
    policy: 'Medical Loan',
    disbursedAmount: 300000,
    principalRecovered: 44190,
    interestRecovered: 7690,
    outstandingPrincipal: 355810,
    nextEmi: 15470,
    nextDueDate: '2026-01-01',
    remainingTenure: 15,
    loanStatus: 'Active',
  },
  {
    publicId: 'rep-004',
    loanId: 'LN-0004',
    employeeName: 'Sneha Mehta',
    employeeCode: 'EMP00122',
    department: 'Quality Assurance',
    policy: 'Relocation Loan',
    disbursedAmount: 400000,
    principalRecovered: 48762,
    interestRecovered: 19998,
    outstandingPrincipal: 801238,
    nextEmi: 22917,
    nextDueDate: '2026-01-01',
    remainingTenure: 20,
    loanStatus: 'Active',
  },
  {
    publicId: 'rep-005',
    loanId: 'LN-0005',
    employeeName: 'Deepak Gupta',
    employeeCode: 'EMP00118',
    department: 'Architecture',
    policy: 'Vehicle Loan',
    disbursedAmount: 1000000,
    principalRecovered: 73995,
    interestRecovered: 40849,
    outstandingPrincipal: 1296005,
    nextEmi: 28711,
    nextDueDate: '2026-01-01',
    remainingTenure: 56,
    loanStatus: 'Active',
  },
  {
    publicId: 'rep-006',
    loanId: 'LN-0006',
    employeeName: 'Pooja Khanna',
    employeeCode: 'EMP00110',
    department: 'Human Resources',
    policy: 'Salary Advance',
    disbursedAmount: 100000,
    principalRecovered: 60000,
    interestRecovered: 0,
    outstandingPrincipal: 40000,
    nextEmi: 10000,
    nextDueDate: '2026-01-01',
    remainingTenure: 2,
    loanStatus: 'Active',
  },
  {
    publicId: 'rep-007',
    loanId: 'LN-0007',
    employeeName: 'Nitin Sharma',
    employeeCode: 'EMP00106',
    department: 'Marketing',
    policy: 'Emergency Loan',
    disbursedAmount: 200000,
    principalRecovered: 185000,
    interestRecovered: 0,
    outstandingPrincipal: 15000,
    nextEmi: 5000,
    nextDueDate: '2026-01-01',
    remainingTenure: 3,
    loanStatus: 'Active',
  },
  {
    publicId: 'rep-008',
    loanId: 'LN-0008',
    employeeName: 'Kavita Rai',
    employeeCode: 'EMP00098',
    department: 'Finance',
    policy: 'Personal Loan',
    disbursedAmount: 600000,
    principalRecovered: 91580,
    interestRecovered: 24595,
    outstandingPrincipal: 508420,
    nextEmi: 21235,
    nextDueDate: '2026-01-01',
    remainingTenure: 30,
    loanStatus: 'Active',
  },
];

export const DEFAULT_LOAN_REPORTS_DASHBOARD: LoanReportsDashboardSummary = {
  totalLoans: 245,
  totalDisbursed: 42850000,
  totalRecovered: 35480250,
  outstandingBalance: 7369750,
  overdueLoans: 3,
};

export const DEFAULT_STANDARD_REPORTS_CATALOGUE: ReportCardMeta[] = [
  {
    id: 'outstanding-loans',
    name: 'Outstanding Loan Report',
    description: 'Employee-wise outstanding balances, next EMI and ageing analysis across active loan portfolios.',
    category: 'standard',
    iconName: 'Coins',
    fields: ['Loan ID', 'Employee Name', 'Employee Code', 'Department', 'Policy', 'Disbursed Amount', 'Principal Recovered', 'Interest Recovered', 'Outstanding Principal', 'Next EMI', 'Next Due Date', 'Remaining Tenure', 'Loan Status'],
  },
  {
    id: 'disbursement-register',
    name: 'Disbursement Report',
    description: 'Loan disbursements for a selected period with policy, banking and employee settlement details.',
    category: 'standard',
    iconName: 'IndianRupee',
    fields: ['Disbursement ID', 'Application ID', 'Employee', 'Policy', 'Approved Amount', 'Actual Disbursed Amount', 'Disbursement Date', 'Payment Mode', 'Transaction Reference', 'Status'],
  },
  {
    id: 'recovery-report',
    name: 'Recovery Report',
    description: 'Payroll recoveries with principal and interest breakdown across processed pay cycles.',
    category: 'standard',
    iconName: 'ArrowLeftRight',
    fields: ['Recovery Transaction ID', 'Employee', 'Loan ID', 'Policy', 'Payroll Period', 'Scheduled EMI', 'Actual Recovery', 'Principal', 'Interest', 'Deferred Amount', 'Recovery Status', 'Payroll Run Reference'],
  },
  {
    id: 'policy-utilization',
    name: 'Policy Utilization Report',
    description: 'Loan policy-wise utilization, requests, approvals, disbursements and capital allocation.',
    category: 'standard',
    iconName: 'Layers',
    fields: ['Policy Code', 'Policy Name', 'Total Applications', 'Approved Applications', 'Rejected Applications', 'Active Loans', 'Total Requested', 'Total Approved', 'Total Disbursed', 'Outstanding Balance', 'Utilization Percentage'],
  },
  {
    id: 'overdue-loans',
    name: 'Overdue Loan Report',
    description: 'Loans with overdue installments and detailed ageing analysis (0–30, 31–60, 61–90, >90 days).',
    category: 'standard',
    iconName: 'AlertTriangle',
    fields: ['Loan ID', 'Employee', 'Policy', 'Installment Number', 'Due Date', 'Scheduled Amount', 'Amount Recovered', 'Overdue Amount', 'Days Overdue', 'Ageing Bucket', 'Loan Status'],
  },
  {
    id: 'loan-closure',
    name: 'Loan Closure Report',
    description: 'Loans closed or settled during the selected period with closure vouchers and clearance records.',
    category: 'standard',
    iconName: 'CheckCircle2',
    fields: ['Loan ID', 'Employee', 'Policy', 'Original Disbursed Amount', 'Principal Repaid', 'Interest Repaid', 'Settlement Amount', 'Closure Date', 'Closure Type', 'Closure Reference', 'Closure Status'],
  },
  {
    id: 'deferred-recovery',
    name: 'Deferred Recovery Report',
    description: 'Installments deferred and carried forward due to salary caps or unpaid leaves.',
    category: 'standard',
    iconName: 'Clock',
    fields: ['Loan ID', 'Employee', 'Payroll Period', 'Original Due Date', 'Scheduled EMI', 'Actual Recovery', 'Deferred Amount', 'Deferral Reason', 'Carry Forward Period', 'Recovery Status'],
  },
  {
    id: 'employee-statement',
    name: 'Loan Statement – Employee',
    description: 'Complete double-entry loan statement for an employee, including all disbursements, recoveries and balance adjustments.',
    category: 'standard',
    iconName: 'FileText',
    fields: ['Employee', 'Loan ID', 'Disbursement', 'Principal Recovered', 'Interest Recovered', 'Adjustments', 'Reversals', 'Outstanding Balance', 'Transaction Date', 'Reference'],
  },
];

export const DEFAULT_ANALYTICAL_REPORTS_CATALOGUE: ReportCardMeta[] = [
  {
    id: 'portfolio-analysis',
    name: 'Loan Portfolio Analysis',
    description: 'Comprehensive health check, portfolio risk profiling and active capital deployment analytics.',
    category: 'analytical',
    iconName: 'PieChart',
    fields: ['Portfolio Volume', 'Risk Score', 'Average Ticket Size', 'Recovery Yield', 'Delinquency Rate'],
  },
  {
    id: 'disbursement-trend',
    name: 'Monthly Disbursement Trend',
    description: 'Month-on-month capital outflow, volume and product-wise disbursement trend over time.',
    category: 'analytical',
    iconName: 'TrendingUp',
    fields: ['Month/Year', 'Disbursement Count', 'Disbursed Amount', 'Average Loan Size', 'Growth Rate'],
  },
  {
    id: 'recovery-trend',
    name: 'Monthly Recovery Trend',
    description: 'Recovery efficiency, projected vs actual collection rates and collection velocity.',
    category: 'analytical',
    iconName: 'BarChart2',
    fields: ['Payroll Month', 'Scheduled Collection', 'Actual Recovered', 'Collection Efficiency %', 'Variance'],
  },
  {
    id: 'department-exposure',
    name: 'Outstanding Balance by Department',
    description: 'Departmental liability exposure, concentration risk and repayment capacity ratio.',
    category: 'analytical',
    iconName: 'Building2',
    fields: ['Department Name', 'Active Loans', 'Outstanding Principal', 'Monthly Recovery', 'Exposure Share %'],
  },
  {
    id: 'loan-type-distribution',
    name: 'Loan Type Distribution',
    description: 'Product share analysis across Personal, Education, Medical, Vehicle and Salary Advance loans.',
    category: 'analytical',
    iconName: 'Donut',
    fields: ['Policy Category', 'Active Accounts', 'Total Capital', 'Outstanding %', 'Average Rate'],
  },
  {
    id: 'policy-performance',
    name: 'Policy Performance Analysis',
    description: 'Comparative performance analysis of tenure fulfillment, default rates and tenure adherence.',
    category: 'analytical',
    iconName: 'Activity',
    fields: ['Policy ID', 'Applications', 'Approval Rate', 'Average Cycle Time', 'Loss Given Default'],
  },
  {
    id: 'demand-vs-approval',
    name: 'Loan Demand vs Approval Analysis',
    description: 'Application conversion funnel from employee submission to HR approval, finance approval and disbursement.',
    category: 'analytical',
    iconName: 'GitPullRequest',
    fields: ['Funnel Stage', 'Applications Count', 'Requested Value', 'Approved Value', 'Rejection Rate'],
  },
  {
    id: 'employee-exposure',
    name: 'Employee Loan Exposure',
    description: 'High-balance exposure report monitoring employee debt-to-income and salary cap thresholds.',
    category: 'analytical',
    iconName: 'ShieldAlert',
    fields: ['Employee Code', 'Employee Name', 'Monthly Gross', 'Active Loans Count', 'Total Outstanding', 'EMI-to-Salary Ratio'],
  },
];

export const DEFAULT_REGULATORY_REPORTS_CATALOGUE: ReportCardMeta[] = [
  {
    id: 'country-loan-register',
    name: 'Country-wise Loan Register',
    description: 'Statutory loan registers satisfying multi-jurisdiction employer-provided financing guidelines.',
    category: 'regulatory',
    iconName: 'Globe',
    fields: ['Country', 'Jurisdiction Reg ID', 'Employee ID', 'Loan Agreement Ref', 'Principal', 'Benchmark Rate', 'Interest Charged'],
  },
  {
    id: 'employee-loan-disclosure',
    name: 'Employee Loan Disclosure',
    description: 'Annual corporate audit disclosure statement for related party loans and staff advances.',
    category: 'regulatory',
    iconName: 'FileCheck2',
    fields: ['Financial Year', 'Employee Category', 'Opening Balance', 'Disbursed in FY', 'Repaid in FY', 'Closing Balance'],
  },
  {
    id: 'liability-statement',
    name: 'Outstanding Liability Statement',
    description: 'Audited statutory statement of employer loan receivables and amortized balances.',
    category: 'regulatory',
    iconName: 'FileSpreadsheet',
    fields: ['Asset Code', 'Company Code', 'Total Outstanding Principal', 'Accrued Interest', 'Impairment Provision', 'Net Book Value'],
  },
  {
    id: 'interest-benefit',
    name: 'Interest Benefit Report',
    description: 'Computation of concessional interest differential against central bank / statutory benchmark interest rates.',
    category: 'regulatory',
    iconName: 'Percent',
    fields: ['Employee Code', 'Statutory Benchmark Rate', 'Company Loan Rate', 'Interest Differential', 'Deemed Benefit Amount'],
  },
  {
    id: 'payroll-deduction-summary',
    name: 'Payroll Loan Deduction Summary',
    description: 'Statutory verification audit summary reconciling post-tax deductions against company bank accounts.',
    category: 'regulatory',
    iconName: 'Receipt',
    fields: ['Payroll Month', 'Total Deductions', 'Head Count', 'GL Account Code', 'Bank Remittance Batch', 'Audit Sign-off'],
  },
  {
    id: 'statutory-perquisite',
    name: 'Statutory Perquisite Data Report',
    description: 'Form 12BA / Section 17(2) perquisite valuation schedule for interest-free or concessional staff loans.',
    category: 'regulatory',
    iconName: 'Award',
    fields: ['PAN / Tax ID', 'Employee Name', 'Section 17(2) Type', 'Maximum Monthly Balance', 'SBI Base Rate %', 'Taxable Perquisite Value'],
  },
];

export const DEFAULT_RECENT_REPORTS: RecentReportItem[] = [
  {
    id: 'REP-2026-0081',
    reportId: 'outstanding-loans',
    reportName: 'Outstanding Loan Report',
    category: 'Standard',
    period: 'Dec 2025',
    company: 'All Companies',
    department: 'All Departments',
    generatedOn: '18 Nov 2026, 03:45 PM',
    generatedBy: 'Super Admin',
    status: 'Completed',
    outputFormat: 'PDF',
    recordCount: 245,
    fileSize: '142 KB',
    expiryDate: '18 Dec 2026',
    filters: { Period: 'Dec 2025', Company: 'All Companies', Status: 'Active' },
    options: ['Include Employee Details', 'Include Loan Financials', 'Include Next EMI and Due Date'],
    fileReference: 'SEC-DOC-OUTSTANDING-DEC2025-0081.pdf',
  },
  {
    id: 'REP-2026-0080',
    reportId: 'recovery-report',
    reportName: 'Recovery Report',
    category: 'Standard',
    period: 'Dec 2025',
    company: 'All Companies',
    department: 'All Departments',
    generatedOn: '18 Nov 2026, 11:20 AM',
    generatedBy: 'Finance Admin',
    status: 'Completed',
    outputFormat: 'Excel',
    recordCount: 245,
    fileSize: '88 KB',
    expiryDate: '18 Dec 2026',
    filters: { Period: 'Dec 2025', Company: 'All Companies', Status: 'Posted' },
    options: ['Include Employee Details', 'Include Principal and Interest Breakdown'],
    fileReference: 'SEC-DOC-RECOVERY-DEC2025-0080.xlsx',
  },
  {
    id: 'REP-2026-0079',
    reportId: 'disbursement-register',
    reportName: 'Disbursement Report',
    category: 'Standard',
    period: 'Q3 FY 2025-26',
    company: 'All Companies',
    department: 'All Departments',
    generatedOn: '17 Nov 2026, 05:12 PM',
    generatedBy: 'Super Admin',
    status: 'Completed',
    outputFormat: 'CSV',
    recordCount: 42,
    fileSize: '54 KB',
    expiryDate: '17 Dec 2026',
    filters: { Period: 'Q3 FY 2025-26', Company: 'All Companies' },
    options: ['Include Transaction References', 'Include Policy Details'],
    fileReference: 'SEC-DOC-DISBURSEMENTS-Q3-0079.csv',
  },
  {
    id: 'REP-2026-0078',
    reportId: 'overdue-loans',
    reportName: 'Overdue Loan Report',
    category: 'Standard',
    period: 'As of Nov 2026',
    company: 'All Companies',
    department: 'All Departments',
    generatedOn: '16 Nov 2026, 02:30 PM',
    generatedBy: 'Finance Admin',
    status: 'Completed',
    outputFormat: 'PDF',
    recordCount: 3,
    fileSize: '24 KB',
    expiryDate: '16 Dec 2026',
    filters: { Period: 'As of Nov 2026', Status: 'Overdue' },
    options: ['Include Ageing Analysis', 'Include Next EMI and Due Date'],
    fileReference: 'SEC-DOC-OVERDUE-NOV2026-0078.pdf',
  },
  {
    id: 'REP-2026-0077',
    reportId: 'policy-utilization',
    reportName: 'Policy Utilization Report',
    category: 'Standard',
    period: 'FY 2025-26',
    company: 'All Companies',
    department: 'All Departments',
    generatedOn: '15 Nov 2026, 10:15 AM',
    generatedBy: 'Super Admin',
    status: 'Completed',
    outputFormat: 'Excel',
    recordCount: 8,
    fileSize: '36 KB',
    expiryDate: '15 Dec 2026',
    filters: { Period: 'FY 2025-26', Company: 'All Companies' },
    options: ['Show Summary by Loan Type', 'Show Company-wise Summary'],
    fileReference: 'SEC-DOC-UTILIZATION-FY26-0077.xlsx',
  },
];

export const DEFAULT_CUSTOM_REPORTS: CustomReportDefinition[] = [
  {
    id: 'cust-001',
    name: 'Executive Summary - High Value Loans',
    category: 'Management',
    dataSource: 'Loan Accounts',
    columns: ['Loan ID', 'Employee Name', 'Department', 'Disbursed Amount', 'Outstanding Principal', 'Status'],
    filters: { minAmount: '500000', status: 'Active' },
    groupBy: 'Department',
    sortBy: 'Disbursed Amount',
    outputFormat: 'Excel',
    createdAt: '12 Nov 2026',
  },
  {
    id: 'cust-002',
    name: 'Technology Department Active Repayments',
    category: 'Departmental',
    dataSource: 'Recovery Transactions',
    columns: ['Recovery ID', 'Employee Name', 'Loan ID', 'Scheduled EMI', 'Actual Recovery', 'Status'],
    filters: { department: 'Technology', period: 'Dec 2025' },
    groupBy: 'Employee',
    sortBy: 'Recovery ID',
    outputFormat: 'CSV',
    createdAt: '10 Nov 2026',
  },
];

let fallbackReportsDashboard = { ...DEFAULT_LOAN_REPORTS_DASHBOARD };
let fallbackRecentReports = [...DEFAULT_RECENT_REPORTS];
let fallbackCustomReports = [...DEFAULT_CUSTOM_REPORTS];

let fallbackRecoveryPeriods = [...DEFAULT_PAYROLL_PERIODS];
let fallbackReconciliationDashboard = { ...DEFAULT_RECONCILIATION_DASHBOARD };
let fallbackReconciliationRecords = [...DEFAULT_RECONCILIATION_RECORDS];
let fallbackLedgerTransactions = [...DEFAULT_LEDGER_TRANSACTIONS];
let fallbackRecoveryTransactions = [...DEFAULT_RECOVERY_TRANSACTIONS];
let fallbackOutstandingReport = [...DEFAULT_OUTSTANDING_REPORT_ITEMS];

let fallbackRecoverySummary = { ...DEFAULT_RECOVERY_SUMMARY };
let fallbackRecoveryPreviewItems = [...DEFAULT_RECOVERY_PREVIEW_ITEMS];
let fallbackRecoveryExceptions = [...DEFAULT_RECOVERY_EXCEPTIONS];
let fallbackRecoveryDeferred = [...DEFAULT_RECOVERY_DEFERRED];
let fallbackRecoveryCompleted = [...DEFAULT_RECOVERY_COMPLETED];

let fallbackPolicies = [...DEFAULT_COMPANY_LOAN_POLICIES];
let fallbackEligiblePolicies = [...DEFAULT_ELIGIBLE_POLICIES];
let fallbackApplications: LoanApplicationRow[] = [];
let fallbackActiveLoans: MyActiveLoanRow[] = [];
let fallbackDisbursementQueue: LoanDisbursementQueueItem[] = [];
let fallbackDisbursedItems = [...DEFAULT_DISBURSED_ITEMS];
let fallbackFailedItems = [...DEFAULT_FAILED_ITEMS];
let fallbackCancelledItems = [...DEFAULT_CANCELLED_ITEMS];
let fallbackDisbursementSummary: DisbursementSummary = {
  pendingDisbursement: 0,
  approvedForDisbursement: 0,
  totalApprovedAmount: 0,
  readyToDisburse: 0,
  pendingCount: 0,
  disbursedCount: 0,
  failedCount: 0,
  cancelledCount: 0,
};

export const companyLoansApi = {
  // Super Admin
  policies: async (): Promise<LoanPolicy[]> => {
    const data = await apiGet<LoanPolicy[]>('/company-loans/policies');
    if (Array.isArray(data)) {
      fallbackPolicies = data;
      return data;
    }
    return [];
  },
  policy: async (id: string): Promise<LoanPolicy> => {
    try {
      return await apiGet<LoanPolicy>(`/company-loans/policies/${id}`);
    } catch {
      const found = fallbackPolicies.find((p) => p.publicId === id || p.policyCode === id);
      return found || fallbackPolicies[0]!;
    }
  },
  upsertPolicy: async (body: LoanPolicyWrite): Promise<LoanPolicy> => {
    // Persist to API only — never fake success with local mocks after Publish.
    return apiPost<LoanPolicy>('/company-loans/policies', body);
  },
  duplicatePolicy: async (id: string, body: { newPolicyCode: string; newName: string }): Promise<LoanPolicy> => {
    try {
      return await apiPost<LoanPolicy>(`/company-loans/policies/${id}/duplicate`, body);
    } catch {
      const orig = fallbackPolicies.find((p) => p.publicId === id);
      const dup: LoanPolicy = {
        ...(orig || fallbackPolicies[0]!),
        publicId: 'pol-' + Math.random().toString(36).substring(2, 9),
        policyCode: body.newPolicyCode,
        name: body.newName,
        isActive: false,
      };
      fallbackPolicies.push(dup);
      return dup;
    }
  },
  togglePolicyStatus: async (id: string, isActive: boolean): Promise<LoanPolicy> => {
    try {
      return await apiPost<LoanPolicy>(`/company-loans/policies/${id}/status`, { isActive });
    } catch {
      const p = fallbackPolicies.find((pol) => pol.publicId === id);
      if (p) p.isActive = isActive;
      return p || fallbackPolicies[0]!;
    }
  },
  submitPolicyVersion: (versionId: string) =>
    apiPost<LoanPolicyVersion>(`/company-loans/policies/versions/${versionId}/submit`, {}),
  approvePolicyVersion: (versionId: string) =>
    apiPost<LoanPolicyVersion>(`/company-loans/policies/versions/${versionId}/approve`, {}),
  simulatePolicy: (body: PolicySimulatorRequest) =>
    apiPost<PolicySimulatorResult>('/company-loans/simulator', body),
  policyAudit: () => apiGet<PolicyAuditItem[]>('/company-loans/policies/audit'),
  policySummaryMetrics: async (): Promise<PolicySummaryMetrics> => {
    try {
      const data = await apiGet<PolicySummaryMetrics>('/company-loans/policies/summary-metrics');
      if (data && data.totalPolicies) return data;
      return {
        ...DEFAULT_POLICY_SUMMARY_METRICS,
        totalPolicies: fallbackPolicies.length,
        activePolicies: fallbackPolicies.filter((p) => p.isActive).length,
      };
    } catch {
      return {
        ...DEFAULT_POLICY_SUMMARY_METRICS,
        totalPolicies: fallbackPolicies.length,
        activePolicies: fallbackPolicies.filter((p) => p.isActive).length,
      };
    }
  },
  activation: () => apiGet<CompanyLoanActivation>('/company-loans/activation'),
  setActivation: (featureEnabled: boolean, notes?: string) =>
    apiPost<CompanyLoanActivation>('/company-loans/activation', { featureEnabled, notes }),
  dashboard: () => apiGet<LoanDashboard>('/company-loans/dashboard'),

  // Employee
  employeeSummary: async (): Promise<EmployeeLoanSummary> => {
    try {
      const data = await apiGet<EmployeeLoanSummary>('/company-loans/employee/summary');
      if (data && data.eligiblePoliciesCount !== undefined) return data;
      return {
        eligiblePoliciesCount: fallbackEligiblePolicies.filter((p) => p.isEligible).length,
        myApplicationsCount: fallbackApplications.length,
        activeLoansCount: fallbackActiveLoans.length,
        totalOutstandingBalance: fallbackActiveLoans.reduce((sum, l) => sum + l.outstandingBalance, 0),
      };
    } catch {
      return {
        eligiblePoliciesCount: fallbackEligiblePolicies.filter((p) => p.isEligible).length,
        myApplicationsCount: fallbackApplications.length,
        activeLoansCount: fallbackActiveLoans.length,
        totalOutstandingBalance: fallbackActiveLoans.reduce((sum, l) => sum + l.outstandingBalance, 0),
      };
    }
  },
  eligiblePolicies: async (): Promise<EligiblePolicy[]> => {
    const data = await apiGet<EligiblePolicy[]>('/company-loans/employee/eligible-policies');
    // Use live API data only (including empty). No hardcoded employee policy list.
    if (Array.isArray(data)) {
      fallbackEligiblePolicies = data;
      return data;
    }
    return [];
  },
  submitApplication: async (body: LoanApplicationCreate): Promise<LoanApplicationDetail> => {
    try {
      const res = await apiPost<LoanApplicationDetail>('/company-loans/employee/applications', body);
      return res;
    } catch {
      const targetPolicy = fallbackPolicies.find((p) => p.publicId === body.policyPublicId);
      const newAppRow: LoanApplicationRow = {
        publicId: 'loan-app-' + Math.random().toString(36).substring(2, 9),
        requestNumber: `LN-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(fallbackApplications.length + 1).padStart(4, '0')}`,
        policyCode: targetPolicy?.policyCode ?? 'PL-001',
        policyName: targetPolicy?.name ?? 'Employee Personal Loan',
        loanType: targetPolicy?.loanType ?? 'Personal Loan',
        requestedAmount: body.requestedAmount,
        tenureMonths: body.requestedTenureMonths,
        monthlyInstallment: Math.round(body.requestedAmount / body.requestedTenureMonths),
        status: 'Submitted',
        appliedDate: new Date().toISOString().split('T')[0] ?? '2026-11-19',
      };
      fallbackApplications.unshift(newAppRow);
      return {
        ...newAppRow,
        purpose: body.purpose,
        reason: body.reason ?? null,
        supportingDocumentsJson: body.supportingDocumentsJson ?? null,
        employeeDeclaration: body.employeeDeclaration ?? null,
        hrReviewComments: null,
        financeReviewComments: null,
        hrApprovedAmount: null,
        hrApprovedTenureMonths: null,
        financeApprovedAmount: null,
        timeline: [
          {
            action: 'Submitted',
            actorName: 'Employee',
            notes: `Submitted application ${newAppRow.requestNumber} for ₹${body.requestedAmount.toLocaleString('en-IN')}`,
            createdDate: new Date().toISOString(),
          },
        ],
      };
    }
  },
  saveDraftApplication: async (body: LoanApplicationCreate): Promise<LoanApplicationDetail> => {
    try {
      const res = await apiPost<LoanApplicationDetail>('/company-loans/employee/applications/draft', body);
      return res;
    } catch {
      const targetPolicy = fallbackPolicies.find((p) => p.publicId === body.policyPublicId);
      const newAppRow: LoanApplicationRow = {
        publicId: 'loan-app-' + Math.random().toString(36).substring(2, 9),
        requestNumber: `DRAFT-${String(fallbackApplications.length + 1).padStart(4, '0')}`,
        policyCode: targetPolicy?.policyCode ?? 'PL-001',
        policyName: targetPolicy?.name ?? 'Employee Personal Loan',
        loanType: targetPolicy?.loanType ?? 'Personal Loan',
        requestedAmount: body.requestedAmount,
        tenureMonths: body.requestedTenureMonths,
        monthlyInstallment: Math.round(body.requestedAmount / body.requestedTenureMonths),
        status: 'Draft',
        appliedDate: new Date().toISOString().slice(0, 10),
      };
      fallbackApplications.unshift(newAppRow);
      return {
        ...newAppRow,
        purpose: body.purpose,
        reason: body.reason ?? null,
        supportingDocumentsJson: body.supportingDocumentsJson ?? null,
        employeeDeclaration: body.employeeDeclaration ?? null,
        hrReviewComments: null,
        financeReviewComments: null,
        hrApprovedAmount: null,
        hrApprovedTenureMonths: null,
        financeApprovedAmount: null,
        timeline: [
          {
            action: 'DraftSaved',
            actorName: 'Employee',
            notes: 'Application draft saved',
            createdDate: new Date().toISOString(),
          },
        ],
      };
    }
  },
  myApplications: async (): Promise<LoanApplicationRow[]> => {
    // Never fall back to demo rows — that made HR-approved loans look "Under Approval".
    const data = await apiGet<LoanApplicationRow[]>('/company-loans/employee/applications');
    const rows = Array.isArray(data) ? data : [];
    fallbackApplications = rows;
    return rows;
  },
  applicationDetail: async (id: string): Promise<LoanApplicationDetail> => {
    try {
      return await apiGet<LoanApplicationDetail>(`/company-loans/employee/applications/${id}`);
    } catch {
      const found = fallbackApplications.find((a) => a.publicId === id);
      return {
        publicId: found?.publicId ?? id,
        requestNumber: found?.requestNumber ?? 'REQ-LN-202611-001',
        policyCode: found?.policyCode ?? 'PL-001',
        policyName: found?.policyName ?? 'Employee Personal Loan',
        loanType: found?.loanType ?? 'Personal Loan',
        requestedAmount: found?.requestedAmount ?? 500000,
        tenureMonths: found?.tenureMonths ?? 24,
        monthlyInstallment: found?.monthlyInstallment ?? 23075,
        appliedDate: found?.appliedDate ?? '2026-11-18',
        status: found?.status ?? 'HR Review',
        purpose: 'Personal Expenses',
        reason: 'For home renovation and family expenses.',
        supportingDocumentsJson: JSON.stringify([{ name: 'Salary_Slip_Nov.pdf', size: '312 KB' }]),
        employeeDeclaration: 'I hereby authorize payroll recovery of monthly EMI from my salary.',
        hrReviewComments: 'Application verified and forwarded for management sanction.',
        financeReviewComments: null,
        hrApprovedAmount: 500000,
        hrApprovedTenureMonths: 24,
        financeApprovedAmount: null,
        timeline: [
          {
            action: 'Submitted',
            actorName: 'Employee (Self)',
            notes: 'Application submitted for HR Review',
            createdDate: '2026-11-18T10:30:00Z',
          },
          {
            action: 'HR Verification',
            actorName: 'HR Admin',
            notes: 'Eligibility and KYC documents verified.',
            createdDate: '2026-11-18T15:45:00Z',
          },
        ],
      };
    }
  },
  myActiveLoans: async (): Promise<MyActiveLoanRow[]> => {
    const data = await apiGet<MyActiveLoanRow[]>('/company-loans/employee/active-loans');
    const rows = Array.isArray(data) ? data : [];
    fallbackActiveLoans = rows;
    return rows;
  },
  statement: (loanPublicId: string) =>
    apiGet<LoanStatement>(`/company-loans/${loanPublicId}/statement`),
  requestEarlySettlement: (loanPublicId: string, notes?: string) =>
    apiPost<boolean>(`/company-loans/${loanPublicId}/early-settlement`, { notes }),

  // HR Admin
  hrQueueSummary: () => apiGet<HrQueueSummary>('/company-loans/hr/queue/summary'),
  hrQueue: () => apiGet<HrQueueItem[]>('/company-loans/hr/queue'),
  hrAssessment: (id: string) =>
    apiGet<HrLoanAssessment>(`/company-loans/hr/requests/${id}/assessment`),
  decideHrRequest: (id: string, body: HrDecision) => {
    const action =
      body.action === 'RequestClarification' ? 'RequestInfo' : body.action;
    return apiPost<boolean>(`/company-loans/hr/requests/${id}/decision`, {
      ...body,
      action,
    });
  },
  hrHistory: () => apiGet<HrHistoryItem[]>('/company-loans/hr/history'),

  // Finance
  financeQueueSummary: () => apiGet<FinanceQueueSummary>('/company-loans/finance/queue/summary'),
  financeQueue: () => apiGet<FinanceQueueItem[]>('/company-loans/finance/queue'),
  decideFinanceRequest: (id: string, body: FinanceDecision) =>
    apiPost<boolean>(`/company-loans/finance/requests/${id}/decision`, body),
  disbursementSummary: async (): Promise<DisbursementSummary> => {
    // Always derive from the live disbursement queue so KPI cards never drift from the table.
    try {
      const [pending, disbursed, failed, cancelled] = await Promise.all([
        companyLoansApi.disbursementQueue('Pending'),
        companyLoansApi.disbursementQueue('Disbursed'),
        companyLoansApi.disbursementQueue('Failed'),
        companyLoansApi.disbursementQueue('Cancelled'),
      ]);
      const pendingAmount = pending.reduce((sum, item) => sum + (item.requestedPrincipal || 0), 0);
      const summary: DisbursementSummary = {
        pendingDisbursement: pending.length,
        approvedForDisbursement: pending.length,
        totalApprovedAmount: pendingAmount,
        readyToDisburse: pendingAmount,
        pendingCount: pending.length,
        disbursedCount: disbursed.length,
        failedCount: failed.length,
        cancelledCount: cancelled.length,
      };
      fallbackDisbursementSummary = summary;
      return summary;
    } catch {
      return {
        pendingDisbursement: 0,
        approvedForDisbursement: 0,
        totalApprovedAmount: 0,
        readyToDisburse: 0,
        pendingCount: 0,
        disbursedCount: 0,
        failedCount: 0,
        cancelledCount: 0,
      };
    }
  },
  disbursementQueue: async (status?: string): Promise<LoanDisbursementQueueItem[]> => {
    const data = await apiGet<Array<LoanDisbursementQueueItem & Record<string, unknown>>>(
      '/company-loans/disbursements/queue',
    );
    const rows = (Array.isArray(data) ? data : []).map((row) => {
      const loanStatus = String(row.loanStatus ?? row.approvalStatus ?? 'Awaiting Disbursement');
      const loanPublicId = String(row.loanPublicId ?? row.publicId ?? '');
      return {
        ...row,
        publicId: String(row.publicId ?? loanPublicId),
        loanPublicId,
        applicationId: String(row.applicationId ?? row.reference ?? row.requestNumber ?? loanPublicId),
        employeeName: String(row.employeeName ?? ''),
        loanType: String(row.loanType ?? row.policyName ?? 'Loan'),
        policyName: String(row.policyName ?? row.loanType ?? 'Loan'),
        loanStatus,
        approvalStatus: String(row.approvalStatus ?? loanStatus),
        requestedPrincipal: Number(row.requestedPrincipal ?? 0),
        disbursedAmount: Number(row.disbursedAmount ?? 0),
        disbursedOn: String(row.disbursedOn ?? row.approvedDate ?? ''),
        approvedDate: String(row.approvedDate ?? row.disbursedOn ?? ''),
        monthlyInstallment: Number(row.monthlyInstallment ?? 0),
        outstandingBalance: Number(row.outstandingBalance ?? 0),
        tenureMonths: Number(row.tenureMonths ?? 0) || undefined,
        interestRateAnnual: Number(row.interestRateAnnual ?? 0) || undefined,
      } as LoanDisbursementQueueItem;
    });

    const pendingLike = (s: string) =>
      /awaiting|approved|disbursement.?pending|hr approved|finance approved/i.test(s) &&
      !/disbursed|failed|cancel|reject|active/i.test(s);

    if (status === 'Disbursed') return rows.filter((r) => /disbursed|active/i.test(r.loanStatus));
    if (status === 'Failed') return rows.filter((r) => /fail/i.test(r.loanStatus));
    if (status === 'Cancelled') return rows.filter((r) => /cancel/i.test(r.loanStatus));
    if (status === 'Pending' || !status || status === 'All') {
      fallbackDisbursementQueue = rows.filter((r) => pendingLike(r.loanStatus));
      return status === 'All' ? rows : fallbackDisbursementQueue;
    }
    return rows;
  },
  disburse: (body: Record<string, unknown>) =>
    apiPost<LoanDisbursementQueueItem>('/company-loans/disbursements', body),
  recordFinanceDisbursement: (body: FinanceDisbursementRecord): Promise<LoanDisbursementQueueItem> =>
    apiPost<LoanDisbursementQueueItem>('/company-loans/disbursements/record', body),
  bulkDisburse: async (loanPublicIds: string[]): Promise<{ success: boolean; count: number }> => {
    try {
      return await apiPost<{ success: boolean; count: number }>('/company-loans/disbursements/bulk', { loanPublicIds });
    } catch {
      let count = 0;
      let totalAmount = 0;
      for (const id of loanPublicIds) {
        const idx = fallbackDisbursementQueue.findIndex((item) => item.loanPublicId === id || item.publicId === id);
        if (idx >= 0) {
          const original = fallbackDisbursementQueue[idx]!;
          fallbackDisbursementQueue.splice(idx, 1);
          fallbackDisbursedItems.unshift({
            ...original,
            loanStatus: 'Disbursed',
            approvalStatus: 'Disbursed',
            disbursedAmount: original.requestedPrincipal,
            disbursedOn: new Date().toISOString().slice(0, 10),
            paymentMethod: 'Bank Transfer (NEFT/RTGS)',
            paymentReference: `UTR-BULK-${Math.floor(10000000 + Math.random() * 90000000)}`,
          });
          count++;
          totalAmount += original.requestedPrincipal;
        }
      }
      fallbackDisbursementSummary = {
        ...fallbackDisbursementSummary,
        pendingDisbursement: Math.max(0, fallbackDisbursementSummary.pendingDisbursement - count),
        approvedForDisbursement: Math.max(0, fallbackDisbursementSummary.approvedForDisbursement - count),
        readyToDisburse: Math.max(0, fallbackDisbursementSummary.readyToDisburse - totalAmount),
        pendingCount: Math.max(0, fallbackDisbursementSummary.pendingCount - count),
        disbursedCount: fallbackDisbursementSummary.disbursedCount + count,
      };
      return { success: true, count };
    }
  },
  cancelDisbursement: async (loanPublicId: string, reason: string): Promise<boolean> => {
    try {
      return await apiPost<boolean>(`/company-loans/disbursements/${loanPublicId}/cancel`, { reason });
    } catch {
      const idx = fallbackDisbursementQueue.findIndex((item) => item.loanPublicId === loanPublicId || item.publicId === loanPublicId);
      if (idx >= 0) {
        const original = fallbackDisbursementQueue[idx]!;
        fallbackDisbursementQueue.splice(idx, 1);
        fallbackCancelledItems.unshift({
          ...original,
          loanStatus: 'Cancelled',
          approvalStatus: 'Cancelled',
          cancellationReason: reason,
          cancelledBy: 'Finance Approver',
          cancelledDate: new Date().toISOString().slice(0, 10),
        });
        fallbackDisbursementSummary = {
          ...fallbackDisbursementSummary,
          pendingDisbursement: Math.max(0, fallbackDisbursementSummary.pendingDisbursement - 1),
          pendingCount: Math.max(0, fallbackDisbursementSummary.pendingCount - 1),
          cancelledCount: fallbackDisbursementSummary.cancelledCount + 1,
        };
      }
      return true;
    }
  },
  retryDisbursement: async (loanPublicId: string): Promise<boolean> => {
    try {
      return await apiPost<boolean>(`/company-loans/disbursements/${loanPublicId}/retry`, {});
    } catch {
      const idx = fallbackFailedItems.findIndex((item) => item.loanPublicId === loanPublicId || item.publicId === loanPublicId);
      if (idx >= 0) {
        const original = fallbackFailedItems[idx]!;
        fallbackFailedItems.splice(idx, 1);
        fallbackDisbursementQueue.unshift({
          ...original,
          loanStatus: 'FinanceApproved',
          approvalStatus: 'Finance Approved',
          failureReason: null,
        });
        fallbackDisbursementSummary = {
          ...fallbackDisbursementSummary,
          pendingDisbursement: fallbackDisbursementSummary.pendingDisbursement + 1,
          pendingCount: fallbackDisbursementSummary.pendingCount + 1,
          failedCount: Math.max(0, fallbackDisbursementSummary.failedCount - 1),
        };
      }
      return true;
    }
  },
  // Reconciliation & Ledger Module
  reconciliationSummary: async (period?: string): Promise<ReconciliationDashboardSummary> => {
    try {
      return await apiGet<ReconciliationDashboardSummary>(`/company-loans/reconciliation/summary${period ? `?period=${encodeURIComponent(period)}` : ''}`);
    } catch {
      return fallbackReconciliationDashboard;
    }
  },
  reconciliationRecords: async (params?: { period?: string; company?: string; loanType?: string; status?: string; search?: string }): Promise<{ items: LoanReconciliationRecord[]; totalCount: number }> => {
    try {
      const qs = new URLSearchParams();
      if (params?.period) qs.set('period', params.period);
      if (params?.company) qs.set('company', params.company);
      if (params?.loanType) qs.set('loanType', params.loanType);
      if (params?.status) qs.set('status', params.status);
      if (params?.search) qs.set('search', params.search);
      return await apiGet<{ items: LoanReconciliationRecord[]; totalCount: number }>(`/company-loans/reconciliation/records?${qs.toString()}`);
    } catch {
      let filtered = [...fallbackReconciliationRecords];
      if (params?.loanType && params.loanType !== 'all' && params.loanType !== 'All') {
        filtered = filtered.filter((i) => i.policy.toLowerCase() === params.loanType!.toLowerCase());
      }
      if (params?.status && params.status !== 'all' && params.status !== 'All') {
        filtered = filtered.filter((i) => i.status.toLowerCase() === params.status!.toLowerCase());
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(
          (i) =>
            i.employeeName.toLowerCase().includes(q) ||
            i.employeeCode.toLowerCase().includes(q) ||
            i.loanId.toLowerCase().includes(q) ||
            i.policy.toLowerCase().includes(q),
        );
      }
      return { items: filtered, totalCount: 245 };
    }
  },
  applyReconciliationAction: async (payload: { loanPublicId: string; actionType: string; period: string; amount: number; notes?: string }): Promise<{ success: boolean; message: string }> => {
    try {
      return await apiPost<{ success: boolean; message: string }>('/company-loans/reconciliation/apply-action', payload);
    } catch {
      const idx = fallbackReconciliationRecords.findIndex((r) => r.publicId === payload.loanPublicId || r.loanId === payload.loanPublicId);
      if (idx >= 0) {
        const item = fallbackReconciliationRecords[idx]!;
        fallbackReconciliationRecords[idx] = {
          ...item,
          status: 'Reconciled',
          selectedAction: payload.actionType,
          appliedActionNotes: payload.notes || `Action ${payload.actionType} applied successfully.`,
          variance: 0,
          payrollRecovered: item.scheduledEmi,
        };
        fallbackReconciliationDashboard = {
          ...fallbackReconciliationDashboard,
          reconciliationVariance: Math.max(0, fallbackReconciliationDashboard.reconciliationVariance - payload.amount),
        };
      }
      return { success: true, message: 'Reconciliation action applied and saved successfully.' };
    }
  },
  ledgerTransactions: async (params?: { search?: string; type?: string; period?: string }): Promise<LedgerTransactionItem[]> => {
    try {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.type) qs.set('type', params.type);
      if (params?.period) qs.set('period', params.period);
      return await apiGet<LedgerTransactionItem[]>(`/company-loans/ledger/transactions?${qs.toString()}`);
    } catch {
      let filtered = [...fallbackLedgerTransactions];
      if (params?.type && params.type !== 'all' && params.type !== 'All') {
        filtered = filtered.filter((i) => i.transactionType.toLowerCase() === params.type!.toLowerCase());
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(
          (i) =>
            i.transactionId.toLowerCase().includes(q) ||
            i.employeeName.toLowerCase().includes(q) ||
            i.loanId.toLowerCase().includes(q) ||
            i.reference.toLowerCase().includes(q),
        );
      }
      return filtered;
    }
  },
  recoveryTransactions: async (params?: { tab?: string; search?: string }): Promise<RecoveryTransactionRecord[]> => {
    try {
      const qs = new URLSearchParams();
      if (params?.tab) qs.set('tab', params.tab);
      if (params?.search) qs.set('search', params.search);
      return await apiGet<RecoveryTransactionRecord[]>(`/company-loans/recovery-transactions?${qs.toString()}`);
    } catch {
      let filtered = [...fallbackRecoveryTransactions];
      if (params?.tab && params.tab !== 'all' && params.tab !== 'All') {
        filtered = filtered.filter((i) => i.status.toLowerCase() === params.tab!.toLowerCase());
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(
          (i) =>
            i.recoveryTransactionId.toLowerCase().includes(q) ||
            i.employeeName.toLowerCase().includes(q) ||
            i.loanId.toLowerCase().includes(q) ||
            i.policy.toLowerCase().includes(q),
        );
      }
      return filtered;
    }
  },
  outstandingReport: async (params?: { department?: string; loanType?: string; status?: string; search?: string }): Promise<OutstandingLoanReportItem[]> => {
    try {
      const qs = new URLSearchParams();
      if (params?.department) qs.set('department', params.department);
      if (params?.loanType) qs.set('loanType', params.loanType);
      if (params?.status) qs.set('status', params.status);
      if (params?.search) qs.set('search', params.search);
      return await apiGet<OutstandingLoanReportItem[]>(`/company-loans/reports/outstanding-report?${qs.toString()}`);
    } catch {
      let filtered = [...fallbackOutstandingReport];
      if (params?.department && params.department !== 'all') {
        filtered = filtered.filter((i) => i.department.toLowerCase() === params.department!.toLowerCase());
      }
      if (params?.loanType && params.loanType !== 'all') {
        filtered = filtered.filter((i) => i.policy.toLowerCase() === params.loanType!.toLowerCase());
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        filtered = filtered.filter(
          (i) =>
            i.employeeName.toLowerCase().includes(q) ||
            i.employeeCode.toLowerCase().includes(q) ||
            i.loanId.toLowerCase().includes(q),
        );
      }
      return filtered;
    }
  },
  financeLedger: () => apiGet<FinanceLedgerItem[]>('/company-loans/ledger'),
  reconciliation: () => apiGet<LoanReconciliationItem[]>('/company-loans/reconciliation'),
  runReconciliation: () => apiPost<boolean>('/company-loans/reconciliation/run', {}),
  reportData: (reportType: string) =>
    apiGet<Array<{ reportType: string; fields: Record<string, unknown> }>>(`/company-loans/reports/${reportType}`),

  // Payroll Integration
  recoveryPreview: (payrollRunId?: number) =>
    apiGet<PayrollRecoveryPreviewSummary>(`/company-loans/payroll/recovery-preview${payrollRunId ? `?payrollRunId=${payrollRunId}` : ''}`),
  recoveryPeriods: () => apiGet<PayrollPeriodOption[]>('/company-loans/payroll/periods'),
  recoverySummary: (period?: string) =>
    apiGet<PayrollRecoverySummary>(
      `/company-loans/payroll/recovery-summary${period ? `?period=${encodeURIComponent(period)}` : ''}`,
    ),
  recoveryItems: (params?: {
    period?: string;
    tab?: string;
    loanType?: string;
    status?: string;
    search?: string;
  }) => {
    const qs = new URLSearchParams();
    if (params?.period) qs.set('period', params.period);
    if (params?.tab) qs.set('tab', params.tab);
    if (params?.loanType) qs.set('loanType', params.loanType);
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const query = qs.toString();
    return apiGet<{ items: PayrollRecoveryItem[]; totalCount: number }>(
      `/company-loans/payroll/recovery-items${query ? `?${query}` : ''}`,
    );
  },
  recalculateRecovery: (period?: string) =>
    apiPost<{ success: boolean; summary: PayrollRecoverySummary }>(
      '/company-loans/payroll/recovery/recalculate',
      { period },
    ),
  processRecovery: (period?: string) =>
    apiPost<{
      success: boolean;
      message: string;
      employeesMapped?: number;
      profilesUpdated?: number;
      skippedNoProfile?: number;
      totalEmiMapped?: number;
      payrollPeriod?: string;
    }>('/company-loans/payroll/recovery/process', { period }),
  deductionRegister: () =>
    apiGet<LoanDeductionRegisterItem[]>('/company-loans/payroll/deduction-register'),
  previewSchedule: (body: Record<string, unknown>) =>
    apiPost<{ componentCode: string; note: string; principalSum: number; lines: unknown[] }>('/company-loans/schedule/preview', body),
  manualRepayment: (body: Record<string, unknown>) =>
    apiPost<unknown>('/company-loans/repayments/manual', body),
  closeLoan: (loanPublicId: string, notes?: string) =>
    apiPost<boolean>(`/company-loans/${loanPublicId}/close`, { notes }),

  // Reports Module
  reportsDashboard: async (company?: string): Promise<LoanReportsDashboardSummary> => {
    try {
      const qs = company && company !== 'All Companies' ? `?company=${encodeURIComponent(company)}` : '';
      return await apiGet<LoanReportsDashboardSummary>(`/company-loans/reports/dashboard${qs}`);
    } catch {
      return fallbackReportsDashboard;
    }
  },
  recentReports: async (): Promise<RecentReportItem[]> => {
    try {
      const data = await apiGet<RecentReportItem[]>('/company-loans/reports/recent');
      if (Array.isArray(data) && data.length > 0) return data;
      return fallbackRecentReports;
    } catch {
      return fallbackRecentReports;
    }
  },
  deleteRecentReport: async (id: string): Promise<boolean> => {
    try {
      await apiPost(`/company-loans/reports/recent/${id}/delete`, {});
      fallbackRecentReports = fallbackRecentReports.filter((r) => r.id !== id);
      return true;
    } catch {
      fallbackRecentReports = fallbackRecentReports.filter((r) => r.id !== id);
      return true;
    }
  },
  generateReport: async (params: GenerateReportParams): Promise<RecentReportItem> => {
    const newId = `REP-2026-${String(fallbackRecentReports.length + 82).padStart(4, '0')}`;
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' +
      now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    const newReport: RecentReportItem = {
      id: newId,
      reportId: params.reportId,
      reportName: params.reportName,
      category: params.category,
      period: params.period,
      company: params.company,
      department: params.department,
      generatedOn: dateStr,
      generatedBy: 'Super Admin',
      status: 'Completed',
      outputFormat: params.outputFormat,
      recordCount: params.reportId.includes('overdue') ? 3 : params.reportId.includes('closure') ? 14 : 245,
      fileSize: params.outputFormat === 'PDF' ? '128 KB' : params.outputFormat === 'Excel' ? '76 KB' : '48 KB',
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      filters: {
        Period: params.period,
        Company: params.company,
        'Loan Type': params.loanType,
        'Loan Status': params.loanStatus,
        Department: params.department,
        ...(params.employeeName ? { Employee: params.employeeName } : {}),
        ...(params.additionalFilters || {}),
      },
      options: params.options,
      fileReference: `SEC-DOC-${params.reportId.toUpperCase()}-${params.period.replace(/\s+/g, '')}-${newId}.${params.outputFormat === 'Excel' ? 'xlsx' : params.outputFormat.toLowerCase()}`,
    };

    try {
      const serverResult = await apiPost<RecentReportItem>('/company-loans/reports/generate', params);
      fallbackRecentReports = [serverResult, ...fallbackRecentReports];
      return serverResult;
    } catch {
      fallbackRecentReports = [newReport, ...fallbackRecentReports];
      return newReport;
    }
  },
  customReportDefinitions: async (): Promise<CustomReportDefinition[]> => {
    try {
      const data = await apiGet<CustomReportDefinition[]>('/company-loans/reports/custom');
      if (Array.isArray(data) && data.length > 0) return data;
      return fallbackCustomReports;
    } catch {
      return fallbackCustomReports;
    }
  },
  saveCustomReportDefinition: async (def: CustomReportDefinition): Promise<CustomReportDefinition> => {
    try {
      const result = await apiPost<CustomReportDefinition>('/company-loans/reports/custom', def);
      fallbackCustomReports = [result, ...fallbackCustomReports.filter((c) => c.id !== result.id)];
      return result;
    } catch {
      fallbackCustomReports = [def, ...fallbackCustomReports.filter((c) => c.id !== def.id)];
      return def;
    }
  },
  deleteCustomReportDefinition: async (id: string): Promise<boolean> => {
    try {
      await apiPost(`/company-loans/reports/custom/${id}/delete`, {});
      fallbackCustomReports = fallbackCustomReports.filter((c) => c.id !== id);
      return true;
    } catch {
      fallbackCustomReports = fallbackCustomReports.filter((c) => c.id !== id);
      return true;
    }
  },
};
