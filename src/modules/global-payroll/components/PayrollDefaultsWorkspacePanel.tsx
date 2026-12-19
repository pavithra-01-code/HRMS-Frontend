import {
  AlertTriangle,
  Calculator,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  History,
  Plus,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type {
  GlobalPayrollCalculationSettingsBag,
  SaveGlobalPayrollPolicy,
} from '@/services/hrms/globalPayroll';

import {
  defaultPayrollCycleSettings,
  mergePayrollCycleIntoPolicyJson,
  parsePayrollCycleSettings,
  type GlobalPayrollPayrollCycleSettings,
} from '../constants/globalPayroll.constants';
import { useWorkspaceContext } from '../context/WorkspaceContext';
import {
  useCalculationSettingsByProfile,
  useCreateCalculationSettingsVersion,
  useCreatePayrollPolicyVersion,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollLegalEntities,
  useGlobalPayrollPayrollPolicies,
  useGlobalPayrollPayrollPolicy,
  usePublishCalculationSettings,
  usePublishPayrollPolicy,
  useSaveCalculationSettings,
  useSaveGlobalPayrollPayrollPolicy,
  useTimeMastersMapping,
  useValidateCalculationSettings,
  useValidatePayrollPolicy,
} from '../hooks/useGlobalPayroll';
import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';
import { PayrollCycleCutoffSection } from './PayrollCycleCutoffSection';
import { TimeMastersMappingForm } from './TimeMastersMappingForm';
import { WorkspaceModuleHeader } from './workspace/WorkspaceModuleHeader';
import { WorkspaceSummaryCards } from './workspace/WorkspaceSummaryCards';

const PRORATION_OPTIONS = [
  { value: 'CalendarDays', label: 'Calendar Days (actual days in month)' },
  { value: 'WorkingDays', label: 'Working Days (scheduled workdays)' },
  { value: 'FixedDivisor', label: 'Fixed Divisor (e.g. 30 days)' },
  { value: 'Formula', label: 'Formula-driven' },
] as const;

const ROUNDING_OPTIONS = [
  { value: 'HalfUp', label: 'Half Up (standard commercial)' },
  { value: 'HalfEven', label: 'Half Even (banker rounding)' },
  { value: 'Ceiling', label: 'Round Up (ceiling)' },
  { value: 'Floor', label: 'Round Down (floor)' },
  { value: 'Truncate', label: 'Truncate' },
] as const;

const LOP_OPTIONS = [
  { value: 'DailyRate', label: 'Daily Rate (pro-rata per calendar/working day)' },
  { value: 'CalendarDays', label: 'Calendar Days LOP' },
  { value: 'WorkingDays', label: 'Working Days LOP' },
  { value: 'ZeroDeduction', label: 'No LOP Deduction (override)' },
] as const;

const NEGATIVE_NET_OPTIONS = [
  { value: 'Block', label: 'Block payroll processing' },
  { value: 'Warning', label: 'Allow with warning' },
  { value: 'Allowed', label: 'Allowed (carry forward manually)' },
] as const;

function buildDefaultBag(): GlobalPayrollCalculationSettingsBag {
  return {
    schemaVersion: '1.0',
    proration: {
      basis: 'CalendarDays',
      workingDaySource: 'TimeMasters',
      partialMonthTreatment: 'Prorate',
      midPeriodJoiner: 'Prorate',
      midPeriodExit: 'Prorate',
      fixedDivisor: 30,
      formulaCode: null,
      usePayableDaysInput: true,
      useAttendanceDayInputs: true,
    },
    rounding: {
      internalPrecision: 4,
      currencyPrecision: 2,
      method: 'HalfUp',
      stage: 'FinalTotal',
      applyFinalTotalRounding: true,
      avoidPrematureRounding: true,
    },
    calculationOrder: [
      { groupKey: 'BasicEarnings', label: 'Basic & Fixed Earnings', sequence: 1, isSystem: true, priority: 1 },
      { groupKey: 'VariableEarnings', label: 'Allowances & Variable Pay', sequence: 2, isSystem: true, priority: 2 },
      { groupKey: 'StatutoryDeductions', label: 'Statutory Deductions', sequence: 3, isSystem: true, priority: 3 },
      { groupKey: 'OtherDeductions', label: 'Other Deductions', sequence: 4, isSystem: true, priority: 4 },
      { groupKey: 'NetPay', label: 'Net Pay', sequence: 5, isSystem: true, priority: 5 },
      { groupKey: 'EmployerContributions', label: 'Employer Contributions', sequence: 6, isSystem: true, priority: 6 },
    ],
    validation: {
      missingRequiredInput: 'Block',
      missingFormula: 'Block',
      missingStatutoryConfiguration: 'Warning',
      missingAttendanceSnapshot: 'Block',
      negativeNetPay: 'Block',
      duplicateComponent: 'Block',
      invalidComponentReference: 'Block',
      outOfRangeResult: 'Warning',
    },
    dependency: {
      autoDetectFormulaDependencies: true,
      failOnCircularDependency: true,
      failOnUnresolvedReference: true,
      allowUserPriorityForIndependentOnly: true,
      independentPriorityCodes: [],
    },
  };
}

function defaultIndiaCycle(): GlobalPayrollPayrollCycleSettings {
  const base = defaultPayrollCycleSettings('Monthly', 25);
  return {
    ...base,
    cycle: {
      ...base.cycle,
      frequency: 'Monthly',
      periodGenerationMethod: 'CalendarMonth',
      periodStartRule: 'MonthStart',
      periodEndRule: 'MonthEnd',
    },
    payDate: {
      ...base.payDate,
      type: 'FixedDay',
      dayOfMonth: 5,
      weekendAdjustment: 'PreviousWorkingDay',
      holidayAdjustment: 'PreviousWorkingDay',
    },
  };
}

export function PayrollDefaultsWorkspacePanel() {
  const workspace = useWorkspaceContext();
  const legalEntities = useGlobalPayrollLegalEntities();
  const countryPacks = useGlobalPayrollCountryPacks();

  const selectedLegalEntity = useMemo(
    () => (legalEntities.data ?? []).find((le) => le.id === workspace.legalEntityId) ?? null,
    [legalEntities.data, workspace.legalEntityId],
  );
  const selectedPack = useMemo(
    () => (countryPacks.data ?? []).find((p) => p.id === workspace.countryPackId) ?? null,
    [countryPacks.data, workspace.countryPackId],
  );
  const countryCode = (selectedLegalEntity?.countryCode || selectedPack?.countryCode || 'IN').toUpperCase();

  // Underlying consolidated sources: Payroll Policy + Calculation Settings + Time Masters Mapping
  const policies = useGlobalPayrollPayrollPolicies({ countryCode });
  const primaryPolicySummary = useMemo(() => {
    const rows = policies.data ?? [];
    if (!rows.length) return null;
    return (
      rows.find((r) => r.status === 'Published') ??
      rows.find((r) => r.status === 'Draft') ??
      rows[0] ??
      null
    );
  }, [policies.data]);

  const policyDetail = useGlobalPayrollPayrollPolicy(primaryPolicySummary?.id ?? null);
  const calcSettings = useCalculationSettingsByProfile(workspace.profileId || null);
  const attendanceMapping = useTimeMastersMapping(
    workspace.legalEntityId || null,
    workspace.profileId || null,
  );

  const savePolicy = useSaveGlobalPayrollPayrollPolicy();
  const validatePolicy = useValidatePayrollPolicy();
  const publishPolicy = usePublishPayrollPolicy();
  const createPolicyVersion = useCreatePayrollPolicyVersion();

  const saveCalc = useSaveCalculationSettings();
  const validateCalc = useValidateCalculationSettings();
  const publishCalc = usePublishCalculationSettings();
  const createCalcVersion = useCreateCalculationSettingsVersion();

  const [policyCode, setPolicyCode] = useState(`DEFAULTS-${countryCode}`);
  const [policyName, setPolicyName] = useState(`${countryCode} Payroll Defaults`);
  const [cycleSettings, setCycleSettings] = useState<GlobalPayrollPayrollCycleSettings>(() =>
    defaultIndiaCycle(),
  );
  const [prorationBasis, setProrationBasis] = useState('CalendarDays');
  const [roundingMethod, setRoundingMethod] = useState('HalfUp');
  const [currencyPrecision, setCurrencyPrecision] = useState('2');
  const [lopRule, setLopRule] = useState('DailyRate');
  const [negativeNetHandling, setNegativeNetHandling] = useState('Block');
  const [effectiveFrom, setEffectiveFrom] = useState('2026-11-01');
  const [effectiveTo, setEffectiveTo] = useState('');
  const [notes, setNotes] = useState('');
  const [showAdvancedMapping, setShowAdvancedMapping] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const p = policyDetail.data;
    const pv = p?.currentVersion;
    const cs = calcSettings.data?.settings;

    if (p) {
      setPolicyCode(p.code);
      setPolicyName(p.name);
      setCycleSettings(
        parsePayrollCycleSettings(pv?.policyJson, pv?.payrollFrequency ?? 'Monthly', pv?.cutoffDay ?? 25),
      );
      setLopRule(pv?.lopRule || 'DailyRate');
      setEffectiveFrom(pv?.effectiveFrom?.slice(0, 10) || '2026-11-01');
      setEffectiveTo(pv?.effectiveTo?.slice(0, 10) || '');
      setNotes(pv?.notes || '');
    } else {
      setPolicyCode(`DEFAULTS-${countryCode}`);
      setPolicyName(`${selectedLegalEntity?.name ?? countryCode} Payroll Defaults`);
      setCycleSettings(defaultIndiaCycle());
    }

    if (cs) {
      setProrationBasis(cs.proration.basis || pv?.prorationRule || 'CalendarDays');
      setRoundingMethod(cs.rounding.method || pv?.roundingRule || 'HalfUp');
      setCurrencyPrecision(String(cs.rounding.currencyPrecision ?? 2));
      setNegativeNetHandling(cs.validation.negativeNetPay || pv?.negativeNetHandling || 'Block');
    } else if (pv) {
      setProrationBasis(pv.prorationRule || 'CalendarDays');
      setRoundingMethod(
        pv.roundingRule === 'Nearest' ? 'HalfUp' : pv.roundingRule || 'HalfUp',
      );
      setNegativeNetHandling(
        pv.negativeNetHandling === 'CarryForward' ? 'Warning' : pv.negativeNetHandling || 'Block',
      );
    }
  }, [policyDetail.data, calcSettings.data, countryCode, selectedLegalEntity?.name]);

  const policyImmutable = Boolean(
    policyDetail.data?.currentVersion?.isImmutable &&
      policyDetail.data?.currentVersion?.status === 'Published',
  );
  const calcImmutable = Boolean(calcSettings.data?.status === 'Published');
  const isPublishedImmutable = policyImmutable && (!workspace.profileId || calcImmutable);

  const calcOrder = useMemo(
    () => calcSettings.data?.settings?.calculationOrder ?? buildDefaultBag().calculationOrder,
    [calcSettings.data],
  );

  const summaryItems = useMemo(
    () => [
      {
        key: 'cycle',
        label: 'Payroll Cycle',
        value: cycleSettings.cycle.frequency,
        tone: 'primary' as const,
        icon: CalendarClock,
      },
      {
        key: 'attendance',
        label: 'Time Masters',
        value: attendanceMapping.data ? attendanceMapping.data.status : 'Auto / Default',
        tone: attendanceMapping.data?.status === 'Active' ? ('success' as const) : ('warning' as const),
        icon: Clock,
      },
      {
        key: 'rounding',
        label: 'Proration / Rounding',
        value: `${prorationBasis} · ${roundingMethod}`,
        tone: 'default' as const,
        icon: Calculator,
      },
      {
        key: 'status',
        label: 'Lifecycle Status',
        value: policyDetail.data?.status ?? 'Draft',
        tone:
          policyDetail.data?.status === 'Published' ? ('success' as const) : ('warning' as const),
        icon: ShieldCheck,
      },
    ],
    [
      cycleSettings.cycle.frequency,
      attendanceMapping.data,
      prorationBasis,
      roundingMethod,
      policyDetail.data?.status,
    ],
  );

  function buildPolicyPayload(): SaveGlobalPayrollPolicy {
    const policyJson = mergePayrollCycleIntoPolicyJson(
      policyDetail.data?.currentVersion?.policyJson ?? null,
      cycleSettings,
    );
    return {
      id: policyDetail.data?.id ?? null,
      code: policyCode.trim() || `DEFAULTS-${countryCode}`,
      name: policyName.trim() || `${countryCode} Payroll Defaults`,
      description: `Consolidated payroll defaults for ${selectedLegalEntity?.name ?? countryCode}.`,
      countryCode,
      payrollFrequency: cycleSettings.cycle.frequency,
      prorationRule: prorationBasis,
      lopRule,
      roundingRule: roundingMethod,
      negativeNetHandling,
      cutoffDay: cycleSettings.cutoffs.attendance.dayOfMonth ?? 25,
      effectiveFrom: effectiveFrom || null,
      effectiveTo: effectiveTo || null,
      notes: notes.trim() || null,
      policyJson,
    };
  }

  function buildCalcBag(): GlobalPayrollCalculationSettingsBag {
    const base = calcSettings.data?.settings ?? buildDefaultBag();
    const precision = Math.min(4, Math.max(0, Number(currencyPrecision) || 2));
    return {
      ...base,
      proration: {
        ...base.proration,
        basis: prorationBasis,
        useAttendanceDayInputs: true,
        usePayableDaysInput: true,
      },
      rounding: {
        ...base.rounding,
        method: roundingMethod,
        currencyPrecision: precision,
      },
      validation: {
        ...base.validation,
        missingAttendanceSnapshot: 'Block',
        negativeNetPay: negativeNetHandling,
      },
    };
  }

  async function handleSaveDraft() {
    setError(null);
    setMessage(null);
    try {
      if (!policyImmutable) {
        await savePolicy.mutateAsync(buildPolicyPayload());
      }
      if (workspace.profileId && !calcImmutable) {
        await saveCalc.mutateAsync({
          configurationProfileId: workspace.profileId,
          effectiveFrom: effectiveFrom || null,
          effectiveTo: effectiveTo || null,
          notes: notes.trim() || null,
          settings: buildCalcBag(),
        });
      }
      setMessage('Payroll Defaults saved as Draft.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleValidate() {
    setError(null);
    setMessage(null);
    try {
      const payload = buildPolicyPayload();
      const policyVal = await validatePolicy.mutateAsync({
        id: policyDetail.data?.id ?? null,
        payrollFrequency: payload.payrollFrequency,
        cutoffDay: payload.cutoffDay,
        effectiveFrom: payload.effectiveFrom,
        effectiveTo: payload.effectiveTo,
        policyJson: payload.policyJson,
      });
      const allErrors = [...policyVal.errors];
      const allWarnings = [...policyVal.warnings];

      if (calcSettings.data?.id) {
        const calcVal = await validateCalc.mutateAsync({
          id: calcSettings.data.id,
          payload: { versionId: calcSettings.data.currentVersionId ?? null },
        });
        allErrors.push(...calcVal.errors);
        allWarnings.push(...calcVal.warnings);
      }

      if (allErrors.length > 0) {
        setError(allErrors.join('; '));
      } else if (allWarnings.length > 0) {
        setMessage(`Valid with warnings: ${allWarnings.join('; ')}`);
      } else {
        setMessage('All Payroll Defaults validations passed.');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handlePublish() {
    setError(null);
    setMessage(null);
    try {
      let targetPolicyId = policyDetail.data?.id ?? null;
      if (!targetPolicyId) {
        const saved = await savePolicy.mutateAsync(buildPolicyPayload());
        targetPolicyId = saved.id;
      } else if (!policyImmutable) {
        await savePolicy.mutateAsync(buildPolicyPayload());
      }

      if (targetPolicyId && !policyImmutable) {
        await publishPolicy.mutateAsync(targetPolicyId);
      }

      if (workspace.profileId && calcSettings.data?.id && !calcImmutable) {
        await saveCalc.mutateAsync({
          configurationProfileId: workspace.profileId,
          effectiveFrom: effectiveFrom || null,
          effectiveTo: effectiveTo || null,
          notes: notes.trim() || null,
          settings: buildCalcBag(),
        });
        await publishCalc.mutateAsync({
          id: calcSettings.data.id,
          payload: { versionId: calcSettings.data.currentVersionId ?? null },
        });
      }

      setMessage('Payroll Defaults published and locked for payroll runs.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleNewVersion() {
    setError(null);
    setMessage(null);
    try {
      if (policyDetail.data?.id && policyImmutable) {
        await createPolicyVersion.mutateAsync({
          id: policyDetail.data.id,
          payload: { effectiveFrom: effectiveFrom || null },
        });
      }
      if (calcSettings.data?.id && calcImmutable) {
        await createCalcVersion.mutateAsync({
          id: calcSettings.data.id,
          payload: { notes: 'New Payroll Defaults calculation version' },
        });
      }
      setMessage('Created new editable Draft version.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const busy =
    savePolicy.isPending ||
    validatePolicy.isPending ||
    publishPolicy.isPending ||
    createPolicyVersion.isPending ||
    saveCalc.isPending ||
    validateCalc.isPending ||
    publishCalc.isPending ||
    createCalcVersion.isPending;

  return (
    <div className="flex flex-col gap-4">
      <WorkspaceModuleHeader
        title="Payroll Defaults"
        description={
          selectedLegalEntity
            ? `Consolidated payroll cycle, Time Masters attendance integration, calculation defaults and lifecycle for ${selectedLegalEntity.name} (${countryFlagEmoji(countryCode)} ${countryCode}).`
            : `Consolidated payroll cycle, attendance integration and calculation defaults for ${countryFlagEmoji(countryCode)} ${countryCode}.`
        }
        icon={<CalendarClock className="h-4 w-4" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isPublishedImmutable ? (
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void handleNewVersion()}>
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                New Version
              </Button>
            ) : (
              <>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void handleSaveDraft()}>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  Save Draft
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void handleValidate()}>
                  <FileCheck2 className="mr-1.5 h-3.5 w-3.5" />
                  Validate
                </Button>
                <Button type="button" size="sm" disabled={busy} onClick={() => void handlePublish()}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  Publish
                </Button>
              </>
            )}
          </div>
        }
      />

      <WorkspaceSummaryCards items={summaryItems} className="xl:grid-cols-4" />

      {!workspace.legalEntityId ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <p>
            Select a <strong>Legal Entity</strong> in the workspace bar above to bind Payroll Defaults and Time Masters attendance integration to a specific entity. Showing country defaults for{' '}
            <strong>{countryCode}</strong>.
          </p>
        </div>
      ) : null}

      {isPublishedImmutable ? (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
          <span>
            Current version (<strong>{policyDetail.data?.currentVersionLabel}</strong>) is{' '}
            <strong>Published</strong> and immutable. Click <strong>New Version</strong> to make changes.
          </span>
          <StatusBadge label="Published" tone="success" />
        </div>
      ) : null}

      {message ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}

      {/* Section 1: Payroll Cycle */}
      <section className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
          <div>
            <h3 className="text-sm font-semibold">Payroll Cycle & Cutoffs</h3>
            <p className="text-xs text-muted-foreground">
              Frequency, period boundaries, cutoffs, pay date, and weekend/holiday adjustment for{' '}
              {selectedLegalEntity?.name ?? countryCode}.
            </p>
          </div>
          <Badge variant="outline" className="text-xs">
            {countryFlagEmoji(countryCode)} {countryCode}
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1">
            <Label className="text-xs">Legal Entity</Label>
            <Input
              value={selectedLegalEntity ? `${selectedLegalEntity.name} (${selectedLegalEntity.code})` : 'Country-level default'}
              readOnly
              className="bg-muted/30"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Defaults Code</Label>
            <Input
              value={policyCode}
              disabled={policyImmutable}
              onChange={(e) => setPolicyCode(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Defaults Name</Label>
            <Input
              value={policyName}
              disabled={policyImmutable}
              onChange={(e) => setPolicyName(e.target.value)}
            />
          </div>
        </div>

        <fieldset disabled={policyImmutable} className="space-y-3">
          <PayrollCycleCutoffSection value={cycleSettings} onChange={setCycleSettings} />
        </fieldset>
      </section>
    </div>
  );
}
