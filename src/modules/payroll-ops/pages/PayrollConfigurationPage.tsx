import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, Coins, Info, MinusCircle, Pencil, Plus, PlusCircle, Search, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { MetricCard } from '@/components/common/MetricCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type PayrollComponentRow,
  type PayslipIdentityField,
  type PayslipSectionFlags,
  type PayslipTemplate,
  type PayslipTemplateCard,
  type SavePayrollComponent,
  type SavePayslipTemplate,
  type SaveStatutorySetup,
  type StatutorySetupRow,
} from '@/services/hrms/payrollSetup';
import { http } from '@/services/hrms/client';
import { notify } from '@/services/notification/toast.service';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import {
  CompanyPayslip,
  DEFAULT_PAYSLIP_SECTIONS,
  isProfessionalLayout,
} from '../components/PayslipPreview';
import { EmployeeCategoryPicker } from '../components/EmployeeCategoryPicker';
import {
  blankStatutoryForm,
  StatutoryRuleDrawer,
  toStatutoryForm,
  type StatutoryForm,
} from '../components/StatutoryRuleDrawer';
import { usePayrollAccess } from '../hooks/usePayrollOps';
import {
  categoryLabel,
  categoryOptions,
  countsInGross,
  formulaLabel,
  formulaTypeBadge,
  isAllEmployeeCategories,
  isEarningType,
  payslipLookError,
  ptScheduleLabel,
  rateLabel,
  wageBaseLabel,
  wageCeilingLabel,
} from '../utils/payrollConfiguration';

const PAGE_SIZE = 10;
const RULE_TYPES = ['PF', 'ESI', 'PT', 'TDS', 'LWF'] as const;

function blankComponent(): SavePayrollComponent {
  return {
    code: '',
    name: '',
    componentType: 'Earning',
    formulaType: 'FixedAmount',
    percentage: null,
    percentageOf: 'MASTER',
    defaultAmount: null,
    capAmount: null,
    isTaxable: true,
    isPfEligible: false,
    isEsiEligible: false,
    isPtEligible: false,
    isLwfEligible: false,
    isProratable: true,
    isActive: true,
    displayOrder: 10,
    includeInGross: true,
    applicability: 'All',
    targetIds: [],
    categoryKeys: [],
  };
}

function toSave(row: PayrollComponentRow, patch: Partial<SavePayrollComponent> = {}): SavePayrollComponent {
  return {
    code: row.code,
    name: row.name,
    componentType: row.componentType,
    formulaType: row.formulaType,
    percentage: row.percentage ?? null,
    percentageOf: row.percentageOf ?? null,
    defaultAmount: row.defaultAmount ?? null,
    capAmount: row.capAmount ?? null,
    isTaxable: row.isTaxable,
    isPfEligible: row.isPfEligible,
    isEsiEligible: row.isEsiEligible,
    isPtEligible: row.isPtEligible ?? false,
    isLwfEligible: row.isLwfEligible ?? false,
    isProratable: row.isProratable,
    isActive: row.isActive,
    displayOrder: row.displayOrder,
    includeInGross: isEarningType(row.componentType) ? row.includeInGross : false,
    applicability: row.applicability || 'All',
    targetIds: row.targetIds ?? [],
    categoryKeys: row.categoryKeys ?? [],
    ...patch,
  };
}

function toRule(row: StatutorySetupRow, patch: Partial<SaveStatutorySetup> = {}): SaveStatutorySetup {
  const form = toStatutoryForm(row);
  const { percent: _p, employerPercent: _e, id: _id, ...dto } = form;
  return { ...dto, ...patch };
}

export default function PayrollConfigurationPage() {
  const access = usePayrollAccess();
  const canWrite = Boolean(access.data?.canCreate || access.data?.canProcess);
  const queryClient = useQueryClient();
  const components = useQuery({ queryKey: payrollSetupKeys.components, queryFn: payrollSetupApi.components });
  const rules = useQuery({ queryKey: payrollSetupKeys.statutory, queryFn: payrollSetupApi.statutoryRules });
  const template = useQuery({ queryKey: payrollSetupKeys.template, queryFn: payrollSetupApi.payslipTemplate });
  const templates = useQuery({
    queryKey: payrollSetupKeys.templates,
    queryFn: payrollSetupApi.payslipTemplates,
  });
  const rows = components.data ?? [];
  const earningCount = rows.filter((row) => countsInGross(row.componentType) && row.isActive).length;
  const deductionCount = rows.filter((row) => row.componentType === 'Deduction' && row.isActive).length;
  const inactiveCount = rows.filter((row) => !row.isActive).length;

  const saveComponent = useMutation({
    mutationFn: (body: SavePayrollComponent & { id?: string }) => {
      const { id, ...dto } = body;
      return id ? payrollSetupApi.updateComponent(id, dto) : payrollSetupApi.createComponent(dto);
    },
    onSuccess: async () => {
      notify.success('Salary component saved');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.components });
    },
    onError: (error) => notify.error(error, 'Could not save component'),
  });

  const saveRule = useMutation({
    mutationFn: (body: SaveStatutorySetup & { id?: string }) => {
      const { id, ...dto } = body;
      return id ? payrollSetupApi.updateStatutoryRule(id, dto) : payrollSetupApi.createStatutoryRule(dto);
    },
    onSuccess: async () => {
      notify.success('Statutory rule saved');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.statutory });
    },
    onError: (error) => notify.error(error, 'Could not save rule'),
  });

  return (
    <PayrollOpsShell
      title="Payroll Configuration"
      description="Manage salary components, statutory rules and payslip settings."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Kpi tone="green" icon={<PlusCircle className="size-5" />} label="Earning Components" hint="Active earnings" value={earningCount} />
        <Kpi tone="rose" icon={<MinusCircle className="size-5" />} label="Deduction Components" hint="Active deductions" value={deductionCount} />
        <Kpi tone="violet" icon={<MinusCircle className="size-5" />} label="Inactive Components" hint="Turned off" value={inactiveCount} />
      </div>

      <Tabs defaultValue="components" className="gap-4">
        <TabsList variant="soft">
          <TabsTrigger value="components">Salary Components</TabsTrigger>
          <TabsTrigger value="rules">Statutory Rules</TabsTrigger>
          <TabsTrigger value="look">Payslip Look</TabsTrigger>
        </TabsList>
        <TabsContent value="components">
          {components.isLoading ? (
            <LoadingState />
          ) : components.isError ? (
            <EmptyState title="Could not load components" description={getErrorMessage(components.error)} />
          ) : (
            <ComponentTab
              rows={rows}
              canWrite={canWrite}
              pending={saveComponent.isPending}
              onSave={(body) => saveComponent.mutate(body)}
            />
          )}
        </TabsContent>
        <TabsContent value="rules">
          {rules.isLoading ? (
            <LoadingState />
          ) : rules.isError ? (
            <EmptyState title="Could not load statutory rules" description={getErrorMessage(rules.error)} />
          ) : (
            <RuleTab
              rows={rules.data ?? []}
              canWrite={canWrite}
              pending={saveRule.isPending}
              onSave={(body) => saveRule.mutate(body)}
            />
          )}
        </TabsContent>
        <TabsContent value="look">
          {template.isLoading || templates.isLoading ? (
            <LoadingState />
          ) : template.isError || templates.isError ? (
            <EmptyState
              title="Could not load payslip look"
              description={getErrorMessage(template.error ?? templates.error)}
            />
          ) : template.data ? (
            <LookTab
              canWrite={canWrite}
              initial={template.data}
              cards={templates.data ?? []}
              components={components.data ?? []}
            />
          ) : null}
        </TabsContent>
      </Tabs>
    </PayrollOpsShell>
  );
}

function Kpi({
  tone,
  icon,
  label,
  hint,
  value,
}: {
  tone: 'green' | 'rose' | 'violet';
  icon: ReactNode;
  label: string;
  hint: string;
  value: number;
}) {
  return (
    <MetricCard
      label={label}
      value={String(value)}
      hint={hint}
      tone={tone}
      icon={icon}
    />
  );
}

