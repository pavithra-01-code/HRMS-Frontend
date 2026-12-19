import { useEffect, useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Coins,
  FlaskConical,
  Gift,
  Landmark,
  Save,
  Search,
  Send,
  Shield,
  Umbrella,
} from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  globalPayrollApi,
  globalPayrollKeys,
  type GlobalPayrollFormulaDetail,
  type GlobalPayrollStatutoryRuleListItem,
} from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateStatutoryRuleVersion,
  useGlobalPayrollFormulas,
  useGlobalPayrollStatutoryRule,
  useGlobalPayrollStatutoryRules,
  usePublishFormula,
  usePublishStatutoryRule,
  useSimulateStatutoryRule,
  useSaveGlobalPayrollStatutoryRule,
  useTestRunFormula,
  useValidateFormula,
  useValidateStatutoryRule,
} from '../../hooks/useGlobalPayroll';
import {
  buildGpssaContributionSalaryAst,
  explainFormulaValidationError,
  gpssaFormulaTestInputs,
  gpssaFormulasForScheme,
  type GpssaSchemeKey,
} from '../../utils/gpssaGuidedFormula';
import { serializeAst } from '../../utils/formulaAst';
import { templateStatusTone } from '../../utils/status';
import {
  isGpssaRuleType,
  readStoredUaeGpssaConfig,
  serializeUaeGpssaRatesJson,
  type UaeGpssaConfig,
  type UaeGpssaSchemeConfig,
  type UaeGpssaSchemeKey,
} from '../../utils/uaeGpssaConfig';
import { GpssaFormulaEditorDialog } from './GpssaFormulaEditorDialog';

export type GuidedWorkspaceState = {
  statutoryRuleCode: string | null;
  formulaId: string | null;
  dirty: boolean;
};

type Props = {
  countryCode: string;
  currencyCode: string;
  onRequestLegacy: () => void;
  onStateChange?: (state: GuidedWorkspaceState) => void;
};

type PreviewState = {
  contributionSalary: number | null;
  employee: number | null;
  employer: number | null;
  government: number | null;
  source: string;
  notes: string[];
  warnings: string[];
  floorLabel: string;
  ceilingLabel: string;
  inputSalary: number;
};

const RULE_CARDS: {
  key: string;
  title: string;
  description: string;
  icon: typeof Coins;
  match: (rule: GlobalPayrollStatutoryRuleListItem) => boolean;
}[] = [
  {
    key: 'gpssa',
    title: 'GPSSA – Pension',
    description: 'UAE General Pension & Social Security Authority',
    icon: Coins,
    match: (rule) => isGpssaRuleType(rule.ruleType, rule.code),
  },
  {
    key: 'gcc',
    title: 'GCC Social Insurance',
    description: 'GCC unified social insurance',
    icon: Shield,
    match: (rule) => /GCC/i.test(`${rule.ruleType} ${rule.code}`) && !isGpssaRuleType(rule.ruleType, rule.code),
  },
  {
    key: 'iloe',
    title: 'ILOE',
    description: 'Involuntary Loss of Employment',
    icon: Umbrella,
    match: (rule) => /ILOE/i.test(`${rule.ruleType} ${rule.code}`),
  },
  {
    key: 'pension',
    title: 'Employer Pension',
    description: 'Employer pension contribution',
    icon: Building2,
    match: (rule) => /EMPLOYER[-_ ]?PENSION/i.test(`${rule.ruleType} ${rule.code}`),
  },
  {
    key: 'eosb',
    title: 'EOSB – Gratuity',
    description: 'End of Service Benefit (Gratuity)',
    icon: Gift,
    match: (rule) => /EOSB|GRATUITY/i.test(`${rule.ruleType} ${rule.code}`),
  },
];

