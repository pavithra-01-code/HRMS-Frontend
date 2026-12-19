export const LOANS_ADVANCES_ROUTES = {
  root: '/loans',
  superAdmin: {
    policies: '/loans/policies',
    simulator: '/loans/simulator',
    audit: '/loans/audit',
  },
  employee: {
    availablePolicies: '/loans/available-policies',
    myApplications: '/loans/my-applications',
    myLoans: '/loans/my-loans',
    statement: '/loans/statement',
  },
  hrAdmin: {
    queue: '/loans/hr-queue',
    history: '/loans/hr-history',
  },
  finance: {
    queue: '/loans/finance-queue',
    disbursements: '/loans/disbursement-queue',
    ledger: '/loans/ledger',
    reconciliation: '/loans/reconciliation',
    reports: '/loans/reports',
  },
  payroll: {
    preview: '/loans/payroll-preview',
    register: '/loans/deduction-register',
  },
} as const;

export const LOAN_TYPES = [
  { value: 'Personal Loan', label: 'Personal Loan' },
  { value: 'Salary Advance', label: 'Salary Advance' },
] as const;

export const INTEREST_METHODS = [
  { value: 'InterestFreeEqualPrincipal', label: 'Interest-Free (Equal Installment)' },
  { value: 'ReducingBalance', label: 'Reducing Balance Interest' },
  { value: 'FlatRate', label: 'Fixed / Flat Rate Interest' },
] as const;

export const REPAYMENT_FREQUENCIES = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'BiWeekly', label: 'Bi-Weekly' },
  { value: 'Weekly', label: 'Weekly' },
] as const;

export const LOAN_STATUSES = [
  'Draft',
  'Submitted',
  'Under HR Review',
  'HR Approved',
  'HR Rejected',
  'Under Finance Review',
  'Finance Approved',
  'Finance Rejected',
  'Disbursed',
  'PartiallyRepaid',
  'Active',
  'Closed',
  'Cancelled',
] as const;

export const RECONCILIATION_STATUSES = [
  'Balanced',
  'Unbalanced',
  'Under-Recovered',
  'Over-Recovered',
  'Deferred',
] as const;

export const REPORT_TYPES = [
  { id: 'active-loans', name: 'Active Loans Report' },
  { id: 'disbursement-register', name: 'Loan Disbursement Register' },
  { id: 'recovery-summary', name: 'Payroll Recovery Summary' },
  { id: 'defaulters-deferred', name: 'Defaulters & Deferred Deductions' },
  { id: 'interest-income', name: 'Interest Income Report' },
  { id: 'policy-utilization', name: 'Policy-Wise Loan Utilization' },
  { id: 'taxable-benefit', name: 'Taxable Benefit / Perquisite Value' },
  { id: 'early-settlements', name: 'Early Settlements & Foreclosures' },
  { id: 'audit-trail', name: 'Loan Audit Trail' },
] as const;
