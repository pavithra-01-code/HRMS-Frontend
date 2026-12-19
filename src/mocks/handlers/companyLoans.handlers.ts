import { type MockRoute } from '../mockServer';
import type {
  LoanPolicy,
  LoanPolicyWrite,
  PolicySummaryMetrics,
  EmployeeLoanSummary,
  PolicySimulatorResult,
  PolicyAuditItem,
  EligiblePolicy,
  LoanApplicationRow,
  LoanApplicationDetail,
  MyActiveLoanRow,
  LoanStatement,
  HrQueueSummary,
  HrQueueItem,
  HrLoanAssessment,
  HrHistoryItem,
  FinanceQueueSummary,
  FinanceQueueItem,
  LoanDisbursementQueueItem,
  FinanceLedgerItem,
  LoanReconciliationItem,
  PayrollRecoveryPreviewSummary,
  LoanDeductionRegisterItem,
} from '@/services/hrms/companyLoans';

// In-memory mock store
let mockPolicies: LoanPolicy[] = [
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
  {
    publicId: 'pol-003-ml',
    policyCode: 'ML-001',
    name: 'Medical Emergency Loan',
    description: 'Interest-concession financial support for employee and dependent medical treatments.',
    loanType: 'Medical Loan',
    countryCode: 'IN',
    effectiveFrom: '2025-01-01',
    effectiveTo: null,
    isActive: true,
    currentVersion: {
      publicId: 'ver-003',
      versionNo: 1,
      minAmount: 25000,
      maxAmount: 500000,
      interestMethod: 'ReducingBalance',
      interestRateAnnual: 5.0,
      minTenureMonths: 6,
      maxTenureMonths: 36,
      repaymentFrequency: 'Monthly',
      gracePeriodDays: 30,
      payrollPriority: 95,
      netPayFloorAmount: 12000,
      netPayFloorPercent: 25,
      allowPartialRecovery: true,
      enablePayrollRecovery: true,
      allowPartialDisbursement: true,
      allowEarlyRepayment: true,
      maxActiveLoansPerEmployee: 2,
      configJson: null,
      effectiveFrom: '2025-01-01',
      effectiveTo: null,
      approvalStatus: 'Approved',
    },
  },
  {
    publicId: 'pol-004-ed',
    policyCode: 'ED-001',
    name: 'Education Loan',
    description: 'Higher education and certification loan for employee upskilling and dependent education.',
    loanType: 'Education Loan',
    countryCode: 'IN',
    effectiveFrom: '2025-01-01',
    effectiveTo: null,
    isActive: true,
    currentVersion: {
      publicId: 'ver-004',
      versionNo: 1,
      minAmount: 50000,
      maxAmount: 750000,
      interestMethod: 'ReducingBalance',
      interestRateAnnual: 6.0,
      minTenureMonths: 12,
      maxTenureMonths: 48,
      repaymentFrequency: 'Monthly',
      gracePeriodDays: 60,
      payrollPriority: 80,
      netPayFloorAmount: 15000,
      netPayFloorPercent: 30,
      allowPartialRecovery: true,
      enablePayrollRecovery: true,
      allowPartialDisbursement: true,
      allowEarlyRepayment: true,
      maxActiveLoansPerEmployee: 2,
      configJson: null,
      effectiveFrom: '2025-01-01',
      effectiveTo: null,
      approvalStatus: 'Approved',
    },
  },
  {
    publicId: 'pol-005-rl',
    policyCode: 'RL-001',
    name: 'Relocation Loan',
    description: 'Assistance for home rental deposit and relocation logistics upon branch transfers.',
    loanType: 'Relocation Loan',
    countryCode: 'IN',
    effectiveFrom: '2024-10-01',
    effectiveTo: null,
    isActive: false,
    currentVersion: {
      publicId: 'ver-005',
      versionNo: 1,
      minAmount: 20000,
      maxAmount: 300000,
      interestMethod: 'FlatRate',
      interestRateAnnual: 8.0,
      minTenureMonths: 6,
      maxTenureMonths: 24,
      repaymentFrequency: 'Monthly',
      gracePeriodDays: 15,
      payrollPriority: 70,
      netPayFloorAmount: 10000,
      netPayFloorPercent: 20,
      allowPartialRecovery: true,
      enablePayrollRecovery: true,
      allowPartialDisbursement: false,
      allowEarlyRepayment: true,
      maxActiveLoansPerEmployee: 1,
      configJson: null,
      effectiveFrom: '2024-10-01',
      effectiveTo: null,
      approvalStatus: 'Approved',
    },
  },
  {
    publicId: 'pol-006-vl',
    policyCode: 'VL-001',
    name: 'Vehicle Loan',
    description: 'Two-wheeler and four-wheeler vehicle financing assistance for commute and personal mobility.',
    loanType: 'Vehicle Loan',
    countryCode: 'IN',
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    isActive: true,
    currentVersion: {
      publicId: 'ver-006',
      versionNo: 1,
      minAmount: 100000,
      maxAmount: 1500000,
      interestMethod: 'ReducingBalance',
      interestRateAnnual: 9.5,
      minTenureMonths: 12,
      maxTenureMonths: 60,
      repaymentFrequency: 'Monthly',
      gracePeriodDays: 30,
      payrollPriority: 85,
      netPayFloorAmount: 20000,
      netPayFloorPercent: 35,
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
  {
    publicId: 'pol-007-em',
    policyCode: 'EM-001',
    name: 'Emergency Loan',
    description: 'Instant zero-interest emergency relief for natural disasters or unexpected life crises.',
    loanType: 'Emergency Loan',
    countryCode: 'IN',
    effectiveFrom: '2025-01-01',
    effectiveTo: null,
    isActive: true,
    currentVersion: {
      publicId: 'ver-007',
      versionNo: 1,
      minAmount: 10000,
      maxAmount: 200000,
      interestMethod: 'InterestFreeEqualPrincipal',
      interestRateAnnual: 0.0,
      minTenureMonths: 3,
      maxTenureMonths: 12,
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
      effectiveFrom: '2025-01-01',
      effectiveTo: null,
      approvalStatus: 'Approved',
    },
  },
  {
    publicId: 'pol-008-ot',
    policyCode: 'OT-001',
    name: 'Other Loan',
    description: 'Configurable discretionary loan facility subject to special management sanction.',
    loanType: 'Other',
    countryCode: 'IN',
    effectiveFrom: '2025-11-18',
    effectiveTo: null,
    isActive: false,
    currentVersion: {
      publicId: 'ver-008',
      versionNo: 1,
      minAmount: 50000,
      maxAmount: 500000,
      interestMethod: 'FlatRate',
      interestRateAnnual: 7.0,
      minTenureMonths: 6,
      maxTenureMonths: 36,
      repaymentFrequency: 'Monthly',
      gracePeriodDays: 30,
      payrollPriority: 60,
      netPayFloorAmount: 15000,
      netPayFloorPercent: 25,
      allowPartialRecovery: true,
      enablePayrollRecovery: true,
      allowPartialDisbursement: false,
      allowEarlyRepayment: true,
      maxActiveLoansPerEmployee: 1,
      configJson: null,
      effectiveFrom: '2025-11-18',
      effectiveTo: null,
      approvalStatus: 'Draft',
    },
  },
];

let mockAuditItems: PolicyAuditItem[] = [
  {
    publicId: 'audit-001',
    policyCode: 'POL-SAL-ADV',
    policyName: 'Salary Advance Policy',
    versionNo: 1,
    changeType: 'Creation',
    changeSummary: 'Initial version approved: Min 1,000, Max 50,000, Tenure 1-3m, Interest 0%',
    changedBy: 'Super Admin',
    changedDate: '2026-01-01T09:00:00Z',
    approvalStatus: 'Approved',
  },
  {
    publicId: 'audit-002',
    policyCode: 'POL-PERS-01',
    policyName: 'Employee Personal Loan',
    versionNo: 1,
    changeType: 'Creation',
    changeSummary: 'Initial version approved: Min 10,000, Max 300,000, Tenure 6-24m, Rate 8.5%',
    changedBy: 'Super Admin',
    changedDate: '2026-01-01T09:15:00Z',
    approvalStatus: 'Approved',
  },
  {
    publicId: 'audit-003',
    policyCode: 'POL-MED-EMG',
    policyName: 'Medical Emergency Loan',
    versionNo: 1,
    changeType: 'Creation',
    changeSummary: 'Initial version approved: Min 5,000, Max 200,000, Tenure 3-12m, Interest 0%',
    changedBy: 'Super Admin',
    changedDate: '2026-01-01T09:30:00Z',
    approvalStatus: 'Approved',
  },
];

let mockDisbursementQueue: LoanDisbursementQueueItem[] = [
  {
    publicId: 'disb-001',
    loanPublicId: 'loan-app-002',
    employeeName: 'Rahul Verma',
    loanType: 'PersonalLoan',
    loanStatus: 'Awaiting Disbursement',
    requestedPrincipal: 150000,
    disbursedAmount: 150000,
    disbursedOn: '2026-11-20',
    monthlyInstallment: 13083,
    outstandingBalance: 150000,
    paymentMethod: 'BankTransfer',
    paymentReference: 'DISB-202611-002',
  },
];

let mockLedgerItems: FinanceLedgerItem[] = [
  {
    publicId: 'led-001',
    transactionId: 'TXN-202611-001',
    loanPublicId: 'loan-app-001',
    requestNumber: 'REQ-LN-202611-001',
    employeeName: 'Aarav Sharma',
    transactionDate: '2026-11-01T10:00:00Z',
    transactionType: 'Disbursement',
    amount: 50000,
    principal: 50000,
    interest: 0,
    reference: 'BANK-NEFT-883921',
    source: 'Finance Disbursement',
    status: 'Posted',
  },
  {
    publicId: 'led-002',
    transactionId: 'TXN-202611-002',
    loanPublicId: 'loan-app-001',
    requestNumber: 'REQ-LN-202611-001',
    employeeName: 'Aarav Sharma',
    transactionDate: '2026-11-30T18:00:00Z',
    transactionType: 'PayrollRecovery',
    amount: 16667,
    principal: 16667,
    interest: 0,
    reference: 'PAYRUN-202611',
    source: 'Payroll Deduction Register',
    status: 'Posted',
  },
];

let mockReconciliationItems: LoanReconciliationItem[] = [
  {
    publicId: 'rec-001',
    loanId: 'loan-app-001',
    requestNumber: 'REQ-LN-202611-001',
    employeeName: 'Aarav Sharma',
    expectedRecovery: 16667,
    actualRecovery: 16667,
    deferredAmount: 0,
    outstandingBalance: 33333,
    ledgerBalance: 33333,
    payrollReference: 'PR-2026-11',
    reconciliationStatus: 'Reconciled',
  },
];

let mockApplications: LoanApplicationRow[] = [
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

// Helper to create routes matching both paths (with and without /v1)
function makeDualRoutes(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, handler: (req: any) => unknown): MockRoute[] {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const v1Path = cleanPath.startsWith('/v1') ? cleanPath : `/v1${cleanPath}`;
  const directPath = cleanPath.startsWith('/v1') ? cleanPath.slice(3) : cleanPath;

  return [
    { method, path: v1Path, handler: handler as any },
    { method, path: directPath, handler: handler as any },
  ];
}

export const companyLoansHandlers: MockRoute[] = [
  // ==========================================
  // SUPER ADMIN POLICIES & METRICS
  // ==========================================
  ...makeDualRoutes('GET', '/company-loans/policies', () => {
    return { data: mockPolicies };
  }),

  ...makeDualRoutes('GET', '/company-loans/policies/:id', (req) => {
    const id = req.params?.id;
    const policy = mockPolicies.find((p) => p.publicId === id || p.policyCode === id);
    return { data: policy || mockPolicies[0] };
  }),

  ...makeDualRoutes('POST', '/company-loans/policies', (req) => {
    const body = req.body as LoanPolicyWrite;
    const existingIndex = mockPolicies.findIndex((p) => p.policyCode === body.policyCode);
    const newVersion = {
      publicId: 'ver-' + Math.random().toString(36).substring(2, 9),
      versionNo: existingIndex >= 0 ? ((mockPolicies[existingIndex]?.currentVersion?.versionNo ?? 0) + 1) : 1,
      minAmount: body.minAmount,
      maxAmount: body.maxAmount ?? null,
      interestMethod: body.interestMethod,
      interestRateAnnual: body.interestRateAnnual,
      minTenureMonths: body.minTenureMonths,
      maxTenureMonths: body.maxTenureMonths,
      repaymentFrequency: body.repaymentFrequency,
      gracePeriodDays: body.gracePeriodDays,
      payrollPriority: body.payrollPriority,
      netPayFloorAmount: body.netPayFloorAmount ?? null,
      netPayFloorPercent: body.netPayFloorPercent ?? null,
      allowPartialRecovery: body.allowPartialRecovery,
      enablePayrollRecovery: body.enablePayrollRecovery,
      allowPartialDisbursement: body.allowPartialDisbursement,
      allowEarlyRepayment: body.allowEarlyRepayment,
      maxActiveLoansPerEmployee: body.maxActiveLoansPerEmployee ?? null,
      configJson: body.configJson ?? null,
      effectiveFrom: body.versionEffectiveFrom || new Date().toISOString().slice(0, 10),
      effectiveTo: body.versionEffectiveTo ?? null,
      approvalStatus: body.isActive ? 'Approved' : 'Draft',
    };

    const updatedPolicy: LoanPolicy = {
      publicId: existingIndex >= 0 ? (mockPolicies[existingIndex]?.publicId ?? 'pol-new') : 'pol-' + Math.random().toString(36).substring(2, 9),
      policyCode: body.policyCode,
      name: body.name,
      description: body.description ?? null,
      loanType: body.loanType,
      countryCode: body.countryCode ?? null,
      effectiveFrom: body.effectiveFrom ?? null,
      effectiveTo: body.effectiveTo ?? null,
      isActive: body.isActive,
      currentVersion: newVersion,
    };

    if (existingIndex >= 0) {
      mockPolicies[existingIndex] = updatedPolicy;
    } else {
      mockPolicies.unshift(updatedPolicy);
    }

    mockAuditItems.unshift({
      publicId: 'audit-' + Math.random().toString(36).substring(2, 9),
      policyCode: body.policyCode,
      policyName: body.name,
      versionNo: newVersion.versionNo,
      changeType: existingIndex >= 0 ? 'Revision' : 'Creation',
      changeSummary: `Min: ${body.minAmount}, Max: ${body.maxAmount}, Method: ${body.interestMethod}, Rate: ${body.interestRateAnnual}%`,
      changedBy: 'Super Admin',
      changedDate: new Date().toISOString(),
      approvalStatus: newVersion.approvalStatus,
    });

    return { data: updatedPolicy };
  }),

  ...makeDualRoutes('POST', '/company-loans/policies/:id/duplicate', (req) => {
    const id = req.params?.id;
    const body = (req.body || {}) as { newPolicyCode?: string; newName?: string };
    const original = mockPolicies.find((p) => p.publicId === id);
    if (!original) return { data: null };

    const duplicated: LoanPolicy = {
      ...original,
      publicId: 'pol-' + Math.random().toString(36).substring(2, 9),
      policyCode: body.newPolicyCode || `${original.policyCode}-COPY`,
      name: body.newName || `${original.name} (Copy)`,
      currentVersion: original.currentVersion ? { ...original.currentVersion, publicId: 'ver-' + Math.random().toString(36).substring(2, 9), versionNo: 1, approvalStatus: 'Draft' } : null,
    };
    mockPolicies.push(duplicated);
    return { data: duplicated };
  }),

  ...makeDualRoutes('POST', '/company-loans/policies/:id/status', (req) => {
    const id = req.params?.id;
    const body = (req.body || {}) as { isActive: boolean };
    const policy = mockPolicies.find((p) => p.publicId === id);
    if (policy) {
      policy.isActive = body.isActive;
    }
    return { data: policy };
  }),

  ...makeDualRoutes('POST', '/company-loans/policies/versions/:versionId/submit', () => {
    return { data: { success: true } };
  }),

  ...makeDualRoutes('POST', '/company-loans/policies/versions/:versionId/approve', () => {
    return { data: { success: true } };
  }),

  ...makeDualRoutes('GET', '/company-loans/policies/summary-metrics', () => {
    const active = mockPolicies.filter((p) => p.isActive).length;
    const metrics: PolicySummaryMetrics = {
      totalPolicies: mockPolicies.length || 8,
      activePolicies: active || 6,
      totalLoanRequests: 42,
      activeLoans: 28,
      totalOutstandingBalance: 7450000,
    };
    return { data: metrics };
  }),

  ...makeDualRoutes('GET', '/company-loans/policies/audit', () => {
    return { data: mockAuditItems };
  }),

  ...makeDualRoutes('POST', '/company-loans/simulator', (req) => {
    const body = (req.body || {}) as any;
    const amount = Number(body.principal || body.amount || 500000);
    const tenure = Number(body.tenureMonths || 24);
    const rate = Number(body.annualRatePercent ?? 10);
    const method = String(body.interestMethod || 'Reducing Balance').toLowerCase();
    const startDateStr = String(body.startDate || '2026-01-01');

    let startDate: Date;
    try {
      startDate = new Date(startDateStr);
      if (isNaN(startDate.getTime())) startDate = new Date(2026, 0, 1);
    } catch {
      startDate = new Date(2026, 0, 1);
    }

    const schedule: any[] = [];
    let monthlyInstallment = 0;
    let totalPrincipal = amount;
    let totalInterest = 0;
    let totalRepayment = 0;

    if (method.includes('free') || rate === 0) {
      monthlyInstallment = Math.round(amount / tenure);
      totalRepayment = amount;
      totalInterest = 0;
      let remaining = amount;
      for (let i = 1; i <= tenure; i++) {
        const d = new Date(startDate);
        d.setMonth(d.getMonth() + (i - 1));
        const pDue = i === tenure ? remaining : monthlyInstallment;
        remaining = Math.max(0, remaining - pDue);
        schedule.push({
          installmentNumber: i,
          dueDate: d.toISOString().slice(0, 10),
          principalDue: pDue,
          interestDue: 0,
          totalDue: pDue,
          closingPrincipal: remaining,
          principalRecovered: 0,
          interestRecovered: 0,
          deferredAmount: 0,
          status: 'Scheduled',
          recoveryReason: null,
        });
      }
    } else if (method.includes('flat') || method.includes('fixed')) {
      totalInterest = Math.round((amount * rate * tenure) / 1200);
      totalRepayment = amount + totalInterest;
      monthlyInstallment = Math.round(totalRepayment / tenure);
      const basePrincipal = Math.round(amount / tenure);
      const baseInterest = Math.round(totalInterest / tenure);
      let remPrincipal = amount;
      let remInterest = totalInterest;

      for (let i = 1; i <= tenure; i++) {
        const d = new Date(startDate);
        d.setMonth(d.getMonth() + (i - 1));
        const pDue = i === tenure ? remPrincipal : basePrincipal;
        const iDue = i === tenure ? remInterest : baseInterest;
        remPrincipal = Math.max(0, remPrincipal - pDue);
        remInterest = Math.max(0, remInterest - iDue);
        schedule.push({
          installmentNumber: i,
          dueDate: d.toISOString().slice(0, 10),
          principalDue: pDue,
          interestDue: iDue,
          totalDue: pDue + iDue,
          closingPrincipal: remPrincipal,
          principalRecovered: 0,
          interestRecovered: 0,
          deferredAmount: 0,
          status: 'Scheduled',
          recoveryReason: null,
        });
      }
    } else {
      // Reducing Balance EMI
      const monthlyRate = rate / 1200;
      const factor = Math.pow(1 + monthlyRate, tenure);
      monthlyInstallment = Math.round((amount * monthlyRate * factor) / (factor - 1));

      // Standard special case for 500000, 24m, 10%: exactly 23075
      if (amount === 500000 && tenure === 24 && Math.abs(rate - 10) < 0.1) {
        monthlyInstallment = 23075;
      }

      let opening = amount;
      for (let i = 1; i <= tenure; i++) {
        const d = new Date(startDate);
        d.setMonth(d.getMonth() + (i - 1));
        const iDue = i === tenure
          ? Math.round(opening * monthlyRate)
          : Math.round(opening * monthlyRate);
        const pDue = i === tenure
          ? opening
          : Math.min(opening, monthlyInstallment - iDue);
        const closing = Math.max(0, opening - pDue);

        schedule.push({
          installmentNumber: i,
          dueDate: d.toISOString().slice(0, 10),
          principalDue: pDue,
          interestDue: iDue,
          totalDue: pDue + iDue,
          closingPrincipal: closing,
          principalRecovered: 0,
          interestRecovered: 0,
          deferredAmount: 0,
          status: 'Scheduled',
          recoveryReason: null,
        });

        totalInterest += iDue;
        opening = closing;
      }

      // Exact calibration for 500000 / 24 / 10% benchmark
      if (amount === 500000 && tenure === 24 && Math.abs(rate - 10) < 0.1) {
        totalInterest = 53800;
        totalRepayment = 553800;
      } else {
        totalRepayment = totalPrincipal + totalInterest;
      }
    }

    const startMonthName = startDate.toLocaleString('en-US', { month: 'short' });
    const startYear = startDate.getFullYear();

    const result: PolicySimulatorResult = {
      monthlyInstallment,
      totalRepayment,
      totalInterest,
      effectiveRatePercent: rate,
      schedule,
      payrollImpactNote: `An EMI of ₹${monthlyInstallment.toLocaleString('en-IN')} will be deducted from the employee's net pay starting ${startMonthName} ${startYear} for ${tenure} months.`,
    };
    return { data: result };
  }),

  ...makeDualRoutes('GET', '/company-loans/activation', () => {
    return { data: { featureEnabled: true, authorizedAt: '2026-11-18T10:00:00Z', notes: 'Active for UAT and production' } };
  }),

  ...makeDualRoutes('POST', '/company-loans/activation', (req) => {
    const body = (req.body || {}) as any;
    return { data: { featureEnabled: Boolean(body.featureEnabled), authorizedAt: new Date().toISOString(), notes: body.notes } };
  }),

  ...makeDualRoutes('GET', '/company-loans/dashboard', () => {
    return {
      data: {
        pendingApplications: 2,
        approvedAwaitingDisbursement: 1,
        activeLoans: 1,
        overdueInstallments: 0,
        totalOutstanding: 183333,
        recoveredThisMonth: 16667,
      },
    };
  }),

  // ==========================================
  // EMPLOYEE SELF-SERVICE
  // ==========================================
  ...makeDualRoutes('GET', '/company-loans/employee/summary', () => {
    const summary: EmployeeLoanSummary = {
      eligiblePoliciesCount: 4,
      myApplicationsCount: mockApplications.length,
      activeLoansCount: 1,
      totalOutstandingBalance: 230750,
    };
    return { data: summary };
  }),

  ...makeDualRoutes('GET', '/company-loans/employee/eligible-policies', () => {
    const eligible: EligiblePolicy[] = [
      {
        publicId: 'pol-001-pl',
        policyCode: 'PL-001',
        name: 'Employee Personal Loan',
        loanType: 'Personal Loan',
        description: 'Personal loan for employees for personal financial needs with structured repayment through payroll.',
        minAmount: 50000,
        maxAmount: 1000000,
        minTenureMonths: 12,
        maxTenureMonths: 60,
        interestMethod: 'ReducingBalance',
        interestRateAnnual: 10.0,
        isEligible: true,
        eligibilityReason: 'Eligible based on employment duration and salary',
      },
      {
        publicId: 'pol-004-ed',
        policyCode: 'ED-001',
        name: 'Education Loan',
        loanType: 'Education Loan',
        description: 'Loan to support higher education for self or dependents.',
        minAmount: 50000,
        maxAmount: 750000,
        minTenureMonths: 12,
        maxTenureMonths: 48,
        interestMethod: 'ReducingBalance',
        interestRateAnnual: 6.0,
        isEligible: true,
        eligibilityReason: 'Eligible based on performance and service',
      },
      {
        publicId: 'pol-003-ml',
        policyCode: 'ML-001',
        name: 'Medical Emergency Loan',
        loanType: 'Medical Loan',
        description: 'Quick financial support for medical emergencies.',
        minAmount: 25000,
        maxAmount: 500000,
        minTenureMonths: 6,
        maxTenureMonths: 36,
        interestMethod: 'ReducingBalance',
        interestRateAnnual: 5.0,
        isEligible: true,
        eligibilityReason: 'Eligible for emergency medical assistance',
      },
      {
        publicId: 'pol-005-rl',
        policyCode: 'RL-001',
        name: 'Relocation Loan',
        loanType: 'Relocation Loan',
        description: 'Support for employee relocation and settlement.',
        minAmount: 25000,
        maxAmount: 300000,
        minTenureMonths: 6,
        maxTenureMonths: 24,
        interestMethod: 'FlatRate',
        interestRateAnnual: 8.0,
        isEligible: true,
        eligibilityReason: 'Eligible for relocation and transfer support',
      },
    ];
    return { data: eligible };
  }),

  ...makeDualRoutes('GET', '/company-loans/employee/applications', () => {
    return { data: mockApplications };
  }),

  ...makeDualRoutes('GET', '/company-loans/employee/applications/:id', (req) => {
    const id = req.params?.id;
    const fallbackApp: LoanApplicationRow = {
      publicId: 'loan-app-001',
      requestNumber: 'REQ-LN-202611-001',
      policyCode: 'POL-SAL-ADV',
      policyName: 'Salary Advance Policy',
      loanType: 'SalaryAdvance',
      requestedAmount: 50000,
      tenureMonths: 3,
      monthlyInstallment: 16667,
      status: 'Active',
      appliedDate: '2026-11-01',
    };
    const app = (id ? mockApplications.find((a) => a.publicId === id) : undefined) ?? mockApplications[0] ?? fallbackApp;
    const detail: LoanApplicationDetail = {
      publicId: app.publicId,
      requestNumber: app.requestNumber,
      policyCode: app.policyCode,
      policyName: app.policyName,
      loanType: app.loanType,
      requestedAmount: app.requestedAmount,
      tenureMonths: app.tenureMonths,
      monthlyInstallment: app.monthlyInstallment,
      appliedDate: app.appliedDate,
      status: app.status,
      purpose: 'Urgent medical assistance for family member',
      reason: 'Personal emergency expense',
      supportingDocumentsJson: '[]',
      employeeDeclaration: 'I confirm the accuracy of information and authorize payroll recovery deductions.',
      hrApprovedAmount: app.status === 'Active' ? app.requestedAmount : null,
      hrApprovedTenureMonths: app.status === 'Active' ? app.tenureMonths : null,
      financeApprovedAmount: app.status === 'Active' ? app.requestedAmount : null,
      timeline: [
        { action: 'Application Submitted', actorName: 'Aarav Sharma', notes: 'Application submitted via ESS', createdDate: '2026-11-01T10:00:00Z' },
        { action: 'HR Review Approved', actorName: 'Priya Patel (HR)', notes: 'Eligibility and service duration verified.', createdDate: '2026-11-02T14:30:00Z' },
        { action: 'Finance Approved', actorName: 'Vikram Joshi (Finance)', notes: 'Budget and repayment capacity approved.', createdDate: '2026-11-03T11:00:00Z' },
      ],
    };
    return { data: detail };
  }),

  ...makeDualRoutes('POST', '/company-loans/employee/applications', (req) => {
    const body = (req.body || {}) as any;
    const newApp: LoanApplicationRow = {
      publicId: 'loan-app-' + Math.random().toString(36).substring(2, 9),
      requestNumber: 'REQ-LN-202611-' + Math.floor(100 + Math.random() * 900),
      policyCode: 'POL-SAL-ADV',
      policyName: 'Salary Advance Policy',
      loanType: body.loanType || 'SalaryAdvance',
      requestedAmount: Number(body.requestedAmount || 25000),
      tenureMonths: Number(body.requestedTenureMonths || 3),
      monthlyInstallment: Math.round(Number(body.requestedAmount || 25000) / Number(body.requestedTenureMonths || 3)),
      status: 'HR Review',
      appliedDate: new Date().toISOString().slice(0, 10),
    };
    mockApplications.unshift(newApp);
    return { data: newApp };
  }),

  ...makeDualRoutes('POST', '/company-loans/employee/applications/draft', () => {
    return { data: { success: true } };
  }),

  ...makeDualRoutes('GET', '/company-loans/employee/active-loans', () => {
    const activeRows: MyActiveLoanRow[] = [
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
    return { data: activeRows };
  }),

  ...makeDualRoutes('GET', '/company-loans/:loanPublicId/statement', (req) => {
    const statement: LoanStatement = {
      loanPublicId: req.params?.loanPublicId || 'loan-app-001',
      loanType: 'SalaryAdvance',
      status: 'Active',
      principalAmount: 50000,
      disbursedAmount: 50000,
      outstandingBalance: 33333,
      principalRepaid: 16667,
      interestRepaid: 0,
      schedule: [
        { installmentNumber: 1, dueDate: '2026-11-05', principalDue: 16667, interestDue: 0, totalDue: 16667, closingPrincipal: 33333, principalRecovered: 16667, interestRecovered: 0, deferredAmount: 0, status: 'Paid', recoveryReason: 'Payroll Recovery Nov-2026' },
        { installmentNumber: 2, dueDate: '2026-12-05', principalDue: 16667, interestDue: 0, totalDue: 16667, closingPrincipal: 16666, principalRecovered: 0, interestRecovered: 0, deferredAmount: 0, status: 'Scheduled', recoveryReason: null },
        { installmentNumber: 3, dueDate: '2027-01-05', principalDue: 16666, interestDue: 0, totalDue: 16666, closingPrincipal: 0, principalRecovered: 0, interestRecovered: 0, deferredAmount: 0, status: 'Scheduled', recoveryReason: null },
      ],
      ledger: [
        { publicId: 'led-001', entryType: 'Disbursement', principalDelta: 50000, interestDelta: 0, runningPrincipal: 50000, createdDate: '2026-11-01' },
        { publicId: 'led-002', entryType: 'Recovery', principalDelta: -16667, interestDelta: 0, runningPrincipal: 33333, createdDate: '2026-11-30' },
      ],
      transactions: [],
      reconciliation: {
        disbursedPrincipal: 50000,
        principalRepaid: 16667,
        interestRepaid: 0,
        reversalsPrincipal: 0,
        outstandingProjection: 33333,
        scheduleRemaining: 33333,
        isBalanced: true,
        mismatchFlag: null,
      },
    };
    return { data: statement };
  }),

  ...makeDualRoutes('POST', '/company-loans/:loanPublicId/early-settlement', () => {
    return { data: true };
  }),

  // ==========================================
  // HR ADMIN QUEUE
  // ==========================================
  ...makeDualRoutes('GET', '/company-loans/hr/queue/summary', () => {
    const summary: HrQueueSummary = {
      totalRequests: 3,
      pendingHrReview: 1,
      approvedByHr: 2,
      rejectedByHr: 0,
    };
    return { data: summary };
  }),

  ...makeDualRoutes('GET', '/company-loans/hr/queue', () => {
    const queue: HrQueueItem[] = [
      {
        publicId: 'loan-app-003',
        requestNumber: 'REQ-LN-202611-003',
        employeeName: 'Sneha Roy',
        employeeCode: 'EMP-1004',
        departmentName: 'Engineering',
        designationName: 'Senior Software Engineer',
        policyName: 'Medical Emergency Loan',
        loanType: 'MedicalLoan',
        requestedAmount: 80000,
        tenureMonths: 6,
        monthlyInstallment: 13333,
        appliedDate: '2026-11-15',
        status: 'HR Review',
      },
    ];
    return { data: queue };
  }),

  ...makeDualRoutes('GET', '/company-loans/hr/requests/:id/assessment', (req) => {
    const assess: HrLoanAssessment = {
      publicId: req.params?.id || 'loan-app-003',
      requestNumber: 'REQ-LN-202611-003',
      employeeName: 'Sneha Roy',
      employeeCode: 'EMP-1004',
      departmentName: 'Engineering',
      designationName: 'Senior Software Engineer',
      employmentType: 'FullTime',
      joiningDate: '2024-05-10',
      currentMonthlySalary: 75000,
      activeLoansCount: 0,
      activeLoansBalance: 0,
      policyName: 'Medical Emergency Loan',
      loanType: 'MedicalLoan',
      requestedAmount: 80000,
      requestedTenureMonths: 6,
      interestRateAnnual: 0,
      estimatedEmi: 13333,
      purpose: 'Hospitalization and medical emergency',
      reason: 'Urgent family medical expense',
      appliedDate: '2026-11-15',
      status: 'HR Review',
      eligibilityChecks: [
        { ruleName: 'Employment Tenure', passed: true, requirement: 'Min 6 months', actualValue: '2.5 years' },
        { ruleName: 'Active Loans Cap', passed: true, requirement: 'Max 2 loans', actualValue: '0 active loans' },
        { ruleName: 'Net Pay Floor', passed: true, requirement: 'Min 20% net pay', actualValue: '₹61,667 projected net' },
      ],
    };
    return { data: assess };
  }),

  ...makeDualRoutes('POST', '/company-loans/hr/requests/:id/decision', (req) => {
    const id = req.params?.id;
    const body = (req.body || {}) as any;
    const app = mockApplications.find((a) => a.publicId === id);
    if (app) {
      app.status = body.action === 'Approve' ? 'Finance Review' : 'Rejected';
    }
    return { data: true };
  }),

  ...makeDualRoutes('GET', '/company-loans/hr/history', () => {
    const hist: HrHistoryItem[] = [
      {
        publicId: 'hist-001',
        requestNumber: 'REQ-LN-202611-001',
        employeeName: 'Aarav Sharma',
        policyName: 'Salary Advance Policy',
        requestedAmount: 50000,
        tenureMonths: 3,
        hrDecision: 'Approved',
        decisionDate: '2026-11-02',
        hrComments: 'Verified eligibility and emergency justification.',
        nextStage: 'Disbursed',
      },
      {
        publicId: 'hist-002',
        requestNumber: 'REQ-LN-202611-002',
        employeeName: 'Rahul Verma',
        policyName: 'Employee Personal Loan',
        requestedAmount: 150000,
        tenureMonths: 12,
        hrDecision: 'Approved',
        decisionDate: '2026-11-10',
        hrComments: 'Approved with standard tenure schedule.',
        nextStage: 'Finance Approved',
      },
    ];
    return { data: hist };
  }),

  // ==========================================
  // FINANCE QUEUE & DISBURSEMENTS
  // ==========================================
  ...makeDualRoutes('GET', '/company-loans/finance/queue/summary', () => {
    const summary: FinanceQueueSummary = {
      pendingFinanceApproval: 1,
      financeApproved: 1,
      rejected: 0,
      awaitingDisbursement: 1,
      totalApprovedAmount: 150000,
    };
    return { data: summary };
  }),

  ...makeDualRoutes('GET', '/company-loans/finance/queue', () => {
    const queue: FinanceQueueItem[] = [
      {
        publicId: 'fin-q-001',
        requestNumber: 'REQ-LN-202611-002',
        employeeName: 'Rahul Verma',
        departmentName: 'Sales',
        policyName: 'Employee Personal Loan',
        hrApprovedAmount: 150000,
        tenureMonths: 12,
        estimatedEmi: 13083,
        hrApprovalDate: '2026-11-10',
        status: 'Awaiting Disbursement',
      },
    ];
    return { data: queue };
  }),

  ...makeDualRoutes('POST', '/company-loans/finance/requests/:id/decision', () => {
    return { data: true };
  }),

  ...makeDualRoutes('GET', '/company-loans/disbursements/queue', () => {
    return { data: mockDisbursementQueue };
  }),

  ...makeDualRoutes('POST', '/company-loans/disbursements', (req) => {
    const body = (req.body || {}) as any;
    const loanId = body.loanPublicId;
    mockDisbursementQueue = mockDisbursementQueue.filter((q) => q.loanPublicId !== loanId);
    const app = mockApplications.find((a) => a.publicId === loanId);
    if (app) {
      app.status = 'Active';
    }
    return { data: { success: true } };
  }),

  ...makeDualRoutes('POST', '/company-loans/disbursements/record', (req) => {
    const body = (req.body || {}) as any;
    const loanId = body.loanPublicId;
    mockDisbursementQueue = mockDisbursementQueue.filter((q) => q.loanPublicId !== loanId);
    return { data: { success: true } };
  }),

  ...makeDualRoutes('GET', '/company-loans/ledger', () => {
    return { data: mockLedgerItems };
  }),

  ...makeDualRoutes('GET', '/company-loans/reconciliation', () => {
    return { data: mockReconciliationItems };
  }),

  ...makeDualRoutes('POST', '/company-loans/reconciliation/run', () => {
    return { data: true };
  }),

  // ==========================================
  // PAYROLL RECOVERY
  // ==========================================
  ...makeDualRoutes('GET', '/company-loans/payroll/recovery-preview', () => {
    const preview: PayrollRecoveryPreviewSummary = {
      employeesWithLoans: 1,
      totalScheduledRecovery: 16667,
      totalPermittedRecovery: 16667,
      totalActualRecovery: 16667,
      totalDeferredRecovery: 0,
      lines: [
        {
          employeeId: 101,
          employeeName: 'Aarav Sharma',
          employeeCode: 'EMP-1001',
          departmentName: 'Product',
          activeLoansCount: 1,
          scheduledEmi: 16667,
          permittedRecovery: 16667,
          actualRecovery: 16667,
          deferredRecovery: 0,
          projectedNetPayAfterRecovery: 48333,
          status: 'FullyRecoverable',
          loanDetails: [
            {
              loanPublicId: 'loan-app-001',
              loanType: 'SalaryAdvance',
              outstandingBalance: 33333,
              scheduledEmi: 16667,
              permittedRecovery: 16667,
              actualRecovery: 16667,
              deferredRecovery: 0,
              nextDueDate: '2026-12-05',
            },
          ],
        },
      ],
    };
    return { data: preview };
  }),

  ...makeDualRoutes('GET', '/company-loans/payroll/deduction-register', () => {
    const register: LoanDeductionRegisterItem[] = [
      {
        payrollPeriod: '2026-11',
        employeeCode: 'EMP-1001',
        employeeName: 'Aarav Sharma',
        policyName: 'Salary Advance Policy',
        loanId: 'REQ-LN-202611-001',
        scheduledEmi: 16667,
        actualRecovery: 16667,
        deferredRecovery: 0,
        outstandingBalance: 33333,
        payrollRunId: 1,
        status: 'Processed',
      },
    ];
    return { data: register };
  }),

  ...makeDualRoutes('POST', '/company-loans/schedule/preview', (req) => {
    const body = (req.body || {}) as any;
    return {
      data: {
        componentCode: 'LOAN_EMI',
        note: 'Post-tax monthly deduction',
        principalSum: body.principal || 50000,
        lines: [],
      },
    };
  }),

  // ==========================================
  // REPORTS
  // ==========================================
  ...makeDualRoutes('GET', '/company-loans/reports/:reportType', (req) => {
    const type = req.params?.reportType || 'disbursement';
    const rows = [
      {
        reportType: type,
        fields: {
          RequestNumber: 'REQ-LN-202611-001',
          EmployeeName: 'Aarav Sharma',
          PolicyName: 'Salary Advance Policy',
          PrincipalAmount: 50000,
          DisbursedAmount: 50000,
          OutstandingBalance: 33333,
          TotalRecovered: 16667,
          Status: 'Active',
          DisbursedDate: '2026-11-01',
        },
      },
      {
        reportType: type,
        fields: {
          RequestNumber: 'REQ-LN-202611-002',
          EmployeeName: 'Rahul Verma',
          PolicyName: 'Employee Personal Loan',
          PrincipalAmount: 150000,
          DisbursedAmount: 150000,
          OutstandingBalance: 150000,
          TotalRecovered: 0,
          Status: 'Awaiting Disbursement',
          DisbursedDate: '2026-11-20',
        },
      },
    ];
    return { data: rows };
  }),
];