function money(currency: string, value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  try {
    return new Intl.NumberFormat('en-AE', {
      style: 'currency',
      currency: currency || 'AED',
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function percent(value: number | null | undefined): string {
  return value == null ? 'Not configured' : `${value}%`;
}

function optionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function GuidedUaeStatutoryFormulaWorkspace({
  countryCode,
  currencyCode,
  onRequestLegacy,
  onStateChange,
}: Props) {
  const isUae = countryCode.toUpperCase() === 'AE';
  const rules = useGlobalPayrollStatutoryRules({ countryCode: countryCode || 'AE' });
  const formulas = useGlobalPayrollFormulas({ countryCode: countryCode || 'AE' });
  const [search, setSearch] = useState('');
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [tab, setTab] = useState<'configuration' | 'formula' | 'eligibility' | 'test' | 'history'>('configuration');
  const [config, setConfig] = useState<UaeGpssaConfig | null>(null);
  const [baseline, setBaseline] = useState('');
  const [viewingScheme, setViewingScheme] = useState<UaeGpssaSchemeKey>('NEW_LAW_57_2023');
  const [editorFormulaId, setEditorFormulaId] = useState<string | null>(null);
  const [testGross, setTestGross] = useState('80000');
  const [govEligible, setGovEligible] = useState(false);
  const [sector, setSector] = useState<'Private' | 'Government'>('Private');
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [technical, setTechnical] = useState<string[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [loadedKey, setLoadedKey] = useState('');

  const ruleList = rules.data ?? [];
  const cards = useMemo(() => {
    const used = new Set<string>();
    const ordered = RULE_CARDS.map((card) => {
      const rule = ruleList.find((item) => !used.has(item.id) && card.match(item)) ?? null;
      if (rule) used.add(rule.id);
      return { ...card, rule };
    });
    const extras = ruleList
      .filter((item) => !used.has(item.id))
      .map((rule) => ({
        key: rule.id,
        title: rule.name,
        description: rule.description || rule.ruleType,
        icon: Landmark,
        match: () => true,
        rule,
      }));
    return [...ordered, ...extras];
  }, [ruleList]);

  const visibleCards = cards.filter((card) => {
    const haystack = `${card.title} ${card.description} ${card.rule?.code ?? ''}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });

  useEffect(() => {
    if (selectedRuleId && ruleList.some((rule) => rule.id === selectedRuleId)) return;
    const gpssa = ruleList.find((rule) => isGpssaRuleType(rule.ruleType, rule.code));
    setSelectedRuleId(gpssa?.id ?? null);
  }, [ruleList, selectedRuleId]);

  const selectedListItem = ruleList.find((rule) => rule.id === selectedRuleId) ?? null;
  const detailQuery = useGlobalPayrollStatutoryRule(isUae ? selectedRuleId : null);
  const detail = detailQuery.data ?? null;
  const isGpssa = detail ? isGpssaRuleType(detail.ruleType, detail.code) : false;
  const immutable = Boolean(detail?.currentVersion?.isImmutable) || detail?.status === 'Published';

  useEffect(() => {
    if (!detail || !isGpssa) return;
    const key = `${detail.id}:${detail.currentVersion?.id ?? ''}:${detail.currentVersion?.ratesJson ?? ''}`;
    if (key === loadedKey) return;
    if (baseline && config && serializeUaeGpssaRatesJson(config) !== baseline && loadedKey.startsWith(detail.id)) {
      return;
    }
    const json = detail.currentVersion?.ratesJson ?? '';
    if (!json.trim()) {
      setConfig(null);
      setBaseline('');
      setLoadedKey(key);
      return;
    }
    const parsed = readStoredUaeGpssaConfig(json);
    if (!parsed) {
      setConfig(null);
      setBaseline('');
      setLoadedKey(key);
      return;
    }
    setConfig(parsed);
    setViewingScheme(parsed.activeScheme);
    setBaseline(serializeUaeGpssaRatesJson(parsed));
    setLoadedKey(key);
  }, [detail, isGpssa, loadedKey, baseline, config]);

  const configDirty = Boolean(config && baseline && serializeUaeGpssaRatesJson(config) !== baseline);
  const scheme = config?.schemes[viewingScheme] ?? null;

  const bindings = gpssaFormulasForScheme(viewingScheme);
  const formulaQueries = useQueries({
    queries: bindings.map((binding) => {
      const item = (formulas.data ?? []).find((formula) => formula.code.toUpperCase() === binding.code);
      return {
        queryKey: globalPayrollKeys.formula(item?.id ?? `missing-${binding.code}`),
        queryFn: () => globalPayrollApi.getFormula(item!.id),
        enabled: Boolean(isUae && isGpssa && item?.id),
      };
    }),
  });

  const saveRule = useSaveGlobalPayrollStatutoryRule();
  const validateRule = useValidateStatutoryRule();
  const publishRule = usePublishStatutoryRule();
  const createRuleVersion = useCreateStatutoryRuleVersion();
  const simulate = useSimulateStatutoryRule();
  const testRun = useTestRunFormula();
  const validateFormula = useValidateFormula();
  const publishFormula = usePublishFormula();

  useEffect(() => {
    onStateChange?.({
      statutoryRuleCode: selectedListItem?.code ?? null,
      formulaId: editorFormulaId,
      dirty: configDirty,
    });
  }, [onStateChange, selectedListItem?.code, editorFormulaId, configDirty]);

  function updateScheme(patch: Partial<UaeGpssaSchemeConfig>) {
    setConfig((current) => {
      if (!current) return current;
      return {
        ...current,
        schemes: {
          ...current.schemes,
          [viewingScheme]: { ...current.schemes[viewingScheme], ...patch },
        },
      };
    });
  }

  function fieldErrors(): Record<string, string> {
    if (!scheme) return { form: 'GPSSA configuration has not been stored on this rule.' };
    const errors: Record<string, string> = {};
    if (scheme.employeeRate == null) errors.employeeRate = 'Employee contribution rate is missing.';
    if (scheme.employerRate == null) errors.employerRate = 'Employer contribution rate is missing.';
    if (scheme.governmentSupportEnabled && scheme.governmentSupportRate == null) {
      errors.governmentSupportRate = 'Government support rate is missing.';
    }
    if (
      scheme.minContributionSalary != null &&
      scheme.maxContributionSalary != null &&
      scheme.minContributionSalary > scheme.maxContributionSalary
    ) {
      errors.maxContributionSalary = 'Maximum contribution salary is below the minimum.';
    }
    return errors;
  }

  function buildPayload() {
    if (!detail || !config) return null;
    const active = config.schemes[config.activeScheme];
    return {
      id: detail.id,
      code: detail.code,
      name: detail.name,
      description: detail.description,
      countryCode: detail.countryCode,
      ruleType: detail.ruleType,
      status: detail.status,
      ratesJson: serializeUaeGpssaRatesJson(config),
      slabsJson: detail.currentVersion?.slabsJson ?? null,
      employeeRate: active.employeeRate,
      employerRate: active.employerRate,
      wageCeiling: active.maxContributionSalary,
      contributionCeiling: detail.currentVersion?.contributionCeiling ?? null,
      effectiveFrom: active.effectiveFrom || detail.currentVersion?.effectiveFrom || null,
      effectiveTo: active.effectiveTo || detail.currentVersion?.effectiveTo || null,
      notes: detail.currentVersion?.notes ?? null,
    };
  }

  async function onSave() {
    const payload = buildPayload();
    if (!payload) {
      setError('The contribution calculation cannot be completed because required configuration values are missing.');
      return;
    }
    if (immutable) {
      setError('This published version is immutable. Create a new draft version before saving.');
      return;
    }
    setError(null);
    try {
      const saved = await saveRule.mutateAsync(payload);
      setMessage(`Saved draft configuration for ${saved.code}.`);
      setBaseline(payload.ratesJson ?? '');
      setLoadedKey('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onValidate() {
    const payload = buildPayload();
    if (!payload || !scheme) {
      setError('The contribution calculation cannot be completed because required configuration values are missing.');
      return false;
    }
    const local = fieldErrors();
    if (Object.keys(local).length > 0) {
      setError(Object.values(local)[0] ?? 'Configuration is incomplete.');
      return false;
    }
    const missingFormulas = bindings.filter((_, index) => {
      const query = formulaQueries[index];
      return Boolean(query && !query.isLoading && !query.isFetching && !query.data);
    });
    if (formulaQueries.some((query) => query.isLoading || query.isFetching)) {
      setError('GPSSA formulas are still loading. Validate again when the catalog has finished loading.');
      return false;
    }
    if (missingFormulas.length > 0) {
      setError(
        `The contribution calculation cannot be completed because these formulas are not in the catalog: ${missingFormulas
          .map((binding) => binding.code)
          .join(', ')}.`,
      );
      return false;
    }
    setError(null);
    setTechnical([]);
    try {
      const result = await validateRule.mutateAsync({
        id: payload.id,
        countryCode: payload.countryCode,
        ruleType: payload.ruleType,
        ratesJson: payload.ratesJson,
        slabsJson: payload.slabsJson,
        employeeRate: payload.employeeRate,
        employerRate: payload.employerRate,
        wageCeiling: payload.wageCeiling,
        contributionCeiling: payload.contributionCeiling,
        effectiveFrom: payload.effectiveFrom,
        effectiveTo: payload.effectiveTo,
      });
      const formulaMessages: string[] = [];
      for (const query of formulaQueries) {
        const formula = query.data;
        if (!formula?.currentVersion?.astJson) continue;
        const formulaResult = await validateFormula.mutateAsync({
          astJson: formula.currentVersion.astJson,
          formulaCode: formula.code,
          formulaType: formula.formulaType,
          countryCode: formula.countryCode,
          mappedComponentCode: formula.mappedComponentCode,
        });
        if (!formulaResult.isValid) {
          formulaMessages.push(
            `${formula.code}: ${explainFormulaValidationError(formulaResult.errors[0] ?? 'Invalid formula').message}`,
          );
          setTechnical((prev) => [...prev, ...formulaResult.errors]);
        }
      }
      if (!result.isValid || formulaMessages.length > 0) {
        setTechnical((prev) => [...prev, ...result.errors]);
        setError(result.errors[0] || formulaMessages[0] || 'Validation failed.');
        return false;
      }
      setMessage(result.warnings.length ? `Valid with warnings: ${result.warnings.join(' ')}` : 'Validation passed.');
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    }
  }

  async function onCalculate() {
    if (!detail || !config || !scheme) {
      setError('The contribution calculation cannot be completed because required configuration values are missing.');
      return;
    }
    const gross = Number(testGross);
    if (!Number.isFinite(gross) || gross < 0) {
      setError('Enter a numeric monthly gross for the test run.');
      return;
    }
    const local = fieldErrors();
    if (local.employeeRate || local.employerRate) {
      setError('The contribution calculation cannot be completed because required configuration values are missing.');
      return;
    }
    if (formulaQueries.some((query) => query.isLoading || query.isFetching)) {
      setError('GPSSA formulas are still loading. Run the test again when the catalog has finished loading.');
      return;
    }
    setError(null);
    setTab('test');
    const baseInputs = gpssaFormulaTestInputs({
      gross,
      employeeRate: scheme.employeeRate,
      employerRate: scheme.employerRate,
      governmentSupportRate: scheme.governmentSupportRate,
      minContributionSalary: scheme.minContributionSalary,
      maxContributionSalary: scheme.maxContributionSalary,
      governmentSupportMaxSalary: scheme.governmentSupportMaxSalary,
      governmentSupportEligible: govEligible,
    });
    try {
      const salaryRun = await testRun.mutateAsync({
        astJson: serializeAst(buildGpssaContributionSalaryAst()),
        inputs: baseInputs,
        precision: 2,
        rounding: 'HalfUp',
      });
      if (!salaryRun.success || salaryRun.result == null) {
        setError(explainFormulaValidationError(salaryRun.error ?? 'Contribution salary test run failed.').message);
        setTechnical(salaryRun.error ? [salaryRun.error] : []);
        return;
      }
      const contributionSalary = salaryRun.result;
      const withSalary = gpssaFormulaTestInputs({
        gross,
        employeeRate: scheme.employeeRate,
        employerRate: scheme.employerRate,
        governmentSupportRate: scheme.governmentSupportRate,
        minContributionSalary: scheme.minContributionSalary,
        maxContributionSalary: scheme.maxContributionSalary,
        governmentSupportMaxSalary: scheme.governmentSupportMaxSalary,
        governmentSupportEligible: govEligible,
        contributionSalary,
      });
      const formulaRuns = await Promise.all(
        bindings.map(async (binding, index) => {
          const formula = formulaQueries[index]?.data as GlobalPayrollFormulaDetail | undefined;
          if (!formula?.currentVersion?.astJson) {
            return { code: binding.code, label: binding.label, result: null as number | null, error: 'Not in the formula catalog.' };
          }
          const run = await testRun.mutateAsync({
            astJson: formula.currentVersion.astJson,
            inputs: withSalary,
            precision: formula.currentVersion.precision ?? 2,
            rounding: formula.currentVersion.rounding || 'HalfUp',
          });
          return {
            code: binding.code,
            label: binding.label,
            result: run.success ? (run.result ?? 0) : null,
            error: run.success ? null : (run.error ?? 'Test run failed.'),
          };
        }),
      );
      const statutory = await simulate.mutateAsync({
        id: detail.id,
        countryCode: detail.countryCode,
        ruleCode: detail.code,
        grossWage: gross,
        employeeRate: scheme.employeeRate,
        employerRate: scheme.employerRate,
        wageCeiling: scheme.maxContributionSalary,
        contributionCeiling: detail.currentVersion?.contributionCeiling ?? null,
        ratesJson: serializeUaeGpssaRatesJson({ ...config, activeScheme: viewingScheme }),
        slabsJson: detail.currentVersion?.slabsJson ?? null,
        uaeGpssaScheme: viewingScheme,
        uaeSector: sector,
        uaeGovernmentSupportEligible: govEligible,
      });
      const employee = formulaRuns.find((item) => item.label === 'Employee Contribution');
      const employer = formulaRuns.find((item) => item.label === 'Employer Contribution');
      const government = formulaRuns.find((item) => item.label === 'Government Support');
      const warnings: string[] = [];
      formulaRuns.filter((item) => item.error).forEach((item) => warnings.push(`${item.code}: ${item.error}`));
      const formulaReady = employee?.result != null && employer?.result != null && government?.result != null;
      if (formulaReady) {
        const diffs = [
          ['Employee', employee!.result!, statutory.employeeContribution],
          ['Employer', employer!.result!, statutory.employerContribution],
          ['Government support', government!.result!, statutory.governmentSupportContribution ?? 0],
          ['Contribution salary', contributionSalary, statutory.wageBase],
        ] as const;
        diffs.forEach(([label, formulaValue, statutoryValue]) => {
          if (Math.abs(formulaValue - statutoryValue) > 0.009) {
            warnings.push(
              `${label} differs between the formula test run (${formulaValue.toFixed(2)}) and the statutory simulation (${statutoryValue.toFixed(2)}).`,
            );
          }
        });
      }
      setPreview({
        contributionSalary: formulaReady ? contributionSalary : statutory.wageBase,
        employee: formulaReady ? employee!.result! : statutory.employeeContribution,
        employer: formulaReady ? employer!.result! : statutory.employerContribution,
        government: formulaReady ? government!.result! : (statutory.governmentSupportContribution ?? 0),
        source: formulaReady ? 'Formula test run' : 'Statutory rule simulation',
        notes: statutory.notes ?? [],
        warnings,
        floorLabel: scheme.minContributionSalary == null ? 'Not configured (formula treats 0 as no minimum)' : money(currencyCode, scheme.minContributionSalary),
        ceilingLabel: scheme.maxContributionSalary == null ? 'Not configured (formula treats 0 as no maximum)' : money(currencyCode, scheme.maxContributionSalary),
        inputSalary: gross,
      });
      setMessage(formulaReady ? 'Test run completed with the formula engine.' : 'Mapped formulas are incomplete. Showing the statutory simulation.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPublish() {
    if (!detail || !scheme?.effectiveFrom) {
      setError('Publish requires a scheme effective date and a valid configuration.');
      setPublishOpen(false);
      return;
    }
    const valid = await onValidate();
    if (!valid) {
      setPublishOpen(false);
      return;
    }
    try {
      if (configDirty) {
        const payload = buildPayload();
        if (!payload) return;
        await saveRule.mutateAsync(payload);
        setBaseline(payload.ratesJson ?? '');
      }
      await publishRule.mutateAsync(detail.id);
      for (const query of formulaQueries) {
        const formula = query.data;
        if (formula && formula.status !== 'Published') {
          await publishFormula.mutateAsync(formula.id);
        }
      }
      setMessage(`Published ${detail.code}. Previous published versions stay immutable.`);
      setLoadedKey('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPublishOpen(false);
    }
  }

  async function onCreateVersion() {
    if (!detail) return;
    setError(null);
    try {
      await createRuleVersion.mutateAsync({
        id: detail.id,
        payload: { effectiveFrom: scheme?.effectiveFrom || null, effectiveTo: scheme?.effectiveTo || null },
      });
      setMessage('Draft version created. The published version was not overwritten.');
      setLoadedKey('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  if (!isUae) {
    return (
      <div data-testid="guided-statutory-workspace" className="rounded-xl border bg-card p-6">
        <h2 className="text-base font-semibold">Guided statutory workspace</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          The guided statutory formula workspace currently supports UAE (AE). {countryCode || 'This country'} keeps
          using the legacy formula builder.
        </p>
        <Button type="button" className="mt-4" size="sm" onClick={onRequestLegacy}>
          Open Legacy / Advanced Workspace
        </Button>
      </div>
    );
  }

  const errors = fieldErrors();
  const busy = saveRule.isPending || validateRule.isPending || publishRule.isPending || testRun.isPending || simulate.isPending;
  const versions = detail?.versions ?? [];
  const versionA = versions.find((version) => version.id === compareA);
  const versionB = versions.find((version) => version.id === compareB);

  return (
    <div data-testid="guided-statutory-workspace" className="flex min-h-[640px] flex-col gap-3">
      <ol className="flex flex-wrap items-center gap-2 text-xs">
        {[
          ['Select Rule', true],
          ['Configure & Build', tab === 'configuration' || tab === 'formula' || tab === 'eligibility'],
          ['Test & Preview', tab === 'test' || Boolean(preview)],
          ['Publish', detail?.status === 'Published'],
        ].map(([label, active], index) => (
          <li key={String(label)} className="flex items-center gap-2">
            <button
              type="button"
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-2 py-1',
                active ? 'border-primary/40 bg-primary/10 text-primary' : 'text-muted-foreground',
              )}
              onClick={() => {
                if (index === 0) return;
                if (index === 1) setTab('configuration');
                if (index === 2) setTab('test');
                if (index === 3) setPublishOpen(true);
              }}
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-background text-[10px] font-semibold">
                {index + 1}
              </span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[240px_minmax(0,1fr)_280px]">
        <aside className="rounded-xl border bg-card p-3">
          <h2 className="text-sm font-semibold">Statutory Rules – UAE</h2>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search statutory rules..."
              className="h-8 pl-7 text-xs"
            />
          </div>
          <div className="mt-2 space-y-1.5">
            {rules.isLoading ? <p className="text-xs text-muted-foreground">Loading rules…</p> : null}
            {visibleCards.map((card) => {
              const Icon = card.icon;
              const selected = card.rule?.id === selectedRuleId;
              return (
                <button
                  key={card.key}
                  type="button"
                  disabled={!card.rule}
                  onClick={() => card.rule && setSelectedRuleId(card.rule.id)}
                  className={cn(
                    'flex w-full items-start gap-2 rounded-lg border px-2 py-2 text-left',
                    selected ? 'border-primary bg-primary/5' : 'hover:bg-muted/40',
                    !card.rule && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium">{card.title}</span>
                      {selected ? <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{card.description}</span>
                    <span className="mt-1 block text-[10px] text-muted-foreground">
                      {card.rule ? `${card.rule.status} · ${card.rule.currentVersionLabel}` : 'Not in catalog'}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="flex min-w-0 flex-col rounded-xl border bg-card">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b px-3 py-2.5">
            <div>
              <h2 className="text-sm font-semibold">{isGpssa ? 'GPSSA – Pension' : detail?.name || 'Statutory rule'}</h2>
              <p className="text-[11px] text-muted-foreground">
                {isGpssa
                  ? 'UAE General Pension and Social Security Authority contribution configuration.'
                  : detail?.description || 'Select a statutory rule.'}
              </p>
            </div>
            {detail ? (
              <div className="flex items-center gap-1.5">
                <StatusBadge label={detail.status} tone={templateStatusTone(detail.status)} />
                <span className="text-[11px] text-muted-foreground">{detail.currentVersionLabel}</span>
              </div>
            ) : null}
          </div>

          {detail && !isGpssa ? (
            <div className="space-y-3 p-4 text-sm">
              <p>
                The guided workspace implements GPSSA first. {detail.name} ({detail.code}) stays on the existing
                statutory rule and can be opened in the legacy formula builder.
              </p>
              <Button type="button" size="sm" variant="outline" onClick={onRequestLegacy}>
                Open this rule in Legacy / Advanced Workspace
              </Button>
            </div>
          ) : null}

          {isGpssa && detail ? (
            <>
              <div className="flex gap-1 overflow-x-auto border-b px-2 py-1 text-xs">
                {(
                  [
                    ['configuration', 'Configuration'],
                    ['formula', 'Formula Builder'],
                    ['eligibility', 'Eligibility'],
                    ['test', 'Test & Preview'],
                    ['history', 'Version History'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={cn(
                      'rounded-md px-2.5 py-1.5',
                      tab === id ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground',
                    )}
                    onClick={() => setTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                {immutable ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
                    <span>This published version is immutable. Create a draft version to change it.</span>
                    <Button type="button" size="sm" variant="outline" onClick={() => void onCreateVersion()}>
                      Create draft version
                    </Button>
                  </div>
                ) : null}

                {tab === 'configuration' || tab === 'formula' ? (
                  <>
                    {!config ? (
                      <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                        This GPSSA rule has no stored rates. Sample rates are not filled in. Save is unavailable until
                        configuration is loaded from the statutory rule.
                      </div>
                    ) : (
                      <>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {(['OLD_LAW_7_1999', 'NEW_LAW_57_2023'] as UaeGpssaSchemeKey[]).map((key) => {
                            const item = config.schemes[key];
                            const selected = viewingScheme === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setViewingScheme(key)}
                                className={cn(
                                  'rounded-lg border p-2.5 text-left text-xs',
                                  selected ? 'border-primary bg-primary/5' : 'hover:bg-muted/30',
                                )}
                              >
                                <span className="flex items-center justify-between gap-2 font-medium">
                                  {key === 'OLD_LAW_7_1999' ? 'Old Scheme' : 'New Scheme'}
                                  {config.activeScheme === key ? (
                                    <span className="text-[10px] text-primary">Applicable</span>
                                  ) : null}
                                </span>
                                <span className="mt-1 block text-[11px] text-muted-foreground">{item.schemeName}</span>
                                <span className="mt-1 block text-[10px] text-muted-foreground">
                                  {item.effectiveFrom || 'No start'} → {item.effectiveTo || 'Open'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <label className="block max-w-xs space-y-1 text-xs">
                          <span className="text-muted-foreground">Applicable scheme</span>
                          <select
                            className="h-8 w-full rounded-md border bg-background px-2 text-xs"
                            value={config.activeScheme}
                            disabled={immutable}
                            onChange={(e) =>
                              setConfig({ ...config, activeScheme: e.target.value as UaeGpssaSchemeKey })
                            }
                          >
                            <option value="OLD_LAW_7_1999">Old Scheme</option>
                            <option value="NEW_LAW_57_2023">New Scheme</option>
                          </select>
                        </label>
                        {scheme ? (
                          <div className="grid gap-2 sm:grid-cols-3">
                            <NumberField label="Employee contribution rate %" value={scheme.employeeRate} error={errors.employeeRate} disabled={immutable} onChange={(employeeRate) => updateScheme({ employeeRate })} />
                            <NumberField label="Employer contribution rate %" value={scheme.employerRate} error={errors.employerRate} disabled={immutable} onChange={(employerRate) => updateScheme({ employerRate })} />
                            <NumberField label="Government support rate %" value={scheme.governmentSupportRate} error={errors.governmentSupportRate} disabled={immutable} onChange={(governmentSupportRate) => updateScheme({ governmentSupportRate })} />
                            <NumberField label="Minimum contribution salary" value={scheme.minContributionSalary} disabled={immutable} onChange={(minContributionSalary) => updateScheme({ minContributionSalary })} />
                            <NumberField label="Maximum contribution salary" value={scheme.maxContributionSalary} error={errors.maxContributionSalary} disabled={immutable} onChange={(maxContributionSalary) => updateScheme({ maxContributionSalary })} />
                            <NumberField label="Government support threshold" value={scheme.governmentSupportMaxSalary} disabled={immutable} onChange={(governmentSupportMaxSalary) => updateScheme({ governmentSupportMaxSalary })} />
                            <DateField label="Scheme effective from" value={scheme.effectiveFrom} disabled={immutable} onChange={(effectiveFrom) => updateScheme({ effectiveFrom })} />
                            <DateField label="Scheme effective to" value={scheme.effectiveTo} disabled={immutable} onChange={(effectiveTo) => updateScheme({ effectiveTo })} />
                            <label className="flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-xs">
                              Government support enabled
                              <Switch checked={scheme.governmentSupportEnabled} disabled={immutable} onCheckedChange={(governmentSupportEnabled) => updateScheme({ governmentSupportEnabled })} />
                            </label>
                          </div>
                        ) : null}
                        <p className="text-[11px] text-muted-foreground">
                          Employee, employer, and government support rates share this scheme’s effective period. The
                          statutory rule does not store a separate effective date for each contribution.
                        </p>
                        {scheme ? (
                          <div className="rounded-md border bg-muted/20 p-2.5 text-xs">
                            <p className="font-medium">Scheme summary</p>
                            <p className="mt-1 text-muted-foreground">
                              Employee {percent(scheme.employeeRate)} · Employer {percent(scheme.employerRate)} ·
                              Government support {percent(scheme.governmentSupportRate)} · Minimum{' '}
                              {scheme.minContributionSalary == null ? 'Not configured' : money(currencyCode, scheme.minContributionSalary)}{' '}
                              · Maximum {scheme.maxContributionSalary == null ? 'Not configured' : money(currencyCode, scheme.maxContributionSalary)}
                            </p>
                          </div>
                        ) : null}
                        <dl className="grid gap-1 text-[11px] text-muted-foreground sm:grid-cols-2">
                          <div>Scheme: {config.activeScheme}</div>
                          <div>Country: {detail.countryCode}</div>
                          <div>Status: {detail.status}</div>
                          <div>Version: {detail.currentVersionLabel}</div>
                          <div className="sm:col-span-2">
                            Legal entity: not stored on this statutory rule. The rule is tenant-scoped and country-scoped.
                            Payroll runs keep legal-entity isolation.
                          </div>
                        </dl>
                      </>
                    )}
                    {tab === 'formula' ? (
                      <FormulaTable
                        bindings={bindings}
                        queries={formulaQueries}
                        onEdit={(id) => setEditorFormulaId(id)}
                      />
                    ) : null}
                  </>
                ) : null}

                {tab === 'eligibility' && config && scheme ? (
                  <div className="space-y-2 text-xs">
                    <InfoRow label="Applicable scheme" value={config.activeScheme} />
                    <InfoRow label="Viewing scheme" value={scheme.schemeName} />
                    <InfoRow label="Eligible nationalities" value={config.eligibleNationalities.join(', ') || 'Not stored'} />
                    <InfoRow label="Registration required" value={config.requiresRegistration ? 'Yes' : 'No'} />
                    <InfoRow label="Private sector applicable" value={String(scheme.privateSectorApplicable)} />
                    <InfoRow label="Contribution salary basis" value={scheme.contributionSalaryBasis || 'Not stored'} />
                    <InfoRow label="Government support" value={scheme.governmentSupportEnabled ? 'Enabled on the scheme' : 'Disabled on the scheme'} />
                    <InfoRow label="Salary eligibility" value={`${scheme.minContributionSalary ?? 'No minimum'} – ${scheme.maxContributionSalary ?? 'No maximum'}`} />
                    <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2">
                      Employee membership is not stored on the statutory rule and is not assigned from a joining date.
                      Payroll reads the employee statutory context (`UaeGpssaScheme` or first-time contributor date) when
                      a calculation runs. This screen does not invent that classification.
                    </div>
                  </div>
                ) : null}

                {tab === 'test' ? (
                  <div className="space-y-2 text-xs">
                    <p>Use Test Run to calculate with the formula engine and the statutory simulation.</p>
                    {preview ? <PreviewBreakdown currency={currencyCode} preview={preview} /> : <p className="text-muted-foreground">No test run yet.</p>}
                  </div>
                ) : null}

                {tab === 'history' ? (
                  <div className="space-y-2 text-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th className="py-1 pr-2">Version</th>
                            <th className="py-1 pr-2">Status</th>
                            <th className="py-1 pr-2">Effective</th>
                            <th className="py-1 pr-2">Created</th>
                            <th className="py-1">Published</th>
                          </tr>
                        </thead>
                        <tbody>
                          {versions.map((version) => (
                            <tr key={version.id} className="border-t">
                              <td className="py-1.5 pr-2 font-medium">{version.versionLabel}</td>
                              <td className="py-1.5 pr-2">{version.status}{version.isImmutable ? ' · immutable' : ''}</td>
                              <td className="py-1.5 pr-2">{version.effectiveFrom?.slice(0, 10) || '—'}</td>
                              <td className="py-1.5 pr-2">{version.createdBy ? `User ${version.createdBy}` : 'Not recorded'} · {version.createdDate.slice(0, 10)}</td>
                              <td className="py-1.5">{version.publishedBy ? `User ${version.publishedBy}` : '—'} · {version.publishedDate?.slice(0, 10) || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <VersionSelect label="Compare" versions={versions} value={compareA} onChange={setCompareA} />
                      <VersionSelect label="With" versions={versions} value={compareB} onChange={setCompareB} />
                    </div>
                    {versionA && versionB ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <VersionSnapshot title={versionA.versionLabel} ratesJson={versionA.ratesJson} />
                        <VersionSnapshot title={versionB.versionLabel} ratesJson={versionB.ratesJson} />
                      </div>
                    ) : (
                      <p className="text-muted-foreground">Choose two versions to compare stored rates. Published versions are not edited here.</p>
                    )}
                  </div>
                ) : null}

                {error ? <p className="text-xs text-destructive">{error}</p> : null}
                {message ? <p className="text-xs text-emerald-700 dark:text-emerald-300">{message}</p> : null}
                {technical.length > 0 ? (
                  <details className="text-xs">
                    <summary className="cursor-pointer text-muted-foreground">Technical details</summary>
                    <ul className="mt-1 list-disc pl-4 font-mono text-[11px]">
                      {technical.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
              <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-card px-3 py-2">
                <Button type="button" size="sm" variant="outline" disabled={busy || immutable || !config} onClick={() => void onSave()}>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  Save as Draft
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busy || !config} onClick={() => void onValidate()}>
                  Validate
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busy || !config} onClick={() => void onCalculate()}>
                  <FlaskConical className="mr-1.5 h-3.5 w-3.5" />
                  Test Run
                </Button>
                <Button type="button" size="sm" disabled={busy || !config || immutable} onClick={() => setPublishOpen(true)}>
                  <Send className="mr-1.5 h-3.5 w-3.5" />
                  Publish
                </Button>
              </div>
            </>
          ) : null}
        </section>

        <aside className="rounded-xl border bg-card p-3">
          <h2 className="text-sm font-semibold">Test & Preview</h2>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Backend formula test run for the selected scheme.</p>
          <label className="mt-3 block space-y-1 text-xs">
            <span className="text-muted-foreground">Monthly gross ({currencyCode})</span>
            <Input value={testGross} onChange={(e) => setTestGross(e.target.value)} className="h-8 font-mono text-xs" />
          </label>
          <label className="mt-2 block space-y-1 text-xs">
            <span className="text-muted-foreground">Scheme</span>
            <select
              className="h-8 w-full rounded-md border bg-background px-2 text-xs"
              value={viewingScheme}
              onChange={(e) => setViewingScheme(e.target.value as GpssaSchemeKey)}
            >
              <option value="OLD_LAW_7_1999">Old Scheme</option>
              <option value="NEW_LAW_57_2023">New Scheme</option>
            </select>
          </label>
          <label className="mt-2 block space-y-1 text-xs">
            <span className="text-muted-foreground">Sector test input</span>
            <select
              className="h-8 w-full rounded-md border bg-background px-2 text-xs"
              value={sector}
              onChange={(e) => setSector(e.target.value as 'Private' | 'Government')}
            >
              <option value="Private">Private</option>
              <option value="Government">Government</option>
            </select>
          </label>
          <label className="mt-2 flex items-center justify-between gap-2 text-xs">
            <span>Test employee meets government support eligibility</span>
            <Switch checked={govEligible} onCheckedChange={setGovEligible} />
          </label>
          <Button type="button" size="sm" className="mt-3 w-full" disabled={busy || !isGpssa} onClick={() => void onCalculate()}>
            Calculate
          </Button>
          {preview ? (
            <div className="mt-3 space-y-2 text-xs">
              <p className="font-medium text-emerald-700 dark:text-emerald-300">Calculation result · {preview.source}</p>
              <ResultLine label="Contribution salary" value={money(currencyCode, preview.contributionSalary)} />
              <ResultLine label="Employee contribution" value={money(currencyCode, preview.employee)} />
              <ResultLine label="Employer contribution" value={money(currencyCode, preview.employer)} hint="Not deducted from employee net pay" />
              <ResultLine label="Government support" value={money(currencyCode, preview.government)} hint="Not deducted from employee net pay" />
              <ResultLine
                label="Employer + government"
                value={money(currencyCode, (preview.employer ?? 0) + (preview.government ?? 0))}
              />
              <button type="button" className="text-[11px] text-primary" onClick={() => setBreakdownOpen((open) => !open)}>
                {breakdownOpen ? 'Hide' : 'Show'} calculation breakdown
              </button>
              {breakdownOpen ? <PreviewBreakdown currency={currencyCode} preview={preview} /> : null}
            </div>
          ) : null}
        </aside>
      </div>

      {editorFormulaId ? (
        <GpssaFormulaEditorDialog
          open
          formulaId={editorFormulaId}
          countryCode={countryCode}
          currencyCode={currencyCode}
          scheme={scheme}
          onClose={() => setEditorFormulaId(null)}
        />
      ) : null}

      <AlertDialog open={publishOpen} onOpenChange={setPublishOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish GPSSA configuration?</AlertDialogTitle>
            <AlertDialogDescription>
              This publishes the current statutory rule and any mapped formulas that are still drafts. Published versions
              become immutable. Saving a draft does not publish.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void onPublish()}>Publish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NumberField({
  label,
  value,
  error,
  disabled,
  onChange,
}: {
  label: string;
  value: number | null;
  error?: string;
  disabled?: boolean;
  onChange: (value: number | null) => void;
}) {
  return (
    <label className="space-y-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input
        type="number"
        step="0.01"
        disabled={disabled}
        value={value ?? ''}
        onChange={(e) => onChange(optionalNumber(e.target.value))}
        className={cn('h-8 font-mono text-xs', error && 'border-destructive')}
      />
      {error ? <span className="text-[10px] text-destructive">{error}</span> : null}
    </label>
  );
}

function DateField({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input type="date" disabled={disabled} value={value} onChange={(e) => onChange(e.target.value)} className="h-8 text-xs" />
    </label>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b py-1">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}

function ResultLine({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex items-start justify-between gap-2 border-b py-1">
      <span>
        {label}
        {hint ? <span className="mt-0.5 block text-[10px] text-muted-foreground">{hint}</span> : null}
      </span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function PreviewBreakdown({ currency, preview }: { currency: string; preview: PreviewState }) {
  return (
    <ol className="space-y-2 text-[11px]">
      <li>
        <span className="font-medium">1. Contribution salary</span>
        <span className="mt-0.5 block text-muted-foreground">
          Input {money(currency, preview.inputSalary)} · Floor {preview.floorLabel} · Ceiling {preview.ceilingLabel} ·
          Result {money(currency, preview.contributionSalary)}
        </span>
      </li>
      <li>
        <span className="font-medium">2. Employee contribution</span>
        <span className="mt-0.5 block text-muted-foreground">{money(currency, preview.employee)} from the employee formula test run.</span>
      </li>
      <li>
        <span className="font-medium">3. Employer contribution</span>
        <span className="mt-0.5 block text-muted-foreground">{money(currency, preview.employer)}. Employer liability, not an employee deduction.</span>
      </li>
      <li>
        <span className="font-medium">4. Government support</span>
        <span className="mt-0.5 block text-muted-foreground">
          {(preview.government ?? 0) > 0
            ? money(currency, preview.government)
            : `${money(currency, 0)} because the test employee is not eligible or the threshold is not met.`}
        </span>
      </li>
      {preview.notes.map((note) => (
        <li key={note} className="text-muted-foreground">{note}</li>
      ))}
      {preview.warnings.map((warning) => (
        <li key={warning} className="flex gap-1 text-amber-800 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
          {warning}
        </li>
      ))}
    </ol>
  );
}

function FormulaTable({
  bindings,
  queries,
  onEdit,
}: {
  bindings: ReturnType<typeof gpssaFormulasForScheme>;
  queries: { data?: GlobalPayrollFormulaDetail }[];
  onEdit: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-left text-xs">
        <thead className="bg-muted/40 text-[10px] uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-2 py-1.5">Purpose</th>
            <th className="px-2 py-1.5">Formula</th>
            <th className="px-2 py-1.5">Type</th>
            <th className="px-2 py-1.5">Version</th>
            <th className="px-2 py-1.5">Status</th>
            <th className="px-2 py-1.5" />
          </tr>
        </thead>
        <tbody>
          {bindings.map((binding, index) => {
            const formula = queries[index]?.data;
            return (
              <tr key={binding.code} className="border-t">
                <td className="px-2 py-1.5">{binding.label}</td>
                <td className="px-2 py-1.5">
                  <span className="font-medium">{formula?.name ?? binding.code}</span>
                  <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{binding.code}</span>
                  <span className="block text-[10px] text-muted-foreground">
                    {formula?.mappedComponentCode || 'No target'} · {formula?.currentVersion?.effectiveFrom?.slice(0, 10) || 'No effective date'}
                  </span>
                </td>
                <td className="px-2 py-1.5">{formula?.formulaType ?? '—'}</td>
                <td className="px-2 py-1.5">{formula?.currentVersion?.versionLabel ?? '—'}</td>
                <td className="px-2 py-1.5">{formula?.status ?? 'Not in catalog'}</td>
                <td className="px-2 py-1.5 text-right">
                  {formula ? (
                    <Button type="button" size="sm" variant="outline" className="h-7" onClick={() => onEdit(formula.id)}>
                      Edit formula
                    </Button>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">Not seeded</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function VersionSelect({
  label,
  versions,
  value,
  onChange,
}: {
  label: string;
  versions: { id: string; versionLabel: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="space-y-1">
      <span className="text-muted-foreground">{label}</span>
      <select className="h-8 rounded-md border bg-background px-2" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select version</option>
        {versions.map((version) => (
          <option key={version.id} value={version.id}>
            {version.versionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function VersionSnapshot({ title, ratesJson }: { title: string; ratesJson?: string | null }) {
  const parsed = ratesJson?.trim() ? readStoredUaeGpssaConfig(ratesJson) : null;
  return (
    <div className="rounded-md border p-2">
      <p className="font-medium">{title}</p>
      {parsed ? (
        <p className="mt-1 text-muted-foreground">
          Applicable {parsed.activeScheme}. Old employee {percent(parsed.schemes.OLD_LAW_7_1999.employeeRate)}, employer{' '}
          {percent(parsed.schemes.OLD_LAW_7_1999.employerRate)}. New employee {percent(parsed.schemes.NEW_LAW_57_2023.employeeRate)}, employer{' '}
          {percent(parsed.schemes.NEW_LAW_57_2023.employerRate)}.
        </p>
      ) : (
        <p className="mt-1 text-muted-foreground">No rates stored on this version.</p>
      )}
    </div>
  );
}
