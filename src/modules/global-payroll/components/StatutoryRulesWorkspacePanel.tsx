import {
  FileEdit,
  Globe2,
  Landmark,
  Plus,
  Search,
  Sigma,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';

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
import type { SaveGlobalPayrollStatutoryRule } from '@/services/hrms/globalPayroll';

import { useWorkspaceContext } from '../context/WorkspaceContext';
import {
  useGlobalPayrollComponents,
  useGlobalPayrollCountries,
  useGlobalPayrollCountryPacks,
  useGlobalPayrollFormulas,
  useGlobalPayrollStatutoryRule,
  useGlobalPayrollStatutoryRules,
  useGlobalPayrollStatutoryRuleSummary,
  usePublishStatutoryRule,
  useSaveGlobalPayrollStatutoryRule,
  useValidateStatutoryRule,
} from '../hooks/useGlobalPayroll';
import { categoryBadgeClass } from '../utils/categoryBadge';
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
import {
  createDefaultUaeGpssaConfig,
  isGpssaRuleType,
  parseUaeGpssaRatesJson,
  serializeUaeGpssaRatesJson,
  type UaeGpssaConfig,
} from '../utils/uaeGpssaConfig';
import { PtSlabConfigurationEditor } from './PtSlabConfigurationEditor';
import { TdsSlabConfigurationEditor } from './TdsSlabConfigurationEditor';
import { UaeGpssaConfigurationEditor } from './UaeGpssaConfigurationEditor';
import { WorkspaceCategoryTabs } from './workspace/WorkspaceCategoryTabs';
import { WorkspaceModuleHeader } from './workspace/WorkspaceModuleHeader';
import { WorkspaceSummaryCards } from './workspace/WorkspaceSummaryCards';

const STATUTORY_DISCLAIMER =
  'Development template — not legally certified. Rules are unverified and must not be used for statutory filings without independent legal review.';

const RULE_TYPES = [
  'PF',
  'ESI',
  'PT',
  'TDS',
  'Contribution',
  'Tax',
  'Insurance',
  'Levy',
  'Other',
] as const;

const LINKED_COMPONENT_NOTE_PREFIX = 'linkedComponentCode:';

type FormState = {
  code: string;
  name: string;
  description: string;
  countryCode: string;
  ruleType: string;
  linkedComponentCode: string;
  effectiveFrom: string;
  effectiveTo: string;
};

function emptyForm(countryCode = 'IN'): FormState {
  return {
    code: '',
    name: '',
    description: '',
    countryCode,
    ruleType: 'PF',
    linkedComponentCode: '',
    effectiveFrom: '',
    effectiveTo: '',
  };
}

function parseLinkedComponentCode(notes?: string | null): string {
  if (!notes?.trim()) return '';
  const trimmed = notes.trim();
  if (trimmed.toLowerCase().startsWith(LINKED_COMPONENT_NOTE_PREFIX.toLowerCase())) {
    return trimmed.slice(LINKED_COMPONENT_NOTE_PREFIX.length).trim();
  }
  // Legacy: bare component code stored in notes
  if (/^[A-Z0-9_]+$/i.test(trimmed)) return trimmed.toUpperCase();
  return '';
}

function toLinkedComponentNotes(code: string): string | null {
  const value = code.trim().toUpperCase();
  return value ? `${LINKED_COMPONENT_NOTE_PREFIX}${value}` : null;
}

export function StatutoryRulesWorkspacePanel() {
  const workspace = useWorkspaceContext();
  const countryPacks = useGlobalPayrollCountryPacks();
  const [search, setSearch] = useState('');
  const [ruleTypeFilter, setRuleTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm());
  const [ptSlabs, setPtSlabs] = useState<PtSlabRow[]>(() => cloneDefaultPtSlabs());
  const [ptPreviewWage, setPtPreviewWage] = useState('80000');
  const [tdsConfig, setTdsConfig] = useState<TdsConfigDocument>(() => createDefaultTdsConfig());
  const [gpssaConfig, setGpssaConfig] = useState<UaeGpssaConfig>(() => createDefaultUaeGpssaConfig());
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedPack = countryPacks.data?.find((p) => p.id === workspace.countryPackId);
  const contextCountry = selectedPack?.countryCode;

  const listParams = useMemo(
    () => ({
      search: search.trim() || undefined,
      countryCode: contextCountry || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter,
    }),
    [search, contextCountry, statusFilter],
  );

  const summary = useGlobalPayrollStatutoryRuleSummary();
  const rules = useGlobalPayrollStatutoryRules(listParams);
  const allForTabs = useGlobalPayrollStatutoryRules({
    countryCode: contextCountry || undefined,
  });
  const formulas = useGlobalPayrollFormulas({
    countryCode: contextCountry || undefined,
  });
  const countries = useGlobalPayrollCountries();
  const components = useGlobalPayrollComponents(
    form.countryCode ? { countryCode: form.countryCode } : undefined,
  );

  const formulaByMappedCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of formulas.data ?? []) {
      const mapped = (f.mappedComponentCode ?? '').trim().toUpperCase();
      if (mapped) map.set(mapped, f.code);
    }
    return map;
  }, [formulas.data]);
  const editing = useGlobalPayrollStatutoryRule(formOpen ? editingId : null);
  const save = useSaveGlobalPayrollStatutoryRule();
  const publish = usePublishStatutoryRule();
  const validate = useValidateStatutoryRule();

  const linkedComponentOptions = useMemo(() => {
    const rows = components.data ?? [];
    return [...rows].sort((a, b) => a.code.localeCompare(b.code));
  }, [components.data]);

  const filteredRows = useMemo(() => {
    const rows = rules.data ?? [];
    if (ruleTypeFilter === 'all') return rows;
    return rows.filter(
      (row) => row.ruleType.toLowerCase() === ruleTypeFilter.toLowerCase(),
    );
  }, [rules.data, ruleTypeFilter]);

  const typeCounts = useMemo(() => {
    const rows = allForTabs.data ?? [];
    const counts: Record<string, number> = { all: rows.length };
    for (const type of RULE_TYPES) {
      counts[type] = rows.filter(
        (row) => row.ruleType.toLowerCase() === type.toLowerCase(),
      ).length;
    }
    return counts;
  }, [allForTabs.data]);

  const categoryTabs = useMemo(
    () => [
      { key: 'all', label: 'All', count: typeCounts.all ?? 0 },
      ...RULE_TYPES.map((type) => ({
        key: type,
        label: type,
        count: typeCounts[type] ?? 0,
      })),
    ],
    [typeCounts],
  );

  const summaryItems = useMemo(
    () => [
      {
        key: 'total',
        label: 'Total Rules',
        value: summary.isLoading ? '…' : (summary.data?.totalRules ?? typeCounts.all ?? 0),
        tone: 'primary' as const,
        icon: Landmark,
      },
      {
        key: 'draft',
        label: 'Draft',
        value: summary.isLoading ? '…' : (summary.data?.draftRules ?? 0),
        tone: 'warning' as const,
        icon: FileEdit,
      },
      {
        key: 'published',
        label: 'Published',
        value: summary.isLoading ? '…' : (summary.data?.publishedRules ?? 0),
        tone: 'success' as const,
        icon: Landmark,
      },
      {
        key: 'countries',
        label: 'Countries',
        value: summary.isLoading ? '…' : (summary.data?.countryCount ?? 0),
        tone: 'primary' as const,
        icon: Globe2,
      },
    ],
    [summary.data, summary.isLoading, typeCounts],
  );

  useEffect(() => {
    if (!formOpen) return;
    if (!editingId) {
      setForm(emptyForm(contextCountry || 'IN'));
      setPtSlabs(cloneDefaultPtSlabs());
      setTdsConfig(createDefaultTdsConfig());
      setGpssaConfig(createDefaultUaeGpssaConfig());
      setError(null);
      return;
    }
    const detail = editing.data;
    if (!detail) return;
    setForm({
      code: detail.code,
      name: detail.name,
      description: detail.description ?? '',
      countryCode: detail.countryCode,
      ruleType: detail.ruleType,
      linkedComponentCode: parseLinkedComponentCode(detail.currentVersion?.notes),
      effectiveFrom: detail.currentVersion?.effectiveFrom?.slice(0, 10) ?? '',
      effectiveTo: detail.currentVersion?.effectiveTo?.slice(0, 10) ?? '',
    });
    if (isPtRuleType(detail.ruleType, detail.code)) {
      const parsed = parsePtSlabsJson(detail.currentVersion?.slabsJson);
      setPtSlabs(parsed.length > 0 ? parsed : cloneDefaultPtSlabs());
    }
    if (isTdsRuleType(detail.ruleType, detail.code)) {
      setTdsConfig(parseTdsConfigJson(detail.currentVersion?.slabsJson));
    }
    if (isGpssaRuleType(detail.ruleType, detail.code)) {
      setGpssaConfig(parseUaeGpssaRatesJson(detail.currentVersion?.ratesJson));
    }
    setError(null);
  }, [formOpen, editingId, editing.data, contextCountry]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const isPtRule = isPtRuleType(form.ruleType, form.code);
  const isTdsRule = isTdsRuleType(form.ruleType, form.code);
  const isGpssaRule = isGpssaRuleType(form.ruleType, form.code);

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
        : isGpssaRule
          ? serializeUaeGpssaRatesJson(gpssaConfig)
          : (existing?.ratesJson ?? null);

    const activeGpssaScheme = isGpssaRule ? gpssaConfig.schemes[gpssaConfig.activeScheme] : null;

    return {
      id: editingId,
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      countryCode: form.countryCode,
      ruleType: form.ruleType,
      status: editingId ? editing.data?.status || 'Draft' : 'Draft',
      // Preserve version calculation fields not shown on the simplified form (or sync from GPSSA active scheme).
      employeeRate: isGpssaRule ? (activeGpssaScheme?.employeeRate ?? null) : (existing?.employeeRate ?? null),
      employerRate: isGpssaRule ? (activeGpssaScheme?.employerRate ?? null) : (existing?.employerRate ?? null),
      wageCeiling: isGpssaRule ? (activeGpssaScheme?.maxContributionSalary ?? null) : (existing?.wageCeiling ?? null),
      contributionCeiling: existing?.contributionCeiling ?? null,
      ratesJson,
      slabsJson,
      effectiveFrom: form.effectiveFrom || existing?.effectiveFrom?.slice(0, 10) || null,
      effectiveTo: form.effectiveTo || existing?.effectiveTo?.slice(0, 10) || null,
      notes: toLinkedComponentNotes(form.linkedComponentCode),
    };
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm(contextCountry || 'IN'));
    setPtSlabs(cloneDefaultPtSlabs());
    setTdsConfig(createDefaultTdsConfig());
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
    const existing = editing.data?.currentVersion;
    const payload = buildPayload();
    try {
      const result = await validate.mutateAsync({
        id: editingId,
        countryCode: form.countryCode,
        ruleType: form.ruleType,
        employeeRate: existing?.employeeRate ?? null,
        employerRate: existing?.employerRate ?? null,
        wageCeiling: existing?.wageCeiling ?? null,
        contributionCeiling: existing?.contributionCeiling ?? null,
        ratesJson: payload.ratesJson ?? null,
        slabsJson: payload.slabsJson ?? null,
        effectiveFrom: payload.effectiveFrom ?? null,
        effectiveTo: payload.effectiveTo ?? null,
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

  return (
    <div className="flex h-full min-h-[420px] flex-col gap-3">
      <WorkspaceModuleHeader
        title="Statutory Rules"
        description={
          contextCountry
            ? `Country statutory contribution and levy templates · filtered to ${contextCountry}. Not for certified filings.`
            : 'Country statutory contribution and levy templates with versioning. Not for certified filings.'
        }
        icon={<Landmark className="h-4 w-4" />}
        actions={
          <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
            Template
          </Badge>
        }
      />

      <WorkspaceSummaryCards items={summaryItems} className="xl:grid-cols-4" />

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

      <WorkspaceCategoryTabs
        tabs={categoryTabs}
        value={ruleTypeFilter}
        onChange={setRuleTypeFilter}
      />

      <div className="min-h-0 flex-1 overflow-hidden rounded-xl border bg-card">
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
          <Button
            type="button"
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={openCreate}
          >
            <Plus className="mr-1.5 size-3.5" />
            Add rule
          </Button>
        </div>

        <div className="max-h-[min(560px,55vh)] overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rule</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Formula</TableHead>
                <TableHead>Rates</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rules.isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    Loading statutory rules…
                  </TableCell>
                </TableRow>
              ) : rules.isError || summary.isError ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center">
                    <p className="text-sm font-medium text-destructive">Could not load statutory rules</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {getErrorMessage(rules.error || summary.error) ||
                        'API request failed. Confirm Hrms.Api is running on port 5112, then retry.'}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mt-3"
                      onClick={() => {
                        void rules.refetch();
                        void summary.refetch();
                      }}
                    >
                      Retry
                    </Button>
                  </TableCell>
                </TableRow>
              ) : filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    No statutory rules found for this context.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((row) => {
                  const linkedFormula = formulaByMappedCode.get(row.code.toUpperCase());
                  return (
                  <TableRow key={row.id} className="cursor-pointer" onClick={() => openEdit(row.id)}>
                    <TableCell>
                      <p className="font-medium">{row.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.code} · {row.currentVersionLabel}
                      </p>
                    </TableCell>
                    <TableCell>
                      {countryFlagEmoji(row.countryCode)} {row.countryCode}
                    </TableCell>
                    <TableCell>
                      <span className={categoryBadgeClass(row.ruleType)}>{row.ruleType}</span>
                    </TableCell>
                    <TableCell>
                      {linkedFormula ? (
                        <button
                          type="button"
                          className="font-mono text-xs text-primary hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            workspace.openFormulaBuilderForStatutoryRule(row.code);
                          }}
                        >
                          {linkedFormula}
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">Not set</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      EE {row.employeeRate ?? '—'}% / ER {row.employerRate ?? '—'}%
                    </TableCell>
                    <TableCell>
                      <StatusBadge label={row.status} tone={templateStatusTone(row.status)} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatShortDate(row.lastUpdated)}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(row.id)}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => workspace.openFormulaBuilderForStatutoryRule(row.code)}
                        >
                          <Sigma className="mr-1 size-3.5" />
                          {linkedFormula ? 'Edit formula' : 'Create formula'}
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
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Sheet open={formOpen} onOpenChange={setFormOpen}>
        <SheetContent
          className={`flex w-full flex-col gap-0 overflow-y-auto ${
            isTdsRule || isPtRule ? 'sm:max-w-3xl' : 'sm:max-w-md'
          }`}
        >
          <SheetHeader>
            <SheetTitle>{editingId ? 'Edit statutory rule' : 'Add statutory rule'}</SheetTitle>
            <SheetDescription>
              Link a statutory rule to a global component. Rates and simulation stay on the
              published rule workflow. {STATUTORY_DISCLAIMER}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-4 px-6 py-5">
            {error ? (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
                {error}
              </p>
            ) : null}
            {message ? (
              <p className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
                {message}
              </p>
            ) : null}

            <Field label="Code">
              <Input
                value={form.code}
                onChange={(e) => patch('code', e.target.value)}
                placeholder="PF-IN"
                disabled={Boolean(editingId)}
              />
            </Field>
            <Field label="Name">
              <Input
                value={form.name}
                onChange={(e) => patch('name', e.target.value)}
                placeholder="Employee PF"
              />
            </Field>
            <Field label="Country">
              <Select
                value={form.countryCode}
                onValueChange={(v) => {
                  patch('countryCode', v);
                  patch('linkedComponentCode', '');
                }}
              >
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
            <Field label="Rule Type">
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
            <Field label="Linked Global Component">
              <Select
                value={form.linkedComponentCode || undefined}
                onValueChange={(v) => patch('linkedComponentCode', v)}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      linkedComponentOptions.length === 0
                        ? 'No components for this country'
                        : 'Select component'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {linkedComponentOptions.map((component) => (
                    <SelectItem key={component.id} value={component.code}>
                      {component.code} — {component.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Description (optional)">
              <Input
                value={form.description}
                onChange={(e) => patch('description', e.target.value)}
                placeholder="Optional description"
              />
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

            {isGpssaRule ? (
              <UaeGpssaConfigurationEditor
                value={gpssaConfig}
                onChange={setGpssaConfig}
              />
            ) : null}
          </div>

          <SheetFooter className="gap-2 border-t px-6 py-4 sm:justify-end">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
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
            <Button
              type="button"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={save.isPending}
              onClick={() => void onSave()}
            >
              {save.isPending ? 'Saving…' : editingId ? 'Save changes' : 'Create rule'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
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
