import { describe, expect, it } from 'vitest';

import {
  DEFAULT_PAYROLL_SETUP_STEP,
  PAYROLL_SETUP_GROUPS,
  PAYROLL_SETUP_STEPS,
  getPayrollSetupGroupForStep,
  isPayrollSetupStep,
} from './payrollSetup.constants';
import { GLOBAL_PAYROLL_ROUTES } from './globalPayroll.constants';
import { globalPayrollModule } from '../global-payroll.module';

describe('Global Payroll simplified workflow navigation', () => {
  it('exposes the streamlined top-level navigation in exact workflow order', () => {
    const labels = globalPayrollModule.navigation.map((item) => item.label);
    expect(labels).toEqual([
      'Overview',
      'Payroll Setup',
      'Payroll Defaults',
      'Run Payroll Desk',
      'Release Payslip',
      'Reports & Audit',
    ]);
  });

  it('removes redundant standalone workspaces from navigation and setup steps', () => {
    const navKeys = globalPayrollModule.navigation.map((item) => item.key);
    const navPaths = globalPayrollModule.navigation.map((item) => item.path);
    const stepKeys = PAYROLL_SETUP_STEPS.map((s) => s.key);
    const groupKeys = PAYROLL_SETUP_GROUPS.map((g) => g.key);

    for (const removed of [
      'payroll-policies',
      'time-masters',
      'calculation-settings',
      'configuration-templates',
      'configuration-profiles',
      'configuration-publishing',
      'demo-packages',
    ]) {
      expect(navKeys).not.toContain(`global-payroll.${removed}`);
      expect(navPaths).not.toContain(`/global-payroll/${removed}`);
      expect(stepKeys).not.toContain(removed);
      expect(groupKeys).not.toContain(removed);
    }
  });

  it('places Employee Payroll Setup after Salary Structures in the Payroll Setup bar', () => {
    expect(GLOBAL_PAYROLL_ROUTES.payrollDefaults).toBe('/global-payroll/payroll-defaults');
    expect(isPayrollSetupStep('employee-payroll-setup')).toBe(true);
    expect(isPayrollSetupStep('payroll-defaults')).toBe(false);
    expect(getPayrollSetupGroupForStep('employee-payroll-setup')?.key).toBe(
      'employee-payroll-setup',
    );
    expect(DEFAULT_PAYROLL_SETUP_STEP).toBe('global-components');
  });

  it('preserves Payroll Setup, Salary Structures, Employee Payroll Setup, and Document Configuration groups', () => {
    const groupKeys = PAYROLL_SETUP_GROUPS.map((g) => g.key);
    expect(groupKeys).toEqual([
      'company-country',
      'payroll-setup',
      'salary-structures',
      'employee-payroll-setup',
      'document-configuration',
    ]);

    const payrollSetupSteps = PAYROLL_SETUP_GROUPS.find((g) => g.key === 'payroll-setup')?.steps.map(
      (s) => s.key,
    );
    expect(payrollSetupSteps).toEqual([
      'global-components',
      'statutory-rules',
      'formula-builder',
      'loan-advance-policies',
    ]);
  });
});