function ComponentTab({
  rows,
  canWrite,
  pending,
  onSave,
}: {
  rows: PayrollComponentRow[];
  canWrite: boolean;
  pending: boolean;
  onSave: (body: SavePayrollComponent & { id?: string }) => void;
}) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [form, setForm] = useState<(SavePayrollComponent & { id?: string }) | null>(null);
  const [confirmOff, setConfirmOff] = useState<PayrollComponentRow | null>(null);
  const lookups = useQuery({
    queryKey: payrollSetupKeys.lookups,
    queryFn: payrollSetupApi.lookups,
  });
  const categoryCatalog = categoryOptions(lookups.data?.employeeCategories);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesTerm = !term || row.code.toLowerCase().includes(term) || row.name.toLowerCase().includes(term);
      const matchesType = type === 'all' || row.componentType === type;
      const matchesStatus = status === 'all' || (status === 'active' ? row.isActive : !row.isActive);
      return matchesTerm && matchesType && matchesStatus;
    });
  }, [rows, search, type, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const allVisibleSelected = visible.length > 0 && visible.every((row) => selected.includes(row.id));

  function patch(row: PayrollComponentRow, change: Partial<SavePayrollComponent>) {
    onSave({ ...toSave(row, change), id: row.id });
  }

  function applySelected(isActive: boolean) {
    const targets = rows.filter((row) => selected.includes(row.id) && row.isActive !== isActive);
    targets.forEach((row) => patch(row, { isActive }));
    setSelected([]);
  }

  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <h2 className="text-lg font-semibold">Salary Components</h2>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" disabled={!canWrite || selected.length === 0}>
                Bulk Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => applySelected(true)}>Activate selected</DropdownMenuItem>
              <DropdownMenuItem onClick={() => applySelected(false)}>Deactivate selected</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button type="button" disabled={!canWrite} onClick={() => setForm(blankComponent())}>
            <Plus /> New Component
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 p-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search components..."
            className="pl-9"
          />
        </div>
        <Select value={type} onValueChange={(value) => { setType(value); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="Earning">Earning</SelectItem>
            <SelectItem value="Deduction">Deduction</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2">
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={(checked) => {
                    const ids = visible.map((row) => row.id);
                    setSelected((currentIds) =>
                      checked ? [...new Set([...currentIds, ...ids])] : currentIds.filter((id) => !ids.includes(id)),
                    );
                  }}
                  aria-label="Select visible components"
                />
              </th>
              <th className="px-3 py-2 font-medium">#</th>
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">Component Name</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Formula / Value</th>
              <th className="px-3 py-2 font-medium">Prorate</th>
              <th className="px-3 py-2 font-medium">PF eligible</th>
              <th className="px-3 py-2 font-medium">Include in Gross</th>
              <th className="px-3 py-2 font-medium">Applicable Categories</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={row.id} className="border-b last:border-0">
                <td className="px-3 py-3">
                  <Checkbox
                    checked={selected.includes(row.id)}
                    onCheckedChange={(checked) =>
                      setSelected((currentIds) =>
                        checked ? [...currentIds, row.id] : currentIds.filter((id) => id !== row.id),
                      )
                    }
                    aria-label={`Select ${row.code}`}
                  />
                </td>
                <td className="px-3 py-3">{(current - 1) * PAGE_SIZE + index + 1}</td>
                <td className="px-3 py-3 font-medium">{row.code}</td>
                <td className="px-3 py-3">{row.name}</td>
                <td className="px-3 py-3">
                  <span className={row.componentType === 'Deduction' ? 'text-rose-600' : 'text-emerald-700'}>
                    {row.componentType}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-col gap-1.5">
                    <span>{formulaLabel(row)}</span>
                    <span className="w-fit cursor-default rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary">
                      {formulaTypeBadge(row.formulaType)}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <Switch
                    checked={row.isProratable}
                    disabled={!canWrite || pending}
                    onCheckedChange={(checked) => patch(row, { isProratable: checked })}
                    aria-label={`Prorate ${row.code}`}
                  />
                </td>
                <td className="px-3 py-3">
                  {isEarningType(row.componentType) ? (
                    <Switch
                      checked={row.isPfEligible}
                      disabled={!canWrite || pending}
                      onCheckedChange={(checked) => patch(row, { isPfEligible: checked })}
                      aria-label={`${row.code} PF eligible`}
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">Not applicable</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  {isEarningType(row.componentType) ? (
                    <Switch
                      checked={row.includeInGross}
                      disabled={!canWrite || pending}
                      onCheckedChange={(checked) => patch(row, { includeInGross: checked })}
                      aria-label={`${row.code} include in gross`}
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">Not applicable</span>
                  )}
                </td>
                <td className="px-3 py-3 text-muted-foreground">
                  {categoryLabel(row.categoryKeys, categoryCatalog)}
                </td>
                <td className="px-3 py-3">
                  <StatusBadge label={row.isActive ? 'Active' : 'Inactive'} tone={row.isActive ? 'success' : 'neutral'} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex gap-1">
                    <Button type="button" size="icon" variant="ghost" disabled={!canWrite} aria-label={`Edit ${row.code}`} onClick={() => setForm({ ...toSave(row), id: row.id })}>
                      <Pencil />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" disabled={!canWrite || !row.isActive} aria-label={`Deactivate ${row.code}`} onClick={() => setConfirmOff(row)}>
                      <Trash2 />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={12} className="px-3 py-8 text-center text-muted-foreground">No components match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={current} pages={pages} total={filtered.length} onPage={setPage} />
      <ComponentSheet
        form={form}
        pending={pending}
        onChange={setForm}
        onClose={() => setForm(null)}
        onSave={() => {
          if (!form) return;
          if (form.applicability !== 'All' && form.targetIds.length === 0) {
            notify.warning('Select at least one applicability target');
            return;
          }
          if (!isEarningType(form.componentType) && form.includeInGross) {
            notify.warning('Deductions are excluded from gross');
            return;
          }
          onSave({
            ...form,
            categoryKeys: isAllEmployeeCategories(form.categoryKeys, categoryCatalog.length)
              ? []
              : form.categoryKeys,
          });
          setForm(null);
        }}
      />
      <CompactFormSheet
        open={confirmOff != null}
        onOpenChange={(open) => !open && setConfirmOff(null)}
        title={`Deactivate ${confirmOff?.code ?? ''}?`}
        width="md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setConfirmOff(null)}>Cancel</Button>
            <Button
              type="button"
              onClick={() => {
                if (confirmOff) patch(confirmOff, { isActive: false });
                setConfirmOff(null);
              }}
            >
              Deactivate
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          The component stays on past payslips. The next payroll run skips it. This does not delete the row.
        </p>
      </CompactFormSheet>
    </section>
  );
}

const APPLICABILITY = [
  { value: 'All', label: 'No additional limit' },
  { value: 'Employees', label: 'Selected employees' },
  { value: 'Departments', label: 'Departments' },
  { value: 'Structures', label: 'Salary structures' },
  { value: 'Groups', label: 'Employee groups' },
] as const;

const FORMULA_BASES = [
  { value: 'MASTER', label: 'Master Salary' },
  { value: 'BASIC', label: 'Basic' },
  { value: 'GROSS', label: 'Gross' },
] as const;

