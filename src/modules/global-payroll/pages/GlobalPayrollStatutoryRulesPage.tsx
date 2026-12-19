import { AlertTriangle, FileEdit, Globe2, Landmark, Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

import { MetricCard } from '@/components/common/MetricCard';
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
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
  GlobalPayrollStatutoryRuleSimulation,
  SaveGlobalPayrollStatutoryRule,
} from '@/services/hrms/globalPayroll';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import { PtSlabConfigurationEditor } from '../components/PtSlabConfigurationEditor';
import { TdsSlabConfigurationEditor } from '../components/TdsSlabConfigurationEditor';
import {
  useGlobalPayrollCountries,
  useGlobalPayrollStatutoryRule,
  useGlobalPayrollStatutoryRules,
  useGlobalPayrollStatutoryRuleSummary,
  usePublishStatutoryRule,
  useSaveGlobalPayrollStatutoryRule,
  useSimulateStatutoryRule,
  useValidateStatutoryRule,
} from '../hooks/useGlobalPayroll';
import {
  cloneDefaultPtSlabs,
  isPtRuleType,
  mergePtHalfYearlyRatesJson,
  parsePtSlabsJson,
  serializePtSlabsJson,
  type PtSlabRow,
} from '../utils/ptSlabs';
import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';
import {
  createDefaultTdsConfig,
  isTdsRuleType,
  parseTdsConfigJson,
  serializeTdsConfigJson,
  serializeTdsRatesJson,
  validateTdsConfig,
  type TdsConfigDocument,
} from '../utils/tdsSlabs';

const STATUTORY_DISCLAIMER =
  'Development template — not legally certified. Rules are unverified and must not be used for statutory filings without independent legal review.';

const RULE_TYPES = ['PF', 'ESI', 'PT', 'TDS', 'Contribution', 'Tax', 'Insurance', 'Levy', 'Other'] as const;

type FormState = {
  code: string;
  name: string;
  description: string;
  countryCode: string;
  ruleType: string;
  employeeRate: string;
  employerRate: string;
  wageCeiling: string;
  contributionCeiling: string;
  effectiveFrom: string;
  effectiveTo: string;
  notes: string;
};

const EMPTY_FORM: FormState = {
  code: '',
  name: '',
  description: '',
  countryCode: 'IN',
  ruleType: 'Contribution',
  employeeRate: '',
  employerRate: '',
  wageCeiling: '',
  contributionCeiling: '',
  effectiveFrom: '',
  effectiveTo: '',
  notes: '',
};

