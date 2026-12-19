import { CheckCircle2, Globe2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSubtabSwitches } from '@/hooks/modules/useSubtabSwitches';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import { cn } from '@/utils/cn';

import { AuditReconciliationWorkspacePanel } from '../components/AuditReconciliationWorkspacePanel';
import { CountryPacksWorkspacePanel } from '../components/CountryPacksWorkspacePanel';
import { EmployeePayrollSetupWorkspacePanel } from '../components/EmployeePayrollSetupWorkspacePanel';
import { FormulaBuilderWorkspace } from '../components/FormulaBuilderWorkspace';
import { GlobalComponentsWorkspacePanel } from '../components/GlobalComponentsWorkspacePanel';
import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { LegalEntitiesWorkspacePanel } from '../components/LegalEntitiesWorkspacePanel';
import { LoanAdvancePoliciesWorkspacePanel } from '../components/LoanAdvancePoliciesWorkspacePanel';
import { OrganizationsWorkspacePanel } from '../components/OrganizationsWorkspacePanel';
import { PayrollDefaultsWorkspacePanel } from '../components/PayrollDefaultsWorkspacePanel';
import { PayrollReportsWorkspacePanel } from '../components/PayrollReportsWorkspacePanel';
import { PayrollRunDeskWorkspacePanel } from '../components/PayrollRunDeskWorkspacePanel';
import { PayslipsWorkspacePanel } from '../components/PayslipsWorkspacePanel';
import { PayslipTemplatesWorkspacePanel } from '../components/PayslipTemplatesWorkspacePanel';
import { SalaryStructuresWorkspacePanel } from '../components/SalaryStructuresWorkspacePanel';
import { StatutoryRulesWorkspacePanel } from '../components/StatutoryRulesWorkspacePanel';
import { WorkspaceContextBar } from '../components/workspace/WorkspaceContextBar';
import { PayrollSetupStepFooter } from '../components/workspace/PayrollSetupStepFooter';
import { PayrollSetupTopNav } from '../components/workspace/PayrollSetupTopNav';
import { GLOBAL_PAYROLL_ROUTES } from '../constants/globalPayroll.constants';
import {
  PAYROLL_SETUP_STEPS,
  getPayrollSetupGroupForStep,
  getPayrollSetupStep,
  isPayrollSetupStep,
  type PayrollSetupGroupKey,
  type PayrollSetupStepKey,
} from '../constants/payrollSetup.constants';
import { WorkspaceProvider, useWorkspaceContext } from '../context/WorkspaceContext';
import {
  useConfigurationProfileLifecycle,
  useGlobalPayrollConfigurationProfile,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollOrganizations,
  useGlobalPayrollTemplate,
  useGlobalPayrollTemplates,
  useResolveConfigurationProfile,
  useSaveConfigurationProfile,
} from '../hooks/useGlobalPayroll';
import { useGlobalPayrollSessionScope } from '../hooks/useGlobalPayrollSessionScope';
import { usePayrollSetupStepStatus } from '../hooks/usePayrollSetupStepStatus';
import { countryFlagEmoji, templateStatusTone } from '../utils/status';
import type { WorkspaceModuleKey } from '../constants/globalPayroll.constants';

function FormulaBuilderPanel({
  countryCode,
  currencyCode,
  initialComponentCode,
  initialStatutoryRuleCode,
}: {
  countryCode: string;
  currencyCode: string;
  initialComponentCode?: string | null;
  initialStatutoryRuleCode?: string | null;
}) {
  return (
    <FormulaBuilderWorkspace
      key={`formula-${countryCode}-${currencyCode}-${initialComponentCode ?? 'none'}-${initialStatutoryRuleCode ?? 'none'}`}
      countryCode={countryCode || 'IN'}
      currencyCode={currencyCode || 'INR'}
      initialComponentCode={initialComponentCode}
      initialStatutoryRuleCode={initialStatutoryRuleCode}
    />
  );
}

