import LoanPoliciesPage from '@/modules/loans-advances/pages/super-admin/LoanPoliciesPage';

/**
 * Thin workspace panel embedding the existing Payroll Loan & Advance Policies
 * module directly inside Global Payroll → Payroll Setup without duplicating
 * APIs, state, or workflow screens.
 */
export function LoanAdvancePoliciesWorkspacePanel() {
  return <LoanPoliciesPage embedded />;
}
