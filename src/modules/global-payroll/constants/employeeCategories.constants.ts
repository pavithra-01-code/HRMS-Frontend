/** Canonical Global Payroll employee categories for structure eligibility. */
export const GLOBAL_PAYROLL_EMPLOYEE_CATEGORIES = [
  'Intern',
  'Probationary',
  'Regular',
  'Fixed-Term',
  'Temporary',
  'Part-Time',
  'Consultant',
  'Freelancer',
] as const;

export type GlobalPayrollEmployeeCategory = (typeof GLOBAL_PAYROLL_EMPLOYEE_CATEGORIES)[number];

/**
 * Wildcard option for salary-structure eligibility only (not an employee category).
 * A structure mapped to this matches every employee category.
 */
export const GLOBAL_PAYROLL_ALL_EMPLOYEES = 'All Employees';

/** Structure picker options: wildcard first, then the canonical categories. */
export const GLOBAL_PAYROLL_STRUCTURE_CATEGORY_OPTIONS = [
  GLOBAL_PAYROLL_ALL_EMPLOYEES,
  ...GLOBAL_PAYROLL_EMPLOYEE_CATEGORIES,
] as const;
