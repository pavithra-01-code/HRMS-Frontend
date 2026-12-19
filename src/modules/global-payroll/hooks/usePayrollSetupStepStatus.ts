import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { companyLoanKeys, companyLoansApi } from '@/services/hrms/companyLoans';

import type { PayrollSetupStepKey, StepStatusTone } from '../constants/payrollSetup.constants';
import {
  useCalculationSettingsByProfile,
  useGlobalPayrollComponentSummary,
  useGlobalPayrollConfigurationProfile,
  useGlobalPayrollCountryPackSummary,
  useGlobalPayrollFormulas,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizationSummary,
  useGlobalPayrollPayslipTemplates,
  useGlobalPayrollPolicySummary,
  useGlobalPayrollSalaryStructureSummary,
  useGlobalPayrollStatutoryRuleSummary,
  useTimeMastersMapping,
} from './useGlobalPayroll';

function toneFromCount(count: number | undefined | null): StepStatusTone {
  if (!count || count <= 0) return 'pending';
  return 'completed';
}

function toneFromProfileModuleStatus(status: string | undefined | null): StepStatusTone {
  const normalized = String(status ?? '').toLowerCase();
  if (!normalized || normalized === 'notstarted' || normalized === 'not_started') return 'pending';
  if (normalized === 'ready' || normalized === 'completed' || normalized === 'published') {
    return 'completed';
  }
  if (
    normalized === 'error' ||
    normalized === 'failed' ||
    normalized === 'actionrequired' ||
    normalized === 'action_required'
  ) {
    return 'action_required';
  }
  return 'in_progress';
}

/**
 * Derives step status from real list/summary/profile module readiness.
 * Never marks a step completed merely because its page was opened.
 */
export function usePayrollSetupStepStatus(options: {
  organizationId?: string;
  legalEntityId?: string;
  profileId?: string;
}) {
  const orgSummary = useGlobalPayrollOrganizationSummary();
  const legalEntities = useGlobalPayrollLegalEntities();
  const packSummary = useGlobalPayrollCountryPackSummary();
  const componentSummary = useGlobalPayrollComponentSummary();
  const formulas = useGlobalPayrollFormulas();
  const statutorySummary = useGlobalPayrollStatutoryRuleSummary();
  const policySummary = useGlobalPayrollPolicySummary();
  const structureSummary = useGlobalPayrollSalaryStructureSummary();
  const profile = useGlobalPayrollConfigurationProfile(options.profileId || null);
  const timeMasters = useTimeMastersMapping(options.legalEntityId || null, options.profileId);
  const calcSettings = useCalculationSettingsByProfile(options.profileId || null);
  const payslipTemplates = useGlobalPayrollPayslipTemplates();
  const loanPolicies = useQuery({
    queryKey: companyLoanKeys.policies(),
    queryFn: companyLoansApi.policies,
    retry: false,
  });

  return useMemo(() => {
    const orgCount = orgSummary.data?.totalOrganizations ?? 0;
    const leRows = legalEntities.data ?? [];
    const leCount = options.organizationId
      ? leRows.filter((e) => e.organizationId === options.organizationId).length
      : leRows.length;

    const packCount = packSummary.data?.activeCountryPacks ?? 0;
    const componentCount = componentSummary.data?.totalComponents ?? 0;
    const formulaCount = formulas.data?.length ?? 0;
    const statutoryCount = statutorySummary.data?.totalRules ?? 0;
    const policyCount = policySummary.data?.totalPolicies ?? 0;
    const structureCount = structureSummary.data?.totalStructures ?? 0;
    const payslipCount = payslipTemplates.data?.length ?? 0;
    const activeLoanPolicyCount = (loanPolicies.data ?? []).filter((p) => p.isActive).length;

    const hasDefaults =
      policyCount > 0 || Boolean(timeMasters.data?.id) || Boolean(calcSettings.data?.id);

    const status: Partial<Record<PayrollSetupStepKey, StepStatusTone>> = {
      organization: toneFromCount(orgCount),
      'legal-entities': toneFromCount(leCount),
      'country-packs': toneFromCount(packCount),
      'global-components': toneFromCount(componentCount),
      'statutory-rules': toneFromCount(statutoryCount),
      'formula-builder': toneFromCount(formulaCount),
      'loan-advance-policies': toneFromCount(activeLoanPolicyCount),
      'salary-structures': toneFromCount(structureCount),
      'employee-payroll-setup': hasDefaults ? 'completed' : 'pending',
      'payslip-templates': toneFromCount(payslipCount),
    };

    for (const mod of profile.data?.modules ?? []) {
      const key = mod.moduleKey as PayrollSetupStepKey;
      if (!(key in status)) continue;
      if (key === 'organization' || key === 'legal-entities' || key === 'country-packs') {
        continue;
      }
      status[key] = toneFromProfileModuleStatus(mod.status);
    }

    return status;
  }, [
    orgSummary.data,
    legalEntities.data,
    options.organizationId,
    options.legalEntityId,
    options.profileId,
    packSummary.data,
    componentSummary.data,
    formulas.data,
    statutorySummary.data,
    policySummary.data,
    structureSummary.data,
    profile.data,
    timeMasters.data,
    calcSettings.data,
    payslipTemplates.data,
    loanPolicies.data,
  ]);
}