function toNum(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export default function GlobalPayrollStatutoryRulesPage() {
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [ptSlabs, setPtSlabs] = useState<PtSlabRow[]>(() => cloneDefaultPtSlabs());
  const [ptPreviewWage, setPtPreviewWage] = useState('80000');
  const [tdsConfig, setTdsConfig] = useState<TdsConfigDocument>(() => createDefaultTdsConfig());
  const [grossWage, setGrossWage] = useState('110000');
  const [simulation, setSimulation] = useState<GlobalPayrollStatutoryRuleSimulation | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      countryCode: countryFilter === 'all' ? undefined : countryFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [search, countryFilter, statusFilter],
  );

  const summary = useGlobalPayrollStatutoryRuleSummary();
  const rules = useGlobalPayrollStatutoryRules(listParams);
  const countries = useGlobalPayrollCountries();
  const editing = useGlobalPayrollStatutoryRule(formOpen ? editingId : null);
  const save = useSaveGlobalPayrollStatutoryRule();
  const publish = usePublishStatutoryRule();
  const validate = useValidateStatutoryRule();
  const simulate = useSimulateStatutoryRule();

  useEffect(() => {
    if (!formOpen) return;
    const detail = editing.data;
    if (!editingId || !detail) {
      if (!editingId) {
        setForm(EMPTY_FORM);
        setPtSlabs(cloneDefaultPtSlabs());
        setTdsConfig(createDefaultTdsConfig());
        setSimulation(null);
        setError(null);
      }
      return;
    }
    const v = detail.currentVersion;
    setForm({
      code: detail.code,
      name: detail.name,
      description: detail.description ?? '',
      countryCode: detail.countryCode,
      ruleType: detail.ruleType,
      employeeRate: v?.employeeRate != null ? String(v.employeeRate) : '',
      employerRate: v?.employerRate != null ? String(v.employerRate) : '',
      wageCeiling: v?.wageCeiling != null ? String(v.wageCeiling) : '',
      contributionCeiling: v?.contributionCeiling != null ? String(v.contributionCeiling) : '',
      effectiveFrom: v?.effectiveFrom?.slice(0, 10) ?? '',
      effectiveTo: v?.effectiveTo?.slice(0, 10) ?? '',
      notes: v?.notes ?? '',
    });
    if (isPtRuleType(detail.ruleType, detail.code)) {
      const parsed = parsePtSlabsJson(v?.slabsJson);
      setPtSlabs(parsed.length > 0 ? parsed : cloneDefaultPtSlabs());
    }
    if (isTdsRuleType(detail.ruleType, detail.code)) {
      setTdsConfig(parseTdsConfigJson(v?.slabsJson));
    }
    setSimulation(null);
    setError(null);
  }, [formOpen, editingId, editing.data]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const isPtRule = isPtRuleType(form.ruleType, form.code);
  const isTdsRule = isTdsRuleType(form.ruleType, form.code);

  function buildPayload(): SaveGlobalPayrollStatutoryRule {
    const existing = editing.data?.currentVersion;
    const slabsJson = isTdsRule
      ? serializeTdsConfigJson(tdsConfig)
      : isPtRule
        ? serializePtSlabsJson(ptSlabs)
        : (existing?.slabsJson ?? null);
    const ratesJson = isTdsRule
      ? serializeTdsRatesJson(tdsConfig)
      : isPtRule
        ? mergePtHalfYearlyRatesJson(existing?.ratesJson)
        : (existing?.ratesJson ?? null);

    return {
      id: editingId,
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      countryCode: form.countryCode,
      ruleType: form.ruleType,
      employeeRate: toNum(form.employeeRate),
      employerRate: toNum(form.employerRate),
      wageCeiling: toNum(form.wageCeiling),
      contributionCeiling: toNum(form.contributionCeiling),
      ratesJson,
      slabsJson,
      effectiveFrom: form.effectiveFrom || null,
      effectiveTo: form.effectiveTo || null,
      notes: form.notes.trim() || null,
    };
  }

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setPtSlabs(cloneDefaultPtSlabs());
    setTdsConfig(createDefaultTdsConfig());
    setSimulation(null);
    setFormOpen(true);
  }

  function openEdit(id: string) {
    setEditingId(id);
    setFormOpen(true);
  }

  async function onSave() {
    setError(null);
    setMessage(null);
    if (!form.name.trim() || !form.code.trim()) {
      setError('Code and name are required.');
      return;
    }
    if (isTdsRule) {
      const tdsErrors = validateTdsConfig(tdsConfig, form.effectiveFrom, form.effectiveTo);
      if (tdsErrors.length > 0) {
        setError(tdsErrors.join('; '));
        return;
      }
    }
    try {
      const saved = await save.mutateAsync(buildPayload());
      setMessage(`Saved ${saved.name}.`);
      setEditingId(saved.id);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onValidate() {
    setError(null);
    setMessage(null);
    const payload = buildPayload();
    try {
      const result = await validate.mutateAsync({
        id: editingId,
        countryCode: form.countryCode,
        ruleType: form.ruleType,
        employeeRate: toNum(form.employeeRate),
        employerRate: toNum(form.employerRate),
        wageCeiling: toNum(form.wageCeiling),
        contributionCeiling: toNum(form.contributionCeiling),
        ratesJson: payload.ratesJson ?? null,
        slabsJson: payload.slabsJson ?? null,
        effectiveFrom: form.effectiveFrom || null,
        effectiveTo: form.effectiveTo || null,
      });
      if (result.isValid) {
        setMessage(
          result.warnings.length
            ? `Valid with warnings: ${result.warnings.join('; ')}`
            : 'Validation passed.',
        );
      } else {
        setError(result.errors.join('; ') || 'Validation failed.');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPublish(id?: string) {
    const targetId = id ?? editingId;
    if (!targetId) {
      setError('Save the rule before publishing.');
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await publish.mutateAsync(targetId);
      setMessage('Statutory rule published.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onSimulate() {
    setError(null);
    const gross = Number(grossWage);
    if (!Number.isFinite(gross) || gross < 0) {
      setError('Enter a valid gross wage.');
      return;
    }
    const payload = buildPayload();
    try {
      const result = await simulate.mutateAsync({
        id: editingId,
        countryCode: form.countryCode,
        ruleCode: form.code.trim() || null,
        grossWage: gross,
        employeeRate: toNum(form.employeeRate),
        employerRate: toNum(form.employerRate),
        wageCeiling: toNum(form.wageCeiling),
        contributionCeiling: toNum(form.contributionCeiling),
        ratesJson: payload.ratesJson ?? null,
        slabsJson: payload.slabsJson ?? null,
        tdsRegime: isTdsRule ? tdsConfig.defaultRegime : null,
        tdsAgeProfile: isTdsRule ? tdsConfig.selectedAgeProfile : null,
        tdsRemainingMonths: isTdsRule ? 12 : null,
      });
      setSimulation(result);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const summaryValue = (n: number | undefined) => (summary.isLoading ? '…' : String(n ?? 0));

  return (
    <GlobalPayrollShell
      title="Statutory Rules"
      description="Country statutory contribution and levy templates with versioning. Not for certified filings."
      actions={
        <Badge variant="secondary" className="bg-amber-500/15 text-amber-800">
          Template only
        </Badge>
      }
    >
      <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-950">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        <p>{STATUTORY_DISCLAIMER}</p>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Rules"
          value={summaryValue(summary.data?.totalRules)}
          tone="primary"
          icon={Landmark}
          className="px-3.5 py-2.5"
        />
        <MetricCard
          label="Draft"
          value={summaryValue(summary.data?.draftRules)}
          tone="warning"
          icon={FileEdit}
          className="px-3.5 py-2.5"
        />
        <MetricCard
          label="Published"
          value={summaryValue(summary.data?.publishedRules)}
          tone="success"
          icon={Landmark}
          className="px-3.5 py-2.5"
        />
        <MetricCard
          label="Countries"
          value={summaryValue(summary.data?.countryCount)}
          tone="neutral"
          icon={Globe2}
          className="px-3.5 py-2.5"
        />
      </div>

      {message ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          {message}
        </p>
      ) : null}
      {(summary.isError || rules.isError || error) && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {error ||
            (summary.isError ? getErrorMessage(summary.error) : getErrorMessage(rules.error))}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rules…"
              className="h-9 pl-8"
            />
          </div>
          <Select value={countryFilter} onValueChange={setCountryFilter}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue placeholder="Country" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All countries</SelectItem>
              {(countries.data ?? []).map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {countryFlagEmoji(c.code)} {c.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[130px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="Draft">Draft</SelectItem>
              <SelectItem value="Published">Published</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
            </SelectContent>
          </Select>
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="mr-1.5 size-3.5" />
            Add rule
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rule</TableHead>
              <TableHead>Country</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Rates</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  Loading statutory rules…
                </TableCell>
              </TableRow>
            ) : (rules.data ?? []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  No statutory rules found.
                </TableCell>
              </TableRow>
            ) : (
              (rules.data ?? []).map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <p className="font-medium">{row.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.code} · {row.currentVersionLabel}
                    </p>
                  </TableCell>
                  <TableCell>
                    {countryFlagEmoji(row.countryCode)} {row.countryCode}
                  </TableCell>
                  <TableCell>{row.ruleType}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    EE {row.employeeRate ?? '—'}% / ER {row.employerRate ?? '—'}%
                  </TableCell>
                  <TableCell>
                    <StatusBadge label={row.status} tone={templateStatusTone(row.status)} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatShortDate(row.lastUpdated)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(row.id)}>
                        Edit
                      </Button>
                      {row.status !== 'Published' ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void onPublish(row.id)}
                        >
                          Publish
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent
          className={`flex w-full flex-col gap-0 overflow-y-auto ${
            isTdsRule || isPtRule ? 'sm:max-w-3xl' : 'sm:max-w-xl'
          }`}
        >
          <SheetHeader>
            <SheetTitle>{editingId ? 'Edit statutory rule' : 'Add statutory rule'}</SheetTitle>
            <SheetDescription>
              Template rates only. Independent legal review required before any filing use.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-3 px-1 py-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Code">
                <Input value={form.code} onChange={(e) => patch('code', e.target.value)} />
              </Field>
              <Field label="Name">
                <Input value={form.name} onChange={(e) => patch('name', e.target.value)} />
              </Field>
              <Field label="Country">
                <Select value={form.countryCode} onValueChange={(v) => patch('countryCode', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(countries.data ?? []).map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.code} — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Rule type">
                <Select value={form.ruleType} onValueChange={(v) => patch('ruleType', v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RULE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Employee rate %">
                <Input
                  type="number"
                  value={form.employeeRate}
                  onChange={(e) => patch('employeeRate', e.target.value)}
                />
              </Field>
              <Field label="Employer rate %">
                <Input
                  type="number"
                  value={form.employerRate}
                  onChange={(e) => patch('employerRate', e.target.value)}
                />
              </Field>
              <Field label="Wage ceiling">
                <Input
                  type="number"
                  value={form.wageCeiling}
                  onChange={(e) => patch('wageCeiling', e.target.value)}
                />
              </Field>
              <Field label="Contribution ceiling">
                <Input
                  type="number"
                  value={form.contributionCeiling}
                  onChange={(e) => patch('contributionCeiling', e.target.value)}
                />
              </Field>
              <Field label="Effective from">
                <Input
                  type="date"
                  value={form.effectiveFrom}
                  onChange={(e) => patch('effectiveFrom', e.target.value)}
                />
              </Field>
              <Field label="Effective to">
                <Input
                  type="date"
                  value={form.effectiveTo}
                  onChange={(e) => patch('effectiveTo', e.target.value)}
                />
              </Field>
            </div>
            <Field label="Notes">
              <Input value={form.notes} onChange={(e) => patch('notes', e.target.value)} />
            </Field>

            {isPtRule ? (
              <PtSlabConfigurationEditor
                rows={ptSlabs}
                onChange={setPtSlabs}
                previewWage={ptPreviewWage}
                onPreviewWageChange={setPtPreviewWage}
              />
            ) : null}

            {isTdsRule ? (
              <TdsSlabConfigurationEditor
                value={tdsConfig}
                onChange={setTdsConfig}
                effectiveFrom={form.effectiveFrom}
                effectiveTo={form.effectiveTo}
                onEffectiveFromChange={(v) => patch('effectiveFrom', v)}
                onEffectiveToChange={(v) => patch('effectiveTo', v)}
                versionLabel={editing.data?.currentVersionLabel}
              />
            ) : null}

            <div className="rounded-lg border bg-muted/30 p-3">
              <p className="mb-2 text-xs font-medium">Simulate (monthly gross wage)</p>
              <div className="flex flex-wrap gap-2">
                <Input
                  type="number"
                  value={grossWage}
                  onChange={(e) => setGrossWage(e.target.value)}
                  className="h-9 max-w-[160px]"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={simulate.isPending}
                  onClick={() => void onSimulate()}
                >
                  Simulate
                </Button>
              </div>
              {simulation ? (
                <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                  <p>
                    EE {simulation.employeeContribution.toFixed(2)} · ER{' '}
                    {simulation.employerContribution.toFixed(2)} · Total{' '}
                    {simulation.totalContribution.toFixed(2)}
                  </p>
                  {simulation.tdsBreakdown ? (
                    <div className="rounded border bg-background p-2 text-[11px]">
                      <p className="font-medium text-foreground">
                        {simulation.tdsBreakdown.financialYear} ·{' '}
                        {simulation.tdsBreakdown.selectedRegime} Regime
                      </p>
                      <p>
                        Annual Gross ₹{simulation.tdsBreakdown.annualGross.toLocaleString('en-IN')}{' '}
                        · Taxable ₹
                        {simulation.tdsBreakdown.taxableAnnualIncome.toLocaleString('en-IN')} ·
                        Std Ded ₹{simulation.tdsBreakdown.standardDeduction.toLocaleString('en-IN')}
                      </p>
                      <p>
                        Tax before relief ₹
                        {simulation.tdsBreakdown.taxBeforeRebateAndRelief.toLocaleString('en-IN')} ·
                        Rebate ₹{simulation.tdsBreakdown.rebate.toLocaleString('en-IN')} ·
                        Marginal Relief ₹
                        {simulation.tdsBreakdown.marginalRelief.toLocaleString('en-IN')} · Cess ₹
                        {simulation.tdsBreakdown.cess.toLocaleString('en-IN')}
                      </p>
                      <p className="font-medium text-foreground">
                        Annual Tax ₹{simulation.tdsBreakdown.totalAnnualTax.toLocaleString('en-IN')} ·
                        Monthly TDS ₹{simulation.tdsBreakdown.monthlyTds.toLocaleString('en-IN')}
                      </p>
                    </div>
                  ) : null}
                  <p className="text-amber-800">{simulation.disclaimer || STATUTORY_DISCLAIMER}</p>
                </div>
              ) : null}
            </div>
          </div>

          <SheetFooter className="gap-2 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => void onValidate()}>
              Validate
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!editingId || publish.isPending}
              onClick={() => void onPublish()}
            >
              Publish
            </Button>
            <Button type="button" disabled={save.isPending} onClick={() => void onSave()}>
              Save
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </GlobalPayrollShell>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
