import { CheckCircle2, FileEdit, Layers, Plus, Search, Trash2 } from 'lucide-react';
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
  GlobalPayrollSalaryStructureSimulation,
  SaveGlobalPayrollSalaryStructure,
  SaveSalaryStructureLine,
} from '@/services/hrms/globalPayroll';

import { GlobalPayrollShell } from '../components/GlobalPayrollShell';
import {
  useGlobalPayrollCountries,
  useGlobalPayrollSalaryStructure,
  useGlobalPayrollSalaryStructures,
  useGlobalPayrollSalaryStructureSummary,
  usePublishSalaryStructure,
  useSaveGlobalPayrollSalaryStructure,
  useSimulateSalaryStructure,
} from '../hooks/useGlobalPayroll';
import { countryFlagEmoji, formatShortDate, templateStatusTone } from '../utils/status';

const LINE_TYPES = ['Fixed', 'Percent', 'Formula'] as const;

type LineForm = {
  componentCode: string;
  componentName: string;
  lineType: string;
  formulaReference: string;
  fixedAmount: string;
  percentOfBase: string;
  percentBase: string;
  sortOrder: string;
};

type FormState = {
  code: string;
  name: string;
  description: string;
  countryCode: string;
  employeeCategory: string;
  salaryBasis: string;
  effectiveFrom: string;
  effectiveTo: string;
  notes: string;
  lines: LineForm[];
};

const EMPTY_LINE: LineForm = {
  componentCode: '',
  componentName: '',
  lineType: 'Fixed',
  formulaReference: '',
  fixedAmount: '',
  percentOfBase: '',
  percentBase: 'Basic',
  sortOrder: '0',
};

const EMPTY_FORM: FormState = {
  code: '',
  name: '',
  description: '',
  countryCode: 'IN',
  employeeCategory: '',
  salaryBasis: 'Monthly',
  effectiveFrom: '',
  effectiveTo: '',
  notes: '',
  lines: [{ ...EMPTY_LINE }],
};