function WorkspaceModulePanel({
  module,
  countryCode,
  currencyCode,
  componentCode,
  statutoryRuleCode,
}: {
  module: WorkspaceModuleKey;
  countryCode: string;
  currencyCode: string;
  componentCode?: string | null;
  statutoryRuleCode?: string | null;
}) {
  if (module === 'organization') return <OrganizationsWorkspacePanel />;
  if (module === 'legal-entities') return <LegalEntitiesWorkspacePanel />;
  if (module === 'country-packs') return <CountryPacksWorkspacePanel />;
  if (module === 'global-components') return <GlobalComponentsWorkspacePanel />;
  if (module === 'formula-builder') {
    return (
      <FormulaBuilderPanel
        countryCode={countryCode}
        currencyCode={currencyCode}
        initialComponentCode={componentCode}
        initialStatutoryRuleCode={statutoryRuleCode}
      />
    );
  }
  if (module === 'statutory-rules') return <StatutoryRulesWorkspacePanel />;
  if (module === 'loan-advance-policies') return <LoanAdvancePoliciesWorkspacePanel />;
  if (module === 'salary-structures') return <SalaryStructuresWorkspacePanel />;
  if (module === 'payroll-defaults') return <PayrollDefaultsWorkspacePanel />;
  if (module === 'payslip-templates') return <PayslipTemplatesWorkspacePanel />;
  if (module === 'employee-payroll-setup') return <EmployeePayrollSetupWorkspacePanel />;
  if (module === 'payroll-run-desk') return <PayrollRunDeskWorkspacePanel />;
  if (module === 'payslips') return <PayslipsWorkspacePanel />;
  if (module === 'payroll-reports') return <PayrollReportsWorkspacePanel />;
  if (module === 'audit-reconciliation') return <AuditReconciliationWorkspacePanel />;
  return null;
}

