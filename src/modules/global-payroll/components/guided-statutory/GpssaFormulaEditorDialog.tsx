import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, FlaskConical, Save, Send } from 'lucide-react';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import type { FormulaAstNode, GlobalPayrollFormulaVariable } from '@/services/hrms/globalPayroll';
import { cn } from '@/utils/cn';

import {
  useCreateFormulaVersion,
  useFormulaVariables,
  useGlobalPayrollFormula,
  usePublishFormula,
  useSaveGlobalPayrollFormula,
  useTestRunFormula,
  useValidateFormula,
} from '../../hooks/useGlobalPayroll';
import type { UaeGpssaSchemeConfig } from '../../utils/uaeGpssaConfig';
import {
  buildGpssaGuidedAst,
  defaultShapeForRole,
  describeGpssaSteps,
  explainFormulaValidationError,
  explainGpssaShape,
  findGpssaBinding,
  gpssaFormulaTestInputs,
  gpssaPreviewExpression,
  readGpssaGuidedShape,
  type GpssaGuidedShape,
} from '../../utils/gpssaGuidedFormula';
import { parseAst, previewAst, serializeAst } from '../../utils/formulaAst';
import { templateStatusTone } from '../../utils/status';
import { AstNodeEditor } from '../formula-builder/AstNodeEditor';

function collectVariablesSafe(node: FormulaAstNode | null): string[] {
  const found = new Set<string>();
  const walk = (current: FormulaAstNode | null | undefined) => {
    if (!current) return;
    if (current.kind === 'variable') found.add(current.name);
    else if (current.kind === 'unary') walk(current.operand);
    else if (current.kind === 'binary') {
      walk(current.left);
      walk(current.right);
    } else if (current.kind === 'conditional') {
      walk(current.condition);
      walk(current.then);
      walk(current.else);
    } else if (current.kind === 'function') current.arguments.forEach(walk);
  };
  walk(node);
  return [...found];
}

const GROUP_LABEL: Record<string, string> = {
  Salary: 'Salary',
  Components: 'Components',
  Employee: 'Employee',
  Statutory: 'Statutory',
  Config: 'Payroll Configuration',
  Configuration: 'Payroll Configuration',
  Historical: 'Historical',
  Period: 'Payroll Configuration',
  Input: 'Payroll Configuration',
  Inputs: 'Payroll Configuration',
  Attendance: 'Employee',
  Rates: 'Salary',
  Variable: 'Employee',
};

type Props = {
  open: boolean;
  formulaId: string | null;
  countryCode: string;
  currencyCode: string;
  scheme: UaeGpssaSchemeConfig | null;
  onClose: () => void;
};