function ComponentSheet({
  form,
  pending,
  onChange,
  onClose,
  onSave,
}: {
  form: (SavePayrollComponent & { id?: string }) | null;
  pending: boolean;
  onChange: (form: SavePayrollComponent & { id?: string }) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const queryClient = useQueryClient();
  const formRef = useRef(form);
  formRef.current = form;
  const lookups = useQuery({
    queryKey: payrollSetupKeys.lookups,
    queryFn: payrollSetupApi.lookups,
    enabled: form != null,
  });
  const groups = useQuery({
    queryKey: payrollSetupKeys.groups,
    queryFn: payrollSetupApi.employeeGroups,
    enabled: form != null && form.applicability === 'Groups',
  });
  const [targetSearch, setTargetSearch] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupEmployees, setGroupEmployees] = useState<string[]>([]);
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [groupPickOpen, setGroupPickOpen] = useState(false);
  const employeeCategories = categoryOptions(lookups.data?.employeeCategories);
  const createGroup = useMutation({
    mutationFn: payrollSetupApi.createEmployeeGroup,
    onSuccess: async (created) => {
      notify.success('Employee group saved');
      setGroupName('');
      setGroupEmployees([]);
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.groups });
      const current = formRef.current;
      if (current) onChange({ ...current, targetIds: [...new Set([...current.targetIds, created.id])] });
    },
    onError: (error) => notify.error(error, 'Could not save employee group'),
  });
  const earning = form ? isEarningType(form.componentType) : false;
  const options =
    form?.applicability === 'Employees'
      ? (lookups.data?.employees ?? [])
      : form?.applicability === 'Departments'
        ? (lookups.data?.departments ?? [])
        : form?.applicability === 'Structures'
          ? (lookups.data?.structures ?? [])
          : form?.applicability === 'Groups'
            ? (groups.data ?? []).map((group) => ({ id: group.id, name: group.name, extra: `${group.employeeIds.length} employees` }))
            : [];
  const visibleOptions = options.filter((option) => {
    const term = targetSearch.trim().toLowerCase();
    if (!term) return true;
    return option.name.toLowerCase().includes(term) || (option.extra ?? '').toLowerCase().includes(term);
  });
  const selectedTargets = options.filter((option) => form?.targetIds.includes(option.id));
  const baseValue = (form?.percentageOf || 'MASTER').toUpperCase();
  const knownBase = FORMULA_BASES.some((item) => item.value === baseValue);
  const typeLabel = form
    ? `${isEarningType(form.componentType) ? 'Earning' : form.componentType} component`
    : 'Component';
  const headline = form?.name.trim()
    ? `${form.name.trim()}${form.code.trim() ? ` (${form.code.trim()})` : ''}`
    : form?.id
      ? 'Edit Salary Component'
      : 'New Salary Component';
  const targetPlaceholder =
    form?.applicability === 'Employees'
      ? 'Select employees'
      : form?.applicability === 'Departments'
        ? 'Select departments'
        : form?.applicability === 'Structures'
          ? 'Select structures'
          : 'Select groups';

  const toggleTarget = (id: string) => {
    if (!form) return;
    onChange({
      ...form,
      targetIds: form.targetIds.includes(id)
        ? form.targetIds.filter((item) => item !== id)
        : [...form.targetIds, id],
    });
  };

  return (
    <Sheet open={form != null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{form?.id ? 'Edit Salary Component' : 'New Salary Component'}</SheetTitle>
        </SheetHeader>
        {form && (
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-4">
            <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
                <Coins className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{headline}</p>
                <p className="text-sm text-muted-foreground">{typeLabel}</p>
              </div>
            </div>

            <Field label="Component Name" required>
              <Input value={form.name} onChange={(event) => onChange({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Code" required>
              <Input value={form.code} onChange={(event) => onChange({ ...form, code: event.target.value })} />
            </Field>
            <Field label="Type" required>
              <Select
                value={form.componentType}
                onValueChange={(value) =>
                  onChange({
                    ...form,
                    componentType: value,
                    includeInGross: isEarningType(value) ? form.includeInGross : false,
                  })
                }
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Earning">Earning</SelectItem>
                  <SelectItem value="Deduction">Deduction</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Formula Type" required>
              <Select value={form.formulaType} onValueChange={(value) => onChange({ ...form, formulaType: value })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FixedAmount">Fixed amount</SelectItem>
                  <SelectItem value="PercentOf">Percent of</SelectItem>
                  <SelectItem value="Balance">Balance to master</SelectItem>
                  <SelectItem value="Statutory">Statutory</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {form.formulaType === 'PercentOf' && (
              <>
                <Field label="Base" required>
                  <Select
                    value={knownBase ? baseValue : baseValue}
                    onValueChange={(value) => onChange({ ...form, percentageOf: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {FORMULA_BASES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                      ))}
                      {!knownBase && form.percentageOf ? (
                        <SelectItem value={form.percentageOf}>{form.percentageOf}</SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Percentage" required>
                  <div className="relative">
                    <Input
                      type="number"
                      className="pr-8"
                      value={form.percentage ?? ''}
                      onChange={(event) => onChange({ ...form, percentage: event.target.value === '' ? null : Number(event.target.value) })}
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">%</span>
                  </div>
                </Field>
              </>
            )}
            {form.formulaType === 'FixedAmount' && (
              <Field label="Default amount">
                <Input
                  type="number"
                  value={form.defaultAmount ?? ''}
                  onChange={(event) => onChange({ ...form, defaultAmount: event.target.value === '' ? null : Number(event.target.value) })}
                />
              </Field>
            )}
            <Field label="Applicable Employee Categories" required>
              <EmployeeCategoryPicker
                options={employeeCategories}
                value={form.categoryKeys}
                onChange={(categoryKeys) => onChange({ ...form, categoryKeys })}
              />
              <p className="text-[11px] text-muted-foreground">
                Use <span className="font-medium">Others — add custom category</span> for new types (e.g. Consultant).
                Set the employee’s Employment Type to the same code/name so payroll applies it.
              </p>
            </Field>
            <Field label="Limit To">
              <Select
                value={form.applicability}
                onValueChange={(value) => {
                  setTargetSearch('');
                  setTargetsOpen(false);
                  onChange({ ...form, applicability: value, targetIds: [] });
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {APPLICABILITY.map((option) => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {form.applicability !== 'All' && (
              <div className="space-y-2">
                <Popover open={targetsOpen} onOpenChange={setTargetsOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" className="h-9 w-full justify-between font-normal">
                      <span className="truncate text-left">
                        {selectedTargets.length === 0
                          ? targetPlaceholder
                          : selectedTargets.length === 1
                            ? selectedTargets[0]?.name
                            : `${selectedTargets.length} selected`}
                      </span>
                      <ChevronDown className="size-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-2">
                    <Input
                      value={targetSearch}
                      onChange={(event) => setTargetSearch(event.target.value)}
                      placeholder={`Search ${targetPlaceholder.replace(/^Select\s/, '').toLowerCase()}`}
                      className="mb-2"
                    />
                    <div className="max-h-48 space-y-0.5 overflow-y-auto">
                      {(lookups.isLoading || groups.isLoading) && visibleOptions.length === 0 && (
                        <p className="px-2 py-2 text-sm text-muted-foreground">Loading records for this organization.</p>
                      )}
                      {!lookups.isLoading && !groups.isLoading && visibleOptions.length === 0 && (
                        <p className="px-2 py-2 text-sm text-muted-foreground">Nothing in this organization matches.</p>
                      )}
                      {visibleOptions.map((option) => {
                        const selected = form.targetIds.includes(option.id);
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                            onClick={() => toggleTarget(option.id)}
                          >
                            <Check className={`size-4 shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`} />
                            <span className="min-w-0 flex-1 truncate">{option.name}</span>
                            {option.extra ? <span className="shrink-0 text-xs text-muted-foreground">{option.extra}</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
                {selectedTargets.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTargets.map((option) => (
                      <span key={option.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs">
                        {option.name}
                        <button
                          type="button"
                          aria-label={`Remove ${option.name}`}
                          className="rounded-full p-0.5 hover:bg-background"
                          onClick={() => toggleTarget(option.id)}
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {form.applicability === 'Groups' && (
              <div className="space-y-2 rounded-xl border p-3">
                <p className="text-sm font-medium">New employee group</p>
                <Input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Group name" />
                <Popover open={groupPickOpen} onOpenChange={setGroupPickOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" className="h-9 w-full justify-between font-normal">
                      <span className="truncate text-left">
                        {groupEmployees.length === 0
                          ? 'Select employees'
                          : groupEmployees.length === 1
                            ? '1 employee selected'
                            : `${groupEmployees.length} employees selected`}
                      </span>
                      <ChevronDown className="size-4 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-2">
                    <div className="max-h-40 space-y-0.5 overflow-y-auto">
                      {(lookups.data?.employees ?? []).map((employee) => {
                        const selected = groupEmployees.includes(employee.id);
                        return (
                          <button
                            key={employee.id}
                            type="button"
                            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                            onClick={() =>
                              setGroupEmployees((current) =>
                                selected ? current.filter((id) => id !== employee.id) : [...current, employee.id],
                              )
                            }
                          >
                            <Check className={`size-4 shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`} />
                            <span className="min-w-0 flex-1 truncate">{employee.name}</span>
                            {employee.extra ? <span className="shrink-0 text-xs text-muted-foreground">{employee.extra}</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  </PopoverContent>
                </Popover>
                <Button
                  type="button"
                  variant="outline"
                  disabled={createGroup.isPending || !groupName.trim() || groupEmployees.length === 0}
                  onClick={() => createGroup.mutate({ name: groupName.trim(), employeeIds: groupEmployees })}
                >
                  Save group
                </Button>
              </div>
            )}
            <Field label="Display order">
              <Input
                type="number"
                value={form.displayOrder}
                onChange={(event) => onChange({ ...form, displayOrder: Number(event.target.value) })}
              />
            </Field>

            <div className="space-y-3 border-t pt-3">
              <ToggleRow
                label="Prorate"
                hint="Reduce this amount by attendance days in the pay period."
                checked={form.isProratable}
                onChange={(checked) => onChange({ ...form, isProratable: checked })}
              />
              <ToggleRow
                label="PF eligible"
                hint="Include this earning in the PF wage base when PF rules apply."
                checked={earning && form.isPfEligible}
                disabled={!earning}
                onChange={(checked) => earning && onChange({ ...form, isPfEligible: checked })}
              />
              <ToggleRow
                label="ESI eligible"
                hint="Include this earning in the ESI wage base when ESI rules apply."
                checked={earning && form.isEsiEligible}
                disabled={!earning}
                onChange={(checked) => earning && onChange({ ...form, isEsiEligible: checked })}
              />
              <ToggleRow
                label="PT eligible"
                hint="Include this earning in the professional-tax wage base."
                checked={earning && Boolean(form.isPtEligible)}
                disabled={!earning}
                onChange={(checked) => earning && onChange({ ...form, isPtEligible: checked })}
              />
              <ToggleRow
                label="LWF eligible"
                hint="Include this earning in the labour-welfare-fund wage base."
                checked={earning && Boolean(form.isLwfEligible)}
                disabled={!earning}
                onChange={(checked) => earning && onChange({ ...form, isLwfEligible: checked })}
              />
              <ToggleRow
                label="Taxable"
                hint="Treat this earning as taxable for annual TDS projection."
                checked={earning && form.isTaxable}
                disabled={!earning}
                onChange={(checked) => earning && onChange({ ...form, isTaxable: checked })}
              />
              <ToggleRow
                label="Include in gross"
                hint="Count this earning toward gross pay and related statutory bases."
                checked={earning && form.includeInGross}
                disabled={!earning}
                onChange={(checked) => earning && onChange({ ...form, includeInGross: checked })}
              />
              <ToggleRow
                label="Active"
                hint="Inactive components stay in history and are skipped for new payroll."
                checked={form.isActive}
                onChange={(checked) => onChange({ ...form, isActive: checked })}
              />
            </div>
            {!earning && (
              <p className="text-sm text-muted-foreground">
                This deduction is excluded from gross. PF eligibility and Include in gross apply to earnings only.
              </p>
            )}
            {earning && !form.includeInGross && (
              <p className="text-sm text-muted-foreground">
                This earning is still paid, and it is left out of gross and ESI.
              </p>
            )}
          </div>
        )}
        <SheetFooter className="flex-row justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={pending || !form?.code.trim() || !form.name.trim()} onClick={onSave}>
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <div className="flex items-center gap-1.5">
        <span>{label}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" className="text-muted-foreground hover:text-foreground" aria-label={`${label} info`}>
              <Info className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">{hint}</TooltipContent>
        </Tooltip>
      </div>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

function RuleTab({
  rows,
  canWrite,
  pending,
  onSave,
}: {
  rows: StatutorySetupRow[];
  canWrite: boolean;
  pending: boolean;
  onSave: (body: SaveStatutorySetup & { id?: string }) => void;
}) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [jurisdiction, setJurisdiction] = useState('all');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<StatutoryForm | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const lookups = useQuery({ queryKey: payrollSetupKeys.lookups, queryFn: payrollSetupApi.lookups });
  const categoryCatalog = categoryOptions(lookups.data?.employeeCategories);

  const summary = useMemo(() => {
    const total = rows.length;
    const active = rows.filter((row) => row.isActive).length;
    const pendingApproval = rows.filter((row) => (row.configStatus || '').toLowerCase().includes('pending')).length;
    const inactive = rows.filter((row) => !row.isActive).length;
    return { total, active, pendingApproval, inactive };
  }, [rows]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesTerm = !term || row.ruleCode.toLowerCase().includes(term) || row.name.toLowerCase().includes(term);
      const matchesType = type === 'all' || row.ruleType.toUpperCase() === type;
      const matchesStatus =
        status === 'all'
        || (status === 'active' ? row.isActive : status === 'inactive' ? !row.isActive : (row.configStatus || '').toLowerCase() === status.toLowerCase());
      const matchesJurisdiction = jurisdiction === 'all' || (row.state || '').toUpperCase() === jurisdiction.toUpperCase();
      const keys = row.categoryKeys ?? [];
      const matchesCategory =
        category === 'all'
        || (category === 'ALL' && keys.length === 0)
        || keys.some((code) => code.toUpperCase() === category.toUpperCase());
      return matchesTerm && matchesType && matchesStatus && matchesJurisdiction && matchesCategory;
    });
  }, [rows, search, type, status, jurisdiction, category]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const jurisdictions = useMemo(
    () => [...new Set(rows.map((row) => row.state).filter(Boolean) as string[])].sort(),
    [rows],
  );

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total Rules" value={String(summary.total)} hint="Configured statutes" tone="violet" icon={<Info className="size-5" />} />
        <MetricCard label="Active Rules" value={String(summary.active)} hint="Used by payroll" tone="green" icon={<Check className="size-5" />} />
        <MetricCard label="Pending Approvals" value={String(summary.pendingApproval)} hint="Awaiting approval" tone="rose" icon={<Info className="size-5" />} />
        <MetricCard label="Inactive Rules" value={String(summary.inactive)} hint="Turned off" tone="rose" icon={<MinusCircle className="size-5" />} />
      </div>
      <div className="rounded-2xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-4">
        <div>
          <h2 className="text-lg font-semibold">Statutory Rules</h2>
            <p className="text-sm text-muted-foreground">
              Configure PF, ESI, PT, TDS and LWF with employee categories and wage bases that payroll actually consumes.
            </p>
        </div>
          <Button type="button" disabled={!canWrite} onClick={() => { setReadOnly(false); setForm(blankStatutoryForm()); }}>
          <Plus /> New Rule
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 p-4">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search code, name..." className="pl-9" />
        </div>
        <Select value={type} onValueChange={(value) => { setType(value); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {RULE_TYPES.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(value) => { setStatus(value); setPage(1); }}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="Approved">Approved</SelectItem>
              <SelectItem value="Draft">Draft</SelectItem>
              <SelectItem value="PendingApproval">Pending Approval</SelectItem>
            </SelectContent>
          </Select>
          <Select value={jurisdiction} onValueChange={(value) => { setJurisdiction(value); setPage(1); }}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Jurisdictions</SelectItem>
              {jurisdictions.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={category} onValueChange={(value) => { setCategory(value); setPage(1); }}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="ALL">All Employees</SelectItem>
              {categoryCatalog.map((item) => <SelectItem key={item.code} value={item.code}>{item.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
          <thead className="border-y bg-muted/40 text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Rule Name</th>
                <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">Rate / Amount</th>
                <th className="px-3 py-2 font-medium">Wage Base</th>
                <th className="px-3 py-2 font-medium">Wage Ceiling</th>
                <th className="px-3 py-2 font-medium">Employee Categories</th>
                <th className="px-3 py-2 font-medium">Jurisdiction</th>
                <th className="px-3 py-2 font-medium">Effective</th>
              <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Active</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-b last:border-0">
                <td className="px-3 py-3 font-medium">{row.ruleCode}</td>
                  <td className="px-3 py-3">{row.name}</td>
                  <td className="px-3 py-3"><StatusBadge label={row.ruleType} tone="info" /></td>
                <td className="px-3 py-3">
                  <div>{rateLabel(row)}</div>
                  {row.ruleType.toUpperCase() === 'PT' ? (
                    <div className="mt-0.5 text-xs text-muted-foreground">{ptScheduleLabel(row)}</div>
                  ) : null}
                </td>
                  <td className="px-3 py-3 text-muted-foreground">{wageBaseLabel(row.wageBaseType, row.ruleType)}</td>
                  <td className="px-3 py-3">{wageCeilingLabel(row)}</td>
                  <td className="px-3 py-3 text-primary">{categoryLabel(row.categoryKeys, categoryCatalog)}</td>
                  <td className="px-3 py-3">{row.state || '—'}</td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {row.effectiveFrom?.slice(0, 10)}
                    {row.effectiveTo ? ` → ${row.effectiveTo.slice(0, 10)}` : ''}
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge label={row.configStatus || 'Approved'} tone={(row.configStatus || 'Approved') === 'Approved' || row.configStatus === 'Active' ? 'success' : 'neutral'} />
                  </td>
                <td className="px-3 py-3">
                  <Switch
                    checked={row.isActive}
                    disabled={!canWrite || pending}
                    aria-label={`${row.ruleCode} active`}
                    onCheckedChange={(checked) => onSave({ ...toRule(row, { isActive: checked }), id: row.id })}
                  />
                </td>
                <td className="px-3 py-3">
                    <div className="flex gap-1">
                      <Button type="button" size="icon" variant="ghost" aria-label={`View ${row.ruleCode}`} onClick={() => { setReadOnly(true); setForm(toStatutoryForm(row)); }}>
                        <Info />
                      </Button>
                      <Button type="button" size="icon" variant="ghost" disabled={!canWrite} aria-label={`Edit ${row.ruleCode}`} onClick={() => { setReadOnly(false); setForm(toStatutoryForm(row)); }}>
                    <Pencil />
                  </Button>
                    </div>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                  <td colSpan={12} className="px-3 py-8 text-center text-muted-foreground">No statutory rules match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pager page={current} pages={pages} total={filtered.length} onPage={setPage} />
        {form ? (
          <StatutoryRuleDrawer
            form={form}
            pending={pending}
            readOnly={readOnly || !canWrite}
            onChange={setForm}
            onClose={() => setForm(null)}
            onSave={(body) => {
              onSave(body);
              setForm(null);
            }}
          />
        ) : null}
      </div>
    </section>
  );
}

const COUNTRY_PAYSLIP_PRESETS: Record<
  string,
  {
    label: string;
    countryCode: string;
    currencyCode: string;
    locale: string;
    passwordType: string;
    documentTitle: string;
    identityFields: PayslipIdentityField[];
    sections: PayslipSectionFlags;
    sampleEmployee: {
      code: string;
      name: string;
      designation: string;
      department: string;
      location: string;
      pan: string;
      uan: string;
      esi: string;
      bankName: string;
      bankAccountMasked: string;
      masterSalary: number;
    };
  }
> = {
  IN: {
    label: 'India Standard (INR)',
    countryCode: 'IN',
    currencyCode: 'INR',
    locale: 'en-IN',
    passwordType: 'Pan',
    documentTitle: 'Salary Slip for the Month of {Month}',
    identityFields: [
      { key: 'PAN', label: 'PAN Number', enabled: true },
      { key: 'UAN', label: 'UAN Number', enabled: true },
      { key: 'ESI', label: 'ESI Number', enabled: true },
    ],
    sections: { ...DEFAULT_PAYSLIP_SECTIONS },
    sampleEmployee: {
      code: 'ATM-IN042',
      name: 'Aarav Krishnan',
      designation: 'Senior Software Engineer',
      department: 'Engineering',
      location: 'Chennai',
      pan: 'ABCDE1234F',
      uan: '100987654321',
      esi: '3100123456',
      bankName: 'HDFC Bank',
      bankAccountMasked: '•••• 4821',
      masterSalary: 60000,
    },
  },
  AE: {
    label: 'UAE / GCC — WPS (AED)',
    countryCode: 'AE',
    currencyCode: 'AED',
    locale: 'en-AE',
    passwordType: 'NationalId',
    documentTitle: 'WPS Salary Statement for {Month}',
    identityFields: [
      { key: 'NATIONAL_ID', label: 'Emirates ID', enabled: true },
      { key: 'UAN', label: 'Labour Card / MOL ID', enabled: true },
      { key: 'BANK', label: 'IBAN / WPS Account', enabled: true },
    ],
    sections: {
      ...DEFAULT_PAYSLIP_SECTIONS,
      showMasterSalaryColumn: false,
      showRuleVersions: false,
    },
    sampleEmployee: {
      code: 'ATM-AE018',
      name: 'Omar Al Mansoori',
      designation: 'Regional Operations Lead',
      department: 'Operations',
      location: 'Dubai',
      pan: '784-1992-1234567-1',
      uan: 'MOL-9988221',
      esi: '',
      bankName: 'Emirates NBD',
      bankAccountMasked: 'AE07 •••• 9102',
      masterSalary: 18500,
    },
  },
  US: {
    label: 'United States (USD)',
    countryCode: 'US',
    currencyCode: 'USD',
    locale: 'en-US',
    passwordType: 'EmployeeCode',
    documentTitle: 'Earnings & Pay Statement — {Month}',
    identityFields: [
      { key: 'TAX_ID', label: 'SSN (Last 4)', enabled: true },
      { key: 'UAN', label: 'Filing Status / State', enabled: true },
      { key: 'BANK', label: 'Direct Deposit', enabled: true },
    ],
    sections: {
      ...DEFAULT_PAYSLIP_SECTIONS,
      showMasterSalaryColumn: false,
      showLopRow: false,
    },
    sampleEmployee: {
      code: 'ATM-US105',
      name: 'Jordan Taylor',
      designation: 'Product Manager',
      department: 'Product',
      location: 'Austin, TX',
      pan: '•••-••-6789',
      uan: 'Single · TX',
      esi: '',
      bankName: 'Chase Bank',
      bankAccountMasked: '•••• 3310',
      masterSalary: 9500,
    },
  },
  GB: {
    label: 'United Kingdom (GBP)',
    countryCode: 'GB',
    currencyCode: 'GBP',
    locale: 'en-GB',
    passwordType: 'NationalId',
    documentTitle: 'Payslip for {Month}',
    identityFields: [
      { key: 'NATIONAL_ID', label: 'NI Number', enabled: true },
      { key: 'TAX_ID', label: 'Tax Code', enabled: true },
      { key: 'BANK', label: 'Bank Account', enabled: true },
    ],
    sections: {
      ...DEFAULT_PAYSLIP_SECTIONS,
      showMasterSalaryColumn: false,
    },
    sampleEmployee: {
      code: 'ATM-UK011',
      name: 'Emily Clarke',
      designation: 'Finance Partner',
      department: 'Finance',
      location: 'London',
      pan: 'QQ 12 34 56 C',
      uan: '1257L',
      esi: '',
      bankName: 'Barclays',
      bankAccountMasked: '•••• 7742',
      masterSalary: 5200,
    },
  },
  SG: {
    label: 'Singapore (SGD)',
    countryCode: 'SG',
    currencyCode: 'SGD',
    locale: 'en-SG',
    passwordType: 'NationalId',
    documentTitle: 'Itemised Payslip for {Month}',
    identityFields: [
      { key: 'NATIONAL_ID', label: 'NRIC / FIN', enabled: true },
      { key: 'UAN', label: 'CPF Account No.', enabled: true },
      { key: 'BANK', label: 'Bank Account', enabled: true },
    ],
    sections: { ...DEFAULT_PAYSLIP_SECTIONS },
    sampleEmployee: {
      code: 'ATM-SG007',
      name: 'Wei Jie Tan',
      designation: 'Solutions Architect',
      department: 'Engineering',
      location: 'Singapore',
      pan: 'S••••567A',
      uan: 'CPF-88412',
      esi: '',
      bankName: 'DBS Bank',
      bankAccountMasked: '•••• 1190',
      masterSalary: 7800,
    },
  },
};

function countryPayslipPreset(countryCode?: string) {
  const key = (countryCode || 'IN').toUpperCase();
  const preset = COUNTRY_PAYSLIP_PRESETS[key] ?? COUNTRY_PAYSLIP_PRESETS.IN;
  if (!preset) throw new Error(`No payslip preset is configured for ${key}.`);
  return preset;
}

function defaultIdentityFieldsForCountry(countryCode?: string): PayslipIdentityField[] {
  return countryPayslipPreset(countryCode).identityFields.map((item) => ({ ...item }));
}

function lookForm(initial: SavePayslipTemplate & { id?: string }): SavePayslipTemplate {
  const countryCode = (initial.countryCode || 'IN').toUpperCase();
  const preset = countryPayslipPreset(countryCode);
  return {
    templateId: initial.templateId ?? initial.id ?? null,
    brand: initial.brand ?? '',
    address: initial.address ?? '',
    phone: initial.phone ?? '',
    footer: initial.footer ?? '',
    passwordType: initial.passwordType || preset.passwordType,
    logoBase64: initial.logoBase64 ?? null,
    details: (initial.details ?? []).map((row) => ({ label: row.label, value: row.value })),
    countryCode,
    currencyCode: initial.currencyCode || preset.currencyCode,
    locale: initial.locale || preset.locale,
    documentTitle: initial.documentTitle || preset.documentTitle,
    identityFields:
      initial.identityFields && initial.identityFields.length > 0
        ? initial.identityFields.map((row) => ({
            key: row.key,
            label: row.label,
            enabled: row.enabled !== false,
          }))
        : defaultIdentityFieldsForCountry(countryCode),
    sections: {
      ...DEFAULT_PAYSLIP_SECTIONS,
      ...(initial.sections ?? {}),
    },
  };
}

function LookTab({
  canWrite,
  initial,
  cards,
  components,
}: {
  canWrite: boolean;
  initial: PayslipTemplate;
  cards: PayslipTemplateCard[];
  components: PayrollComponentRow[];
}) {
  const queryClient = useQueryClient();
  const defaultCardId =
    cards.find((row) => row.isDefault)?.id ?? cards[0]?.id ?? initial.id;
  const [selectedId, setSelectedId] = useState(defaultCardId);
  const selectedQuery = useQuery({
    queryKey: [...payrollSetupKeys.templates, selectedId],
    queryFn: () => payrollSetupApi.payslipTemplateById(selectedId),
    enabled: Boolean(selectedId),
  });
  const activeTemplate = selectedQuery.data ?? initial;
  const [form, setForm] = useState<SavePayslipTemplate>(() =>
    lookForm({ ...initial, templateId: initial.id }),
  );
  const [section, setSection] = useState<'header' | 'layout' | 'identities' | 'details' | 'footer'>('header');
  const [useSampleData, setUseSampleData] = useState(true);

  useEffect(() => {
    if (selectedQuery.data) {
      setForm(lookForm({ ...selectedQuery.data, templateId: selectedQuery.data.id }));
    }
  }, [selectedQuery.data]);

  const save = useMutation({
    mutationFn: payrollSetupApi.savePayslipTemplate,
    onSuccess: async (saved) => {
      setForm(lookForm({ ...saved, templateId: saved.id }));
      notify.success('Payslip configuration saved');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.template });
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.templates });
    },
    onError: (error) => notify.error(error, 'Could not save payslip look'),
  });
  const setDefault = useMutation({
    mutationFn: (id: string) => payrollSetupApi.setDefaultPayslipTemplate(id),
    onSuccess: async () => {
      notify.success('Default template updated');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.templates });
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.template });
    },
    onError: (error) => notify.error(error, 'Could not set default template'),
  });
  const setActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      payrollSetupApi.setPayslipTemplateActive(id, isActive),
    onSuccess: async () => {
      notify.success('Template status updated');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.templates });
    },
    onError: (error) => notify.error(error, 'Could not update template status'),
  });
  const previewPdf = async (id: string) => {
    // Open synchronously so Firefox keeps the user-gesture and does not block the tab.
    const previewWindow = window.open('about:blank', '_blank');
    try {
      const response = await http.get(payrollSetupApi.previewPayslipTemplatePdfUrl(id), {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data as Blob);
      if (previewWindow && !previewWindow.closed) {
        previewWindow.location.href = url;
      } else {
        window.location.assign(url);
      }
    } catch (error) {
      previewWindow?.close();
      notify.error(error, 'Could not open PDF preview');
    }
  };

  const saved = lookForm({ ...activeTemplate, templateId: activeTemplate.id });
  const dirty = JSON.stringify({ ...form, templateId: selectedId }) !== JSON.stringify(saved);
  const problem = payslipLookError({
    brand: form.brand,
    address: form.address,
    phone: form.phone,
    footer: form.footer,
    details: form.details ?? [],
  });

  const activeCountry = (form.countryCode || 'IN').toUpperCase();
  const preset = countryPayslipPreset(activeCountry);
  const sampleMaster = preset.sampleEmployee.masterSalary;

  const activeComponents = components.filter(
    (row) => row.isActive && (row.componentType === 'Earning' || row.componentType === 'Deduction'),
  );
  const previewLines = activeComponents.map((row, idx) => {
    if (!useSampleData) {
      return {
      code: row.code,
      name: row.name,
      componentType: row.componentType,
      amount: 0,
      displayOrder: row.displayOrder,
      };
    }
    let sampleAmount = 0;
    if (row.componentType === 'Earning') {
      if (row.percentage && row.percentage > 0) {
        sampleAmount = Math.round((sampleMaster * row.percentage) / 100);
      } else if (row.defaultAmount && row.defaultAmount > 0) {
        sampleAmount = row.defaultAmount;
      } else if (idx === 0) {
        sampleAmount = Math.round(sampleMaster * 0.5);
      } else {
        sampleAmount = Math.round(sampleMaster * 0.15);
      }
    } else {
      sampleAmount = row.defaultAmount && row.defaultAmount > 0 ? row.defaultAmount : Math.round(sampleMaster * 0.05);
    }
    return {
      code: row.code,
      name: row.name,
      componentType: row.componentType,
      amount: sampleAmount,
      displayOrder: row.displayOrder,
    };
  });

  const sampleGross = useSampleData
    ? previewLines
        .filter((row) => row.componentType === 'Earning')
        .reduce((acc, row) => acc + row.amount, 0)
    : 0;
  const sampleDed = useSampleData
    ? previewLines
        .filter((row) => row.componentType === 'Deduction')
        .reduce((acc, row) => acc + row.amount, 0)
    : 0;
  const sampleNet = Math.max(0, sampleGross - sampleDed);

  const now = new Date();
  const sections: PayslipSectionFlags = {
    ...DEFAULT_PAYSLIP_SECTIONS,
    ...(form.sections ?? {}),
  };

  const applyCountryPreset = (countryCode: string) => {
    const nextPreset = COUNTRY_PAYSLIP_PRESETS[countryCode];
    if (!nextPreset) {
      setForm((current) => ({ ...current, countryCode }));
      return;
    }
    setForm((current) => ({
      ...current,
      countryCode: nextPreset.countryCode,
      currencyCode: nextPreset.currencyCode,
      locale: nextPreset.locale,
      passwordType: nextPreset.passwordType,
      documentTitle: nextPreset.documentTitle,
      identityFields: nextPreset.identityFields.map((item) => ({ ...item })),
      sections: { ...nextPreset.sections },
    }));
  };

  const toggleSection = (key: keyof PayslipSectionFlags, checked: boolean) => {
    setForm((current) => ({
      ...current,
      sections: {
        ...DEFAULT_PAYSLIP_SECTIONS,
        ...(current.sections ?? {}),
        [key]: checked,
      },
    }));
  };

  return (
    <section className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        {cards.map((card) => {
          const selected = card.id === selectedId;
          return (
            <div
              key={card.id}
              className={`rounded-2xl border p-4 ${selected ? 'border-primary bg-primary/5' : 'bg-card'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{card.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {card.description || card.layoutStyle}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {card.isDefault ? <StatusBadge label="Default" tone="success" /> : null}
                    <StatusBadge
                      label={card.isActive ? 'Active' : 'Inactive'}
                      tone={card.isActive ? 'success' : 'neutral'}
                    />
                  </div>
                </div>
                <Button type="button" size="sm" variant={selected ? 'default' : 'outline'} onClick={() => setSelectedId(card.id)}>
                  {selected ? 'Selected' : 'Select'}
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => void previewPdf(card.id)}>
                  Preview PDF
                </Button>
                {canWrite && !card.isDefault ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={setDefault.isPending || !card.isActive}
                    onClick={() => setDefault.mutate(card.id)}
                  >
                    Set as Default
                  </Button>
                ) : null}
                {canWrite ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={setActive.isPending || (card.isDefault && card.isActive)}
                    onClick={() => setActive.mutate({ id: card.id, isActive: !card.isActive })}
                  >
                    {card.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
        <nav className="rounded-2xl border bg-card p-3">
          <p className="px-2 pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Payslip Studio
          </p>
          {(
            [
              ['header', '1. Brand & Country'],
              ['layout', '2. Layout & Sections'],
              ['identities', '3. Employee ID Fields'],
              ['details', '4. Extra Header Lines'],
              ['footer', '5. Footer & Notes'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm ${
                section === key ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-muted/60'
              }`}
              onClick={() => setSection(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="space-y-4 rounded-2xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Payslip Configuration & Customization</h2>
              <p className="text-xs text-muted-foreground">
                Configure country format, toggle sections, and customize employee identity labels.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!canWrite}
                onClick={() => applyCountryPreset(activeCountry)}
              >
                Reset to Country Preset
              </Button>
              <Button
                type="button"
                disabled={!canWrite || !dirty || save.isPending || !!problem}
                onClick={() => save.mutate({ ...form, templateId: selectedId })}
              >
                {save.isPending ? 'Saving…' : 'Save Settings'}
              </Button>
            </div>
          </div>

          {section === 'header' ? (
            <div className="grid gap-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Country preset">
                  <Select
                    value={activeCountry}
                    disabled={!canWrite}
                    onValueChange={(value) => applyCountryPreset(value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(COUNTRY_PAYSLIP_PRESETS).map((item) => (
                        <SelectItem key={item.countryCode} value={item.countryCode}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Currency (ISO)">
                  <Select
                    value={form.currencyCode || 'INR'}
                    disabled={!canWrite}
                    onValueChange={(value) => setForm({ ...form, currencyCode: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR">INR (₹)</SelectItem>
                      <SelectItem value="AED">AED (Dirham)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="SGD">SGD (S$)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Number & date locale">
                  <Select
                    value={form.locale || 'en-IN'}
                    disabled={!canWrite}
                    onValueChange={(value) => setForm({ ...form, locale: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en-IN">India (1,00,000.00)</SelectItem>
                      <SelectItem value="en-AE">UAE / International (100,000.00)</SelectItem>
                      <SelectItem value="en-US">United States (MM/DD/YYYY)</SelectItem>
                      <SelectItem value="en-GB">UK / Europe (DD/MM/YYYY)</SelectItem>
                      <SelectItem value="en-SG">Singapore (en-SG)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Company name on slip">
                  <Input
                    maxLength={120}
                    disabled={!canWrite}
                    value={form.brand}
                    onChange={(event) => setForm({ ...form, brand: event.target.value })}
                  />
              </Field>
                <Field label="Payslip title template (use {Month} for period)">
                  <Input
                    maxLength={140}
                    disabled={!canWrite}
                    value={form.documentTitle ?? ''}
                    placeholder="Salary Slip for the Month of {Month}"
                    onChange={(event) => setForm({ ...form, documentTitle: event.target.value })}
                  />
                </Field>
              </div>

              <Field label="Address">
                <Textarea
                  maxLength={500}
                  disabled={!canWrite}
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                />
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone">
                  <Input
                    maxLength={80}
                    disabled={!canWrite}
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    placeholder="Add every number, separated by commas"
                  />
              </Field>
                <Field label="PDF password protection">
                  <Select
                    value={form.passwordType}
                    disabled={!canWrite}
                    onValueChange={(value) => setForm({ ...form, passwordType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pan">PAN / Tax ID</SelectItem>
                      <SelectItem value="NationalId">National ID / Emirates ID / NRIC</SelectItem>
                      <SelectItem value="TaxId">Tax ID / SSN</SelectItem>
                      <SelectItem value="EmployeeCode">Employee code</SelectItem>
                      <SelectItem value="Dob">Date of birth (DDMMYYYY)</SelectItem>
                      <SelectItem value="NameDob">First 4 letters of name + DDMM</SelectItem>
                      <SelectItem value="CodeDob">Employee code + birth year</SelectItem>
                      <SelectItem value="None">None (Unprotected PDF)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <Field label="Logo">
                <Input
                  type="file"
                  accept="image/png,image/jpeg"
                  disabled={!canWrite}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (!file) return;
                    if (file.size > 300_000) {
                      notify.warning('Logo must be under 300 KB');
                      return;
                    }
                    const reader = new FileReader();
                    reader.onload = () => {
                      const text = String(reader.result ?? '');
                      const base64 = text.includes(',') ? text.slice(text.indexOf(',') + 1) : text;
                      setForm((current) => ({ ...current, logoBase64: base64 }));
                    };
                    reader.readAsDataURL(file);
                  }}
                />
                {form.logoBase64 ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={`data:image/png;base64,${form.logoBase64}`}
                      alt=""
                      className="h-10 w-auto rounded border bg-white object-contain p-1"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!canWrite}
                      onClick={() => setForm({ ...form, logoBase64: '' })}
                    >
                      Remove logo
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No logo yet. The company name is shown until you upload a PNG or JPEG under 300 KB.
                  </p>
                )}
              </Field>
            </div>
          ) : null}

          {section === 'layout' ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Choose which sections appear on both the web preview and downloaded PDF payslip.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    [
                      'showMasterSalaryColumn',
                      'Master Salary rate column',
                      'Shows the 3rd column with full un-prorated component rates.',
                    ],
                    [
                      'showAttendanceBlock',
                      'Attendance summary rows',
                      'Shows Total Working Days, Days Worked, Leave, Late, and Paid Leave.',
                    ],
                    [
                      'showLopRow',
                      'Loss of Pay (LOP) days & deduction',
                      'Displays LOP Days and LOP Deduction amount in the attendance block.',
                    ],
                    [
                      'showBankDetails',
                      'Employee bank & masked account',
                      'Prints employee bank name and last 4 digits of account / IBAN.',
                    ],
                    [
                      'showAmountInWords',
                      'Net Pay in words',
                      'Prints currency-aware words (Indian Lakh/Crore or International Million).',
                    ],
                    [
                      'showEmployerContributions',
                      'Employer statutory contributions',
                      'Shows employer PF/ESI/pension contributions below net pay.',
                    ],
                    [
                      'showRuleVersions',
                      'Statutory rule version footer',
                      'Prints audit trail of statutory rule codes used in calculation.',
                    ],
                    [
                      'showSignatureBlock',
                      'Employee & Authorized signature row',
                      'Adds signature boxes above the footer for countries requiring physical sign-off.',
                    ],
                  ] as const
                ).map(([key, title, hint]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 hover:bg-muted/40"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">{title}</p>
                      <p className="text-xs text-muted-foreground">{hint}</p>
                    </div>
                    <Switch
                      checked={sections[key]}
                      disabled={!canWrite}
                      onCheckedChange={(checked) => toggleSection(key, Boolean(checked))}
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {section === 'identities' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  Customize the statutory/bank identity rows shown for each employee (e.g. PAN/UAN for India, Emirates ID/MOL/IBAN for UAE, SSN for US).
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canWrite || (form.identityFields ?? []).length >= 6}
                  onClick={() =>
                    setForm({
                      ...form,
                      identityFields: [
                        ...(form.identityFields ?? []),
                        { key: 'TAX_ID', label: 'Tax ID', enabled: true },
                      ],
                    })
                  }
                >
                  <Plus className="size-4" />
                  Add ID field
                </Button>
              </div>
              <div className="space-y-2">
                {(form.identityFields ?? []).map((row, index) => (
                  <div
                    key={`${row.key}-${index}`}
                    className="grid items-center gap-2 rounded-xl border p-2.5 sm:grid-cols-[180px_1fr_auto_auto]"
                  >
                    <Select
                      value={row.key}
                      disabled={!canWrite}
                      onValueChange={(value) => {
                        const next = [...(form.identityFields ?? [])];
                        next[index] = { ...row, key: value };
                        setForm({ ...form, identityFields: next });
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                  <SelectContent>
                        <SelectItem value="PAN">PAN (India)</SelectItem>
                        <SelectItem value="UAN">UAN / Social Security / MOL</SelectItem>
                        <SelectItem value="ESI">ESI / Medical Insurance</SelectItem>
                        <SelectItem value="NATIONAL_ID">National ID / Emirates ID / NI</SelectItem>
                        <SelectItem value="TAX_ID">Tax ID / SSN / TIN</SelectItem>
                        <SelectItem value="BANK">Bank / IBAN Account</SelectItem>
                  </SelectContent>
                </Select>
                    <Input
                      maxLength={60}
                      disabled={!canWrite}
                      value={row.label}
                      placeholder="Display label on payslip"
                      onChange={(event) => {
                        const next = [...(form.identityFields ?? [])];
                        next[index] = { ...row, label: event.target.value };
                        setForm({ ...form, identityFields: next });
                      }}
                    />
                    <label className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
                      <Switch
                        checked={row.enabled}
                        disabled={!canWrite}
                        onCheckedChange={(checked) => {
                          const next = [...(form.identityFields ?? [])];
                          next[index] = { ...row, enabled: Boolean(checked) };
                          setForm({ ...form, identityFields: next });
                        }}
                      />
                      Visible
                    </label>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      disabled={!canWrite || (form.identityFields ?? []).length <= 1}
                      onClick={() =>
                        setForm({
                          ...form,
                          identityFields: (form.identityFields ?? []).filter((_, i) => i !== index),
                        })
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {section === 'details' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                  These lines print under the phone number (e.g. CIN, Tax Registration, TRN, Employer Ref).
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canWrite || (form.details ?? []).length >= 12}
                  onClick={() =>
                    setForm({ ...form, details: [...(form.details ?? []), { label: '', value: '' }] })
                  }
                >
                  <Plus className="size-4" />
                  Add detail
                </Button>
              </div>
              {(form.details ?? []).length === 0 ? (
                <p className="rounded-xl border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
                  No extra lines yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {(form.details ?? []).map((row, index) => (
                    <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                      <Input
                        aria-label={`Detail ${index + 1} label`}
                        maxLength={60}
                        placeholder="Label (e.g. CIN / Tax Reg No)"
                        value={row.label}
                        disabled={!canWrite}
                        onChange={(event) => {
                          const details = [...(form.details ?? [])];
                          details[index] = { ...row, label: event.target.value };
                          setForm({ ...form, details });
                        }}
                      />
                      <Input
                        aria-label={`Detail ${index + 1} value`}
                        maxLength={200}
                        placeholder="Value"
                        value={row.value}
                        disabled={!canWrite}
                        onChange={(event) => {
                          const details = [...(form.details ?? [])];
                          details[index] = { ...row, value: event.target.value };
                          setForm({ ...form, details });
                        }}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        aria-label={`Remove detail ${index + 1}`}
                        disabled={!canWrite}
                        onClick={() =>
                          setForm({
                            ...form,
                            details: (form.details ?? []).filter((_, item) => item !== index),
                          })
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {section === 'footer' ? (
            <Field label="Footer note">
              <Textarea
                maxLength={240}
                disabled={!canWrite}
                value={form.footer}
                onChange={(event) => setForm({ ...form, footer: event.target.value })}
              />
            </Field>
          ) : null}

          {problem ? <p className="text-sm text-destructive">{problem}</p> : null}
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">
              Live Payslip Preview ({activeTemplate.name || preset.label})
            </h3>
            <p className="text-xs text-muted-foreground">
              {isProfessionalLayout(activeTemplate.layoutStyle)
                ? 'Professional Black & Gold HTML preview — use Preview PDF for the exact print layout.'
                : 'Classic office-grid preview — matches the Classic downloaded PDF.'}
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
            <Switch checked={useSampleData} onCheckedChange={(checked) => setUseSampleData(Boolean(checked))} />
            Preview with sample employee data
          </label>
        </div>
        <CompanyPayslip
          logoSrc={form.logoBase64 ? `data:image/png;base64,${form.logoBase64}` : undefined}
          brand={form.brand}
          companyName={form.brand}
          address={form.address}
          phone={form.phone}
          footer={form.footer}
          details={form.details ?? []}
          monthLabel={now.toLocaleString(form.locale || 'en-IN', { month: 'long', year: 'numeric' })}
          documentTitle={form.documentTitle}
          countryCode={form.countryCode}
          currencyCode={form.currencyCode}
          locale={form.locale}
          layoutStyle={activeTemplate.layoutStyle}
          identityFields={form.identityFields}
          sections={sections}
          employeeCode={useSampleData ? preset.sampleEmployee.code : ''}
          employeeName={useSampleData ? preset.sampleEmployee.name : ''}
          designation={useSampleData ? preset.sampleEmployee.designation : ''}
          department={useSampleData ? preset.sampleEmployee.department : ''}
          location={useSampleData ? preset.sampleEmployee.location : ''}
          pan={useSampleData ? preset.sampleEmployee.pan : ''}
          uan={useSampleData ? preset.sampleEmployee.uan : ''}
          esi={useSampleData ? preset.sampleEmployee.esi : ''}
          bankName={useSampleData ? preset.sampleEmployee.bankName : ''}
          bankAccountMasked={useSampleData ? preset.sampleEmployee.bankAccountMasked : ''}
          joinDate={useSampleData ? '15/06/2024' : ''}
          payDate={useSampleData ? '30/11/2026' : ''}
          workingDays={useSampleData ? 30 : 0}
          daysWorked={useSampleData ? 29 : 0}
          leaveDays={useSampleData ? 2 : 0}
          lateDays={0}
          paidLeaveDays={useSampleData ? 1 : 0}
          unpaidLeaveDays={useSampleData ? 1 : 0}
          nightShiftDays={0}
          lopDays={useSampleData ? 1 : 0}
          lopDeductionAmount={0}
          payableDays={useSampleData ? 30 : 0}
          masterSalary={useSampleData ? sampleMaster : 0}
          lines={previewLines}
          employerLines={
            useSampleData
              ? [
                  { code: 'EPF_ER', name: 'Employer Provident Fund', componentType: 'Employer', amount: 1846, displayOrder: 1 },
                  { code: 'ESI_ER', name: 'Employer ESI', componentType: 'Employer', amount: 473, displayOrder: 2 },
                ]
              : []
          }
          grossEarnings={sampleGross}
          totalDeductions={sampleDed}
          netPay={sampleNet}
        />
      </div>
    </section>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <Label>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {children}
    </label>
  );
}

function Pager({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (page: number) => void }) {
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);
  return (
    <div className="flex items-center justify-between px-4 py-3 text-sm text-muted-foreground">
      <span>Showing {start} to {end} of {total}</span>
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <Button type="button" size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