function WorkspaceInner() {
  const workspace = useWorkspaceContext();
  const { lockedCountryCode, legalEntityId: sessionLegalEntityId } = useGlobalPayrollSessionScope();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const organizations = useGlobalPayrollOrganizations();
  const legalEntities = useGlobalPayrollLegalEntities();
  const countryPacks = useGlobalPayrollCountryPacks();
  const templates = useGlobalPayrollTemplates(
    workspace.organizationId || workspace.countryPackId
      ? {
          organizationId: workspace.organizationId || undefined,
          countryCode: countryPacks.data?.find((p) => p.id === workspace.countryPackId)
            ?.countryCode,
        }
      : undefined,
  );
  const templateDetail = useGlobalPayrollTemplate(workspace.templateId || null);
  const profileQuery = useGlobalPayrollConfigurationProfile(workspace.profileId || null);
  const resolveProfile = useResolveConfigurationProfile();
  const saveProfile = useSaveConfigurationProfile();
  const lifecycle = useConfigurationProfileLifecycle();
  const stepStatus = usePayrollSetupStepStatus({
    organizationId: workspace.organizationId,
    legalEntityId: workspace.legalEntityId,
    profileId: workspace.profileId,
  });

  const isSetupStep = isPayrollSetupStep(workspace.module);
  const setupStep = isSetupStep ? (workspace.module as PayrollSetupStepKey) : null;
  const stepMeta = setupStep ? getPayrollSetupStep(setupStep) : null;
  // Steps switched off in Access Control → Modules are skipped (and never opened).
  const subtabs = useSubtabSwitches('global-payroll.payroll-setup');
  const enabledSteps = PAYROLL_SETUP_STEPS.filter((step) => subtabs.isOn(step.key));
  const stepIndex = setupStep ? enabledSteps.findIndex((step) => step.key === setupStep) : -1;
  const previousStep = stepIndex > 0 ? (enabledSteps[stepIndex - 1]?.key ?? null) : null;
  const nextStep = stepIndex >= 0 ? (enabledSteps[stepIndex + 1]?.key ?? null) : null;
  const setupStepOff = Boolean(setupStep) && !subtabs.isOn(setupStep ?? '');
  const firstEnabledStep = enabledSteps[0]?.key;
  const firstStepOf = (groupKey: PayrollSetupGroupKey) =>
    enabledSteps.find((step) => step.groupKey === groupKey)?.key;

  useEffect(() => {
    if (setupStepOff && firstEnabledStep) workspace.setModule(firstEnabledStep);
  }, [setupStepOff, firstEnabledStep, workspace]);

  const scopedCountryPacks = useMemo(() => {
    const rows = countryPacks.data ?? [];
    if (!lockedCountryCode) return rows;
    return rows.filter(
      (p) => String(p.countryCode).toUpperCase() === lockedCountryCode,
    );
  }, [countryPacks.data, lockedCountryCode]);

  const filteredLegalEntities = useMemo(() => {
    let rows = legalEntities.data ?? [];
    if (workspace.organizationId) {
      rows = rows.filter((e) => e.organizationId === workspace.organizationId);
    }
    if (lockedCountryCode) {
      rows = rows.filter(
        (e) => String(e.countryCode).toUpperCase() === lockedCountryCode,
      );
    }
    return rows;
  }, [legalEntities.data, workspace.organizationId, lockedCountryCode]);

  const filteredTemplates = useMemo(() => {
    const rows = templates.data ?? [];
    return rows.filter((t) => {
      if (workspace.organizationId && t.organizationId !== workspace.organizationId) return false;
      if (workspace.countryPackId) {
        const pack = countryPacks.data?.find((p) => p.id === workspace.countryPackId);
        if (pack && t.countryCode !== pack.countryCode) return false;
      }
      return true;
    });
  }, [templates.data, workspace.organizationId, workspace.countryPackId, countryPacks.data]);

  const templateVersions = templateDetail.data?.versions ?? [];
  const selectedPack = countryPacks.data?.find((p) => p.id === workspace.countryPackId);
  const selectedOrg = organizations.data?.find((o) => o.id === workspace.organizationId);
  const selectedLe = filteredLegalEntities.find((e) => e.id === workspace.legalEntityId);
  const selectedTemplate = filteredTemplates.find((t) => t.id === workspace.templateId);
  const selectedVersion =
    templateVersions.find((v) => v.id === workspace.templateVersionId) ??
    templateVersions[0] ??
    null;

  const profile = profileQuery.data;
  const status = profile?.status ?? selectedVersion?.status ?? 'Draft';
  const readiness = profile?.readinessPercentage ?? 0;

  useEffect(() => {
    if (!workspace.templateId || !templateDetail.data) return;
    if (workspace.templateVersionId) return;
    const current =
      templateDetail.data.currentVersionId ?? templateDetail.data.versions?.[0]?.id ?? '';
    if (current) workspace.setTemplateVersionId(current);
  }, [workspace, templateDetail.data]);

  // Drop stale deep-link IDs that are not present in the loaded company-scoped catalogs.
  useEffect(() => {
    if (organizations.isLoading || legalEntities.isLoading || countryPacks.isLoading) return;
    if (!organizations.data || !legalEntities.data || !countryPacks.data) return;

    const patch: Record<string, string | null | undefined> = {};
    if (
      workspace.organizationId &&
      !organizations.data.some((o) => o.id === workspace.organizationId)
    ) {
      patch.organizationId = null;
      patch.legalEntityId = null;
      patch.templateId = null;
      patch.templateVersionId = null;
      patch.profileId = null;
    } else if (
      workspace.legalEntityId &&
      !filteredLegalEntities.some((e) => e.id === workspace.legalEntityId)
    ) {
      patch.legalEntityId = null;
      patch.profileId = null;
    }
    if (
      workspace.countryPackId &&
      !scopedCountryPacks.some((p) => p.id === workspace.countryPackId)
    ) {
      patch.countryPackId = null;
      patch.templateId = null;
      patch.templateVersionId = null;
      patch.profileId = null;
    }
    if (Object.keys(patch).length > 0) workspace.patchParams(patch);
  }, [
    organizations.isLoading,
    organizations.data,
    legalEntities.isLoading,
    legalEntities.data,
    countryPacks.isLoading,
    scopedCountryPacks,
    filteredLegalEntities,
    workspace.organizationId,
    workspace.legalEntityId,
    workspace.countryPackId,
    workspace.patchParams,
  ]);

  // Bind non-admin sessions to their JWT legal entity + matching country pack.
  useEffect(() => {
    if (legalEntities.isLoading || countryPacks.isLoading) return;
    if (!lockedCountryCode) return;

    const patch: Record<string, string | null | undefined> = {};
    if (sessionLegalEntityId && !workspace.legalEntityId) {
      const sessionLe = filteredLegalEntities.find((e) => e.id === sessionLegalEntityId);
      if (sessionLe) {
        patch.legalEntityId = sessionLe.id;
        if (!workspace.organizationId) patch.organizationId = sessionLe.organizationId;
      }
    }
    if (!workspace.countryPackId && scopedCountryPacks.length > 0) {
      patch.countryPackId = scopedCountryPacks[0].id;
    }
    if (Object.keys(patch).length > 0) workspace.patchParams(patch);
  }, [
    lockedCountryCode,
    sessionLegalEntityId,
    legalEntities.isLoading,
    countryPacks.isLoading,
    filteredLegalEntities,
    scopedCountryPacks,
    workspace.legalEntityId,
    workspace.organizationId,
    workspace.countryPackId,
    workspace.patchParams,
  ]);

  // Prevent cross-country leakage between selected legal entity and country pack.
  useEffect(() => {
    if (!workspace.legalEntityId || !workspace.countryPackId) return;
    const le = filteredLegalEntities.find((e) => e.id === workspace.legalEntityId);
    const pack = scopedCountryPacks.find((p) => p.id === workspace.countryPackId);
    if (!le || !pack) return;
    if (String(le.countryCode).toUpperCase() === String(pack.countryCode).toUpperCase()) return;
    workspace.patchParams({
      countryPackId: null,
      templateId: null,
      templateVersionId: null,
      profileId: null,
    });
  }, [
    workspace.legalEntityId,
    workspace.countryPackId,
    workspace.patchParams,
    filteredLegalEntities,
    scopedCountryPacks,
  ]);

  useEffect(() => {
    if (workspace.profileId) return;
    if (
      !workspace.organizationId ||
      !workspace.legalEntityId ||
      !workspace.countryPackId ||
      !workspace.templateId
    ) {
      return;
    }

    let cancelled = false;
    void resolveProfile
      .mutateAsync({
        organizationId: workspace.organizationId,
        legalEntityId: workspace.legalEntityId,
        countryPackId: workspace.countryPackId,
        configurationTemplateId: workspace.templateId,
        configurationTemplateVersionId: workspace.templateVersionId || undefined,
      })
      .then((resolved) => {
        if (!cancelled && resolved?.id) workspace.setProfileId(resolved.id);
      })
      .catch(() => {
        // No existing profile for this context is a valid state.
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    workspace.organizationId,
    workspace.legalEntityId,
    workspace.countryPackId,
    workspace.templateId,
    workspace.templateVersionId,
    workspace.profileId,
  ]);

  async function onSaveDraft() {
    setError(null);
    setMessage(null);
    if (
      !workspace.organizationId ||
      !workspace.legalEntityId ||
      !workspace.countryPackId ||
      !workspace.templateId
    ) {
      setError('Select country pack, organization, legal entity and configuration template first.');
      return;
    }

    try {
      const saved = await saveProfile.mutateAsync({
        id: workspace.profileId || undefined,
        organizationId: workspace.organizationId,
        legalEntityId: workspace.legalEntityId,
        countryPackId: workspace.countryPackId,
        configurationTemplateId: workspace.templateId,
        configurationTemplateVersionId:
          workspace.templateVersionId || selectedVersion?.id || undefined,
        currencyCode: selectedTemplate?.currencyCode ?? selectedPack?.currencyCode,
        versionLabel: selectedVersion?.versionLabel ?? 'v0.1',
        status: 'Draft',
      });
      workspace.setProfileId(saved.id);
      setMessage('Draft configuration profile saved.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onValidate() {
    setError(null);
    setMessage(null);
    if (!workspace.profileId) {
      setError('Save a draft profile before validating.');
      return;
    }
    try {
      const result = await lifecycle.mutateAsync({
        id: workspace.profileId,
        action: 'validate',
      });
      const errors = 'errors' in result ? (result.errors as string[]) : [];
      const warnings = 'warnings' in result ? (result.warnings as string[]) : [];
      if (errors.length > 0) {
        setError(errors.join(' '));
      } else {
        setMessage(
          warnings.length > 0
            ? `Validated with warnings: ${warnings.join(' ')}`
            : 'Configuration profile validated.',
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPublish() {
    setError(null);
    setMessage(null);
    if (!workspace.profileId) {
      setError('Save and validate a draft profile before publishing.');
      return;
    }
    try {
      await lifecycle.mutateAsync({ id: workspace.profileId, action: 'publish' });
      setMessage('Configuration profile published.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const busy = saveProfile.isPending || lifecycle.isPending;
  const showProfileActions = false;

  function onSelectGroup(groupKey: PayrollSetupGroupKey) {
    const target = firstStepOf(groupKey);
    if (!target) return;
    if (setupStep && getPayrollSetupGroupForStep(setupStep).key === groupKey) return;
    workspace.setModule(target);
  }

  return (
    <GlobalPayrollShell
      title="Payroll Setup"
      description={
        <span className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <Badge className="w-fit gap-1 border-primary/40 bg-primary/10 text-primary hover:bg-primary/10">
            <Globe2 className="h-3.5 w-3.5" />
            Global Payroll
          </Badge>
          <span className="text-muted-foreground">
            Configure organizations, country payroll settings, calculation rules, documents and
            configuration profiles.
          </span>
        </span>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>
            Global Payroll / Payroll Setup
            {stepMeta ? (
              <>
                {' '}
                / {stepMeta.groupLabel} / {stepMeta.label}
              </>
            ) : (
              <> / {workspace.module}</>
            )}
          </p>
          {selectedPack ? (
            <p className="tabular-nums">
              {countryFlagEmoji(selectedPack.countryCode)} {selectedPack.countryCode} ·{' '}
              {selectedPack.currencyCode}
              {selectedOrg ? ` · ${selectedOrg.name}` : ''}
              {selectedLe ? ` · ${selectedLe.name}` : ''}
            </p>
          ) : null}
        </div>

        {(message || error) && (
          <div
            className={cn(
              'rounded-lg border px-3 py-2 text-sm',
              error
                ? 'border-destructive/30 bg-destructive/5 text-destructive'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700',
            )}
          >
            {error ?? message}
          </div>
        )}

        <WorkspaceContextBar
          fields={[
            {
              key: 'organization',
              label: 'Organization',
              value: workspace.organizationId,
              placeholder: 'Select organization',
              onChange: workspace.setOrganizationId,
              options: (organizations.data ?? []).map((o) => ({
                value: o.id,
                label: o.name,
              })),
            },
            {
              key: 'legalEntity',
              label: 'Legal Entity',
              value: workspace.legalEntityId,
              placeholder: 'Select legal entity',
              onChange: workspace.setLegalEntityId,
              options: filteredLegalEntities.map((e) => ({
                value: e.id,
                label: `${e.name} (${e.code})`,
              })),
            },
            {
              key: 'countryPack',
              label: 'Country Pack',
              value: workspace.countryPackId,
              placeholder: 'Select pack',
              onChange: workspace.setCountryPackId,
              options: scopedCountryPacks.map((p) => ({
                value: p.id,
                label: `${countryFlagEmoji(p.countryCode)} ${p.name} — ${p.currentVersionLabel}`,
              })),
            },
          ]}
          statusLabel={status}
          statusTone={templateStatusTone(status)}
          readinessPercent={readiness}
          readinessHint={
            profile?.readinessMessage ??
            (selectedOrg && selectedLe
              ? `${selectedOrg.name} · ${selectedLe.name}`
              : 'Select context to measure readiness')
          }
        />

        {isSetupStep ? (
          <PayrollSetupTopNav
            activeStep={setupStep!}
            onSelectStep={(step) => workspace.setModule(step)}
            onSelectGroup={onSelectGroup}
            stepStatus={stepStatus}
          />
        ) : null}

        <div className="min-w-0 space-y-3">
          <div className="min-w-0 rounded-xl border border-border/70 bg-white p-3 shadow-sm dark:bg-card">
            {setupStepOff ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                {firstEnabledStep
                  ? 'This step is turned off.'
                  : 'All Payroll Setup steps are turned off in Access Control → Modules.'}
              </p>
            ) : (
            <WorkspaceModulePanel
              module={workspace.module}
              countryCode={
                selectedPack?.countryCode ??
                selectedTemplate?.countryCode ??
                selectedLe?.countryCode ??
                'IN'
              }
              currencyCode={
                selectedTemplate?.currencyCode ??
                selectedPack?.currencyCode ??
                selectedLe?.currencyCode ??
                'INR'
              }
              componentCode={workspace.componentCode}
              statutoryRuleCode={workspace.statutoryRuleCode}
            />
            )}
          </div>

          {isSetupStep ? (
            <PayrollSetupStepFooter
              previousStep={previousStep}
              nextStep={nextStep}
              onPrevious={() => previousStep && workspace.setModule(previousStep)}
              onNext={() => nextStep && workspace.setModule(nextStep)}
              showProfileActions={showProfileActions}
              showContinueToEmployees={setupStep === 'payslip-templates'}
              busy={busy}
              onSaveDraft={() => void onSaveDraft()}
              onValidate={() => void onValidate()}
              onPublish={() => void onPublish()}
            />
          ) : (
            <div className="flex justify-end">
              <Button type="button" variant="outline" size="sm" asChild>
                <Link to={GLOBAL_PAYROLL_ROUTES.payrollSetup}>
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Back to Payroll Setup
                </Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </GlobalPayrollShell>
  );
}

export default function GlobalPayrollConfigurationWorkspacePage() {
  return (
    <WorkspaceProvider>
      <WorkspaceInner />
    </WorkspaceProvider>
  );
}