export function GpssaFormulaEditorDialog({
  open,
  formulaId,
  countryCode,
  currencyCode,
  scheme,
  onClose,
}: Props) {
  const detail = useGlobalPayrollFormula(open ? formulaId : null);
  const variables = useFormulaVariables(countryCode);
  const saveFormula = useSaveGlobalPayrollFormula();
  const validateFormula = useValidateFormula();
  const publishFormula = usePublishFormula();
  const createVersion = useCreateFormulaVersion();
  const testRun = useTestRunFormula();

  const [ast, setAst] = useState<FormulaAstNode | null>(null);
  const [mode, setMode] = useState<'guided' | 'advanced'>('guided');
  const [shape, setShape] = useState<GpssaGuidedShape | null>(null);
  const [modeWarning, setModeWarning] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [technicalErrors, setTechnicalErrors] = useState<string[]>([]);
  const [variableQuery, setVariableQuery] = useState('');
  const [testGross, setTestGross] = useState('80000');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [loadedKey, setLoadedKey] = useState('');

  const formula = detail.data;
  const binding = findGpssaBinding(formula?.code);
  const published = formula?.status === 'Published' || formula?.currentVersion?.isImmutable === true;

  useEffect(() => {
    if (!open) return;
    const current = detail.data;
    if (!current || current.id !== formulaId) return;
    const key = `${current.id}:${current.currentVersion?.id ?? ''}:${current.currentVersion?.astJson ?? ''}`;
    if (key === loadedKey) return;
    const parsed = parseAst(current.currentVersion?.astJson);
    const guided = readGpssaGuidedShape(parsed);
    setAst(parsed);
    setShape(guided);
    setMode(guided ? 'guided' : 'advanced');
    setModeWarning(
      guided
        ? null
        : 'This formula cannot be represented in Guided Mode. The calculation was left unchanged. Use Advanced AST Mode, or stay there until the formula matches a supported GPSSA structure.',
    );
    setMessage(null);
    setError(null);
    setTechnicalErrors([]);
    setTestResult(null);
    setLoadedKey(key);
  }, [open, detail.data, formulaId, loadedKey]);

  const catalog = variables.data ?? [];
  const catalogCodes = useMemo(() => new Set(catalog.map((item) => item.code)), [catalog]);

  const grouped = useMemo(() => {
    const query = variableQuery.trim().toLowerCase();
    const groups = new Map<string, GlobalPayrollFormulaVariable[]>();
    for (const item of catalog) {
      if (query && !`${item.code} ${item.label} ${item.description ?? ''}`.toLowerCase().includes(query)) continue;
      const label = GROUP_LABEL[item.group] ?? item.group;
      const list = groups.get(label) ?? [];
      list.push(item);
      groups.set(label, list);
    }
    return [...groups.entries()];
  }, [catalog, variableQuery]);

  function applyShape(next: GpssaGuidedShape) {
    setShape(next);
    setAst(buildGpssaGuidedAst(next));
    setModeWarning(null);
  }

  function switchMode(next: 'guided' | 'advanced') {
    if (next === 'advanced') {
      setMode('advanced');
      setModeWarning(null);
      return;
    }
    const guided = readGpssaGuidedShape(ast);
    if (!guided) {
      setModeWarning(
        'Guided Mode cannot represent this calculation. No nodes were removed or simplified. Stay in Advanced AST Mode to keep the current formula.',
      );
      setMode('advanced');
      return;
    }
    setShape(guided);
    setMode('guided');
    setModeWarning(null);
  }

  function rateMissing(): string | null {
    if (!scheme) return 'The contribution calculation cannot be completed because required configuration values are missing.';
    if (!binding) return null;
    if (binding.role === 'employee' && scheme.employeeRate == null) {
      return 'The contribution calculation cannot be completed because the employee contribution rate is missing.';
    }
    if (binding.role === 'employer' && scheme.employerRate == null) {
      return 'The contribution calculation cannot be completed because the employer contribution rate is missing.';
    }
    if (binding.role === 'government' && scheme.governmentSupportEnabled && scheme.governmentSupportRate == null) {
      return 'The contribution calculation cannot be completed because the government support rate is missing.';
    }
    return null;
  }

  async function onValidate() {
    if (!formula || !ast) return;
    setError(null);
    setMessage(null);
    try {
      const result = await validateFormula.mutateAsync({
        astJson: serializeAst(ast),
        formulaType: formula.formulaType,
        countryCode: formula.countryCode,
        formulaCode: formula.code,
        mappedComponentCode: formula.mappedComponentCode,
      });
      if (result.isValid) {
        setTechnicalErrors(result.warnings);
        setMessage(result.warnings.length ? 'Formula is valid, with warnings.' : 'Formula validated successfully.');
        setError(null);
      } else {
        setTechnicalErrors(result.errors);
        setError(explainFormulaValidationError(result.errors[0] ?? 'Validation failed.').message);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onSave() {
    if (!formula || !ast) return;
    if (published) {
      setError('Published formulas are immutable. Create a new draft version before saving.');
      return;
    }
    setError(null);
    try {
      const saved = await saveFormula.mutateAsync({
        id: formula.id,
        code: formula.code,
        name: formula.name,
        formulaType: formula.formulaType,
        mappedComponentCode: formula.mappedComponentCode,
        countryCode: formula.countryCode,
        currencyCode: formula.currencyCode,
        astJson: serializeAst(ast),
        expressionPreview: previewAst(ast),
        returnType: formula.currentVersion?.returnType ?? 'Decimal',
        precision: formula.currentVersion?.precision ?? 2,
        rounding: formula.currentVersion?.rounding ?? 'HalfUp',
        effectiveFrom: formula.currentVersion?.effectiveFrom ?? null,
        effectiveTo: formula.currentVersion?.effectiveTo ?? null,
        notes: formula.currentVersion?.notes ?? null,
        status: 'Draft',
        dependencies: collectVariablesSafe(ast)
          .filter((code) => code.startsWith('Component.'))
          .map((code) => ({ dependsOnComponentCode: code.replace(/^Component\./, '') })),
      });
      setMessage(`Saved draft ${saved.code}.`);
      setLoadedKey('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onCreateVersion() {
    if (!formula || !ast) return;
    setError(null);
    try {
      await createVersion.mutateAsync({
        id: formula.id,
        payload: {
          notes: 'Draft version created from the GPSSA guided formula editor.',
          astJson: serializeAst(ast),
          expressionPreview: previewAst(ast),
        },
      });
      setMessage('Draft version created. Published history was not overwritten.');
      setLoadedKey('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPublish() {
    if (!formula || !ast) return;
    setError(null);
    const confirmed = window.confirm(
      `Publish ${formula.code}? The published version becomes immutable. A new version is required for later changes.`,
    );
    if (!confirmed) return;
    try {
      const result = await validateFormula.mutateAsync({
        astJson: serializeAst(ast),
        formulaType: formula.formulaType,
        countryCode: formula.countryCode,
        formulaCode: formula.code,
        mappedComponentCode: formula.mappedComponentCode,
      });
      if (!result.isValid) {
        setTechnicalErrors(result.errors);
        setError(explainFormulaValidationError(result.errors[0] ?? 'Validation failed.').message);
        return;
      }
      const publishedFormula = await publishFormula.mutateAsync(formula.id);
      setMessage(`Published ${publishedFormula.code}.`);
      setLoadedKey('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onTest() {
    if (!ast) return;
    const missing = rateMissing();
    if (missing) {
      setError(missing);
      setTestResult(null);
      return;
    }
    const gross = Number(testGross);
    if (!Number.isFinite(gross)) {
      setError('Enter a numeric monthly contribution salary for the test run.');
      return;
    }
    const inputs = gpssaFormulaTestInputs({
      gross,
      employeeRate: scheme?.employeeRate ?? null,
      employerRate: scheme?.employerRate ?? null,
      governmentSupportRate: scheme?.governmentSupportRate ?? null,
      minContributionSalary: scheme?.minContributionSalary ?? null,
      maxContributionSalary: scheme?.maxContributionSalary ?? null,
      governmentSupportMaxSalary: scheme?.governmentSupportMaxSalary ?? null,
      governmentSupportEligible: scheme?.governmentSupportEnabled ?? false,
      contributionSalary: gross,
    });
    for (const code of collectVariablesSafe(ast)) {
      if (inputs[code] == null) {
        setError(`The contribution calculation cannot be completed because ${code} is missing from the test inputs.`);
        return;
      }
    }
    setError(null);
    try {
      const result = await testRun.mutateAsync({
        astJson: serializeAst(ast),
        inputs,
        precision: formula?.currentVersion?.precision ?? 2,
        rounding: formula?.currentVersion?.rounding ?? 'HalfUp',
      });
      if (!result.success) {
        setError(explainFormulaValidationError(result.error ?? 'Test run failed.').message);
        setTechnicalErrors(result.error ? [result.error] : []);
        setTestResult(null);
        return;
      }
      setTestResult(
        new Intl.NumberFormat('en-AE', {
          style: 'currency',
          currency: currencyCode || 'AED',
          maximumFractionDigits: 2,
        }).format(result.result ?? 0),
      );
      setMessage('Test run completed with the formula engine.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const busy =
    saveFormula.isPending ||
    validateFormula.isPending ||
    publishFormula.isPending ||
    createVersion.isPending ||
    testRun.isPending;

  const referenced = collectVariablesSafe(ast).filter((code) => !catalogCodes.has(code));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[min(860px,calc(100vh-2rem))] flex-col sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 text-base">
            {formula?.name ?? 'Formula'}
            {formula ? <StatusBadge label={formula.status} tone={templateStatusTone(formula.status)} /> : null}
          </DialogTitle>
          <DialogDescription>
            {formula
              ? `${formula.code} · ${binding?.label ?? formula.formulaType}. Rates stay as configuration references.`
              : 'Loading formula…'}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Formula editing mode
            </span>
            <div className="inline-flex rounded-md border bg-muted/40 p-0.5 text-xs">
              <button
                type="button"
                className={cn(
                  'rounded px-2.5 py-1',
                  mode === 'guided' ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground',
                )}
                onClick={() => switchMode('guided')}
              >
                Guided Mode
              </button>
              <button
                type="button"
                className={cn(
                  'rounded px-2.5 py-1',
                  mode === 'advanced' ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground',
                )}
                onClick={() => switchMode('advanced')}
              >
                Advanced AST Mode
              </button>
            </div>
          </div>

          {modeWarning ? (
            <div className="flex gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <p>{modeWarning}</p>
            </div>
          ) : null}

          {referenced.length > 0 ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              This calculation uses a variable that is not supported by the current country formula catalog:{' '}
              {referenced.join(', ')}.
            </p>
          ) : null}

          {mode === 'guided' && shape ? (
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
              <div className="space-y-3">
                {shape.kind === 'contribution' ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <VariableSelect
                      label="Calculation base"
                      value={shape.baseVariable}
                      options={catalog}
                      disabled={published}
                      onChange={(baseVariable) => applyShape({ ...shape, baseVariable })}
                    />
                    <VariableSelect
                      label="Contribution rate"
                      value={shape.rateVariable}
                      options={catalog.filter((item) => item.code.includes('Rate'))}
                      disabled={published}
                      onChange={(rateVariable) => applyShape({ ...shape, rateVariable })}
                    />
                    <VariableSelect
                      label="Minimum contribution salary"
                      value={shape.floorVariable}
                      options={catalog}
                      disabled={published}
                      onChange={(floorVariable) => applyShape({ ...shape, floorVariable })}
                    />
                    <VariableSelect
                      label="Maximum contribution salary"
                      value={shape.ceilingVariable}
                      options={catalog}
                      disabled={published}
                      onChange={(ceilingVariable) => applyShape({ ...shape, ceilingVariable })}
                    />
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <VariableSelect
                      label="Contribution salary"
                      value={shape.salaryVariable}
                      options={catalog}
                      disabled={published}
                      onChange={(salaryVariable) => applyShape({ ...shape, salaryVariable })}
                    />
                    <VariableSelect
                      label="Government support rate"
                      value={shape.rateVariable}
                      options={catalog.filter((item) => item.code.includes('Rate'))}
                      disabled={published}
                      onChange={(rateVariable) => applyShape({ ...shape, rateVariable })}
                    />
                    <VariableSelect
                      label="Eligibility flag"
                      value={shape.eligibleVariable}
                      options={catalog}
                      disabled={published}
                      onChange={(eligibleVariable) => applyShape({ ...shape, eligibleVariable })}
                    />
                    <VariableSelect
                      label="Eligibility threshold"
                      value={shape.thresholdVariable}
                      options={catalog}
                      disabled={published}
                      onChange={(thresholdVariable) => applyShape({ ...shape, thresholdVariable })}
                    />
                  </div>
                )}
                <div className="rounded-md border bg-muted/20 p-3 text-xs leading-relaxed">
                  <p className="font-medium">Formula explanation</p>
                  <p className="mt-1 text-muted-foreground">{explainGpssaShape(shape)}</p>
                  <p className="mt-3 font-medium">Calculation steps</p>
                  <ol className="mt-1 list-decimal space-y-1 pl-4 text-muted-foreground">
                    {describeGpssaSteps(shape).map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
              <div className="space-y-2">
                <Input
                  value={variableQuery}
                  onChange={(e) => setVariableQuery(e.target.value)}
                  placeholder="Search variables…"
                  className="h-8 text-xs"
                />
                <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border p-2">
                  {grouped.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {variables.isLoading ? 'Loading variables…' : 'No catalog variables match.'}
                    </p>
                  ) : (
                    grouped.map(([group, items]) => (
                      <div key={group}>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {group}
                        </p>
                        <ul className="mt-1 space-y-0.5">
                          {items.slice(0, 8).map((item) => (
                            <li key={item.code} className="truncate font-mono text-[10px]" title={item.description ?? item.label}>
                              {item.code}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2 rounded-md border p-3">
              {ast ? (
                <AstNodeEditor
                  node={ast}
                  disabled={published}
                  label="Formula"
                  onChange={(next) => {
                    setAst(next);
                    setShape(readGpssaGuidedShape(next));
                  }}
                />
              ) : (
                <p className="text-xs text-muted-foreground">This formula has no expression yet.</p>
              )}
            </div>
          )}

          <div className="rounded-md border bg-muted/15 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Expression</p>
            <p className="mt-1 break-all font-mono text-[11px]">{gpssaPreviewExpression(ast) || '—'}</p>
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <label className="space-y-1 text-xs">
                <span className="text-muted-foreground">Test contribution salary ({currencyCode})</span>
                <Input
                  value={testGross}
                  onChange={(e) => setTestGross(e.target.value)}
                  className="h-8 w-36 font-mono text-xs"
                />
              </label>
              <Button type="button" size="sm" variant="outline" disabled={busy || !ast} onClick={() => void onTest()}>
                <FlaskConical className="mr-1.5 h-3.5 w-3.5" />
                Test Run
              </Button>
              {testResult ? <span className="pb-1 text-sm font-semibold">{testResult}</span> : null}
            </div>
          </div>

          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          {message ? <p className="text-xs text-emerald-700 dark:text-emerald-300">{message}</p> : null}
          {technicalErrors.length > 0 ? (
            <details className="text-xs">
              <summary className="cursor-pointer text-muted-foreground">Technical details</summary>
              <ul className="mt-1 list-disc space-y-1 pl-4 font-mono text-[11px]">
                {technicalErrors.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
          ) : null}
          {!ast && binding ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={published}
              onClick={() => {
                applyShape(defaultShapeForRole(binding.role));
                setMode('guided');
              }}
            >
              Start from the standard GPSSA structure
            </Button>
          ) : null}
        </div>

        <DialogFooter className="gap-2 border-t px-5 py-3 sm:px-6">
          {published ? (
            <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void onCreateVersion()}>
              Create draft version
            </Button>
          ) : (
            <Button type="button" variant="outline" size="sm" disabled={busy || !ast} onClick={() => void onSave()}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save as Draft
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" disabled={busy || !ast} onClick={() => void onValidate()}>
            Validate
          </Button>
          <Button type="button" size="sm" disabled={busy || !formula || published} onClick={() => void onPublish()}>
            <Send className="mr-1.5 h-3.5 w-3.5" />
            Publish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function VariableSelect({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  options: GlobalPayrollFormulaVariable[];
  disabled?: boolean;
  onChange: (code: string) => void;
}) {
  const known = options.some((item) => item.code === value);
  return (
    <label className="space-y-1 text-xs">
      <span className="font-medium text-muted-foreground">{label}</span>
      <select
        className="h-8 w-full rounded-md border bg-background px-2 font-mono text-[11px]"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {!known && value ? <option value={value}>{value} (not in catalog)</option> : null}
        {options.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label} ({item.code})
          </option>
        ))}
      </select>
    </label>
  );
}