function toNum(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function toLines(lines: LineForm[]): SaveSalaryStructureLine[] {
  return lines
    .filter((l) => l.componentCode.trim())
    .map((l, index) => ({
      componentCode: l.componentCode.trim(),
      componentName: l.componentName.trim() || null,
      lineType: l.lineType,
      formulaReference: l.formulaReference.trim() || null,
      fixedAmount: toNum(l.fixedAmount),
      percentOfBase: toNum(l.percentOfBase),
      percentBase: l.percentBase.trim() || null,
      sortOrder: toNum(l.sortOrder) ?? index,
    }));
}

export default function GlobalPayrollSalaryStructuresPage() {
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [grossSalary, setGrossSalary] = useState('100000');
  const [simulation, setSimulation] = useState<GlobalPayrollSalaryStructureSimulation | null>(null);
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

  const summary = useGlobalPayrollSalaryStructureSummary();
  const structures = useGlobalPayrollSalaryStructures(listParams);
  const countries = useGlobalPayrollCountries();
  const editing = useGlobalPayrollSalaryStructure(formOpen ? editingId : null);
  const save = useSaveGlobalPayrollSalaryStructure();
  const publish = usePublishSalaryStructure();
  const simulate = useSimulateSalaryStructure();

  useEffect(() => {
    if (!formOpen) return;
    if (!editingId) {
      setForm(EMPTY_FORM);
      setSimulation(null);
      setError(null);
      return;
    }
    const detail = editing.data;
    if (!detail) return;
    const v = detail.currentVersion;
    setForm({
      code: detail.code,
      name: detail.name,
      description: detail.description ?? '',
      countryCode: detail.countryCode,
      employeeCategory: detail.employeeCategory ?? '',
      salaryBasis: detail.salaryBasis ?? 'Monthly',
      effectiveFrom: v?.effectiveFrom?.slice(0, 10) ?? '',
      effectiveTo: v?.effectiveTo?.slice(0, 10) ?? '',
      notes: v?.notes ?? '',
      lines:
        (v?.lines ?? []).length > 0
          ? (v?.lines ?? []).map((l) => ({
              componentCode: l.componentCode,
              componentName: l.componentName ?? '',
              lineType: l.lineType,
              formulaReference: l.formulaReference ?? '',
              fixedAmount: l.fixedAmount != null ? String(l.fixedAmount) : '',
              percentOfBase: l.percentOfBase != null ? String(l.percentOfBase) : '',
              percentBase: l.percentBase ?? '',
              sortOrder: String(l.sortOrder),
            }))
          : [{ ...EMPTY_LINE }],
    });
    setSimulation(null);
    setError(null);
  }, [formOpen, editingId, editing.data]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function patchLine(index: number, key: keyof LineForm, value: string) {
    setForm((prev) => ({
      ...prev,
      lines: prev.lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)),
    }));
  }

  function buildPayload(): SaveGlobalPayrollSalaryStructure {
    return {
      id: editingId,
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim() || null,
      countryCode: form.countryCode,
      employeeCategory: form.employeeCategory.trim() || null,
      salaryBasis: form.salaryBasis.trim() || null,
      effectiveFrom: form.effectiveFrom || null,
      effectiveTo: form.effectiveTo || null,
      notes: form.notes.trim() || null,
      lines: toLines(form.lines),
    };
  }

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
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
    if (!form.code.trim() || !form.name.trim()) {
      setError('Code and name are required.');
      return;
    }
    try {
      const saved = await save.mutateAsync(buildPayload());
      setMessage(`Saved ${saved.name}.`);
      setEditingId(saved.id);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onPublish(id?: string) {
    setError(null);
    setMessage(null);
    try {
      let targetId = id ?? editingId;
      // Drawer publish: accept current form changes, then publish.
      if (!id && formOpen) {
        if (!form.code.trim() || !form.name.trim()) {
          setError('Code and name are required.');
          return;
        }
        const saved = await save.mutateAsync(buildPayload());
        targetId = saved.id;
        setEditingId(saved.id);
      }
      if (!targetId) {
        setError('Save the structure before publishing.');
        return;
      }
      await publish.mutateAsync(targetId);
      setMessage('Salary structure published.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onSimulate() {
    setError(null);
    const gross = Number(grossSalary);
    if (!Number.isFinite(gross) || gross < 0) {
      setError('Enter a valid gross salary.');
      return;
    }
    try {
      const result = await simulate.mutateAsync({
        id: editingId,
        grossSalary: gross,
        lines: toLines(form.lines),
      });
      setSimulation(result);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const summaryValue = (n: number | undefined) => (summary.isLoading ? '…' : String(n ?? 0));

  return (
    <GlobalPayrollShell
      title="Salary Structures"
      description="Gross salary splits with fixed, percent and formula lines for employee categories."
      actions={
        <Badge variant="secondary" className="bg-primary/12 text-primary">
          Global Payroll
        </Badge>
      }
    >
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total Structures"
          value={summaryValue(summary.data?.totalStructures)}
          tone="primary"
          icon={Layers}
          className="px-3.5 py-2.5"
        />
        <MetricCard
          label="Draft"
          value={summaryValue(summary.data?.draftStructures)}
          tone="warning"
          icon={FileEdit}
          className="px-3.5 py-2.5"
        />
        <MetricCard
          label="Published"
          value={summaryValue(summary.data?.publishedStructures)}
          tone="success"
          icon={CheckCircle2}
          className="px-3.5 py-2.5"
        />
        <MetricCard
          label="Active"
          value={summaryValue(summary.data?.activeStructures)}
          tone="neutral"
          icon={CheckCircle2}
          className="px-3.5 py-2.5"
        />
      </div>

      {message ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">
          {message}
        </p>
      ) : null}
      {(summary.isError || structures.isError || error) && (
        <p className="rounded-lg border border-red-400/70 bg-red-950 px-3 py-2 text-sm font-medium text-red-50">
          {error ||
            (summary.isError ? getErrorMessage(summary.error) : getErrorMessage(structures.error))}
        </p>
      )}

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search structures…"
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
            Add structure
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Structure</TableHead>
              <TableHead>Country</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Lines</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {structures.isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  Loading salary structures…
                </TableCell>
              </TableRow>
            ) : (structures.data ?? []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                  No salary structures found.
                </TableCell>
              </TableRow>
            ) : (
              (structures.data ?? []).map((row) => (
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
                  <TableCell className="text-sm">
                    {row.employeeCategory || '—'}
                    <span className="text-xs text-muted-foreground">
                      {' '}
                      · {row.salaryBasis || '—'}
                    </span>
                  </TableCell>
                  <TableCell>{row.lineCount}</TableCell>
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
        <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>{editingId ? 'Edit salary structure' : 'Add salary structure'}</SheetTitle>
            <SheetDescription>
              Define component lines as fixed amounts, percent of base, or formula references.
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
              <Field label="Employee category">
                <Input
                  value={form.employeeCategory}
                  onChange={(e) => patch('employeeCategory', e.target.value)}
                />
              </Field>
              <Field label="Salary basis">
                <Input
                  value={form.salaryBasis}
                  onChange={(e) => patch('salaryBasis', e.target.value)}
                />
              </Field>
              <Field label="Effective from">
                <Input
                  type="date"
                  value={form.effectiveFrom}
                  onChange={(e) => patch('effectiveFrom', e.target.value)}
                />
              </Field>
            </div>

            <div className="space-y-2 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Lines</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    patch('lines', [
                      ...form.lines,
                      { ...EMPTY_LINE, sortOrder: String(form.lines.length) },
                    ])
                  }
                >
                  <Plus className="mr-1 size-3.5" />
                  Add line
                </Button>
              </div>
              {form.lines.map((line, index) => (
                <div
                  key={index}
                  className="grid gap-2 rounded-md border bg-muted/20 p-2 sm:grid-cols-6"
                >
                  <Input
                    placeholder="Code"
                    value={line.componentCode}
                    onChange={(e) => patchLine(index, 'componentCode', e.target.value)}
                    className="h-8 sm:col-span-2"
                  />
                  <Select
                    value={line.lineType}
                    onValueChange={(v) => patchLine(index, 'lineType', v)}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LINE_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder={line.lineType === 'Percent' ? '% of base' : 'Amount / formula'}
                    value={
                      line.lineType === 'Percent'
                        ? line.percentOfBase
                        : line.lineType === 'Formula'
                          ? line.formulaReference
                          : line.fixedAmount
                    }
                    onChange={(e) => {
                      if (line.lineType === 'Percent') patchLine(index, 'percentOfBase', e.target.value);
                      else if (line.lineType === 'Formula')
                        patchLine(index, 'formulaReference', e.target.value);
                      else patchLine(index, 'fixedAmount', e.target.value);
                    }}
                    className="h-8"
                  />
                  <Input
                    placeholder="Sort"
                    value={line.sortOrder}
                    onChange={(e) => patchLine(index, 'sortOrder', e.target.value)}
                    className="h-8"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8"
                    disabled={form.lines.length <= 1}
                    onClick={() =>
                      patch(
                        'lines',
                        form.lines.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="rounded-lg border bg-muted/30 p-3">
              <p className="mb-2 text-xs font-medium">Simulate (gross salary)</p>
              <div className="flex flex-wrap gap-2">
                <Input
                  type="number"
                  value={grossSalary}
                  onChange={(e) => setGrossSalary(e.target.value)}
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
                    Computed {simulation.computedGross.toFixed(2)} · Fixed{' '}
                    {simulation.totalFixed.toFixed(2)} · Percent {simulation.totalPercent.toFixed(2)}
                  </p>
                  <ul className="list-inside list-disc">
                    {simulation.lines.map((l) => (
                      <li key={`${l.componentCode}-${l.lineType}`}>
                        {l.componentCode}: {l.amount.toFixed(2)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>

          <SheetFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={!editingId || publish.isPending}
              onClick={() => void onPublish()}
            >
              Publish
            </Button>
            <Button type="button" disabled={save.isPending} onClick={() => void onSave()}>
              {save.isPending ? 'Saving…' : 'Save Changes'}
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
