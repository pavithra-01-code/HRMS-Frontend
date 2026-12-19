import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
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
import { Switch } from '@/components/ui/switch';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type PayrollComponentRow,
  type SavePayrollComponent,
  type SavePayslipTemplate,
} from '@/services/hrms/payrollSetup';
import { notify } from '@/services/notification/toast.service';

import { EmployeeCategoryPicker } from '../components/EmployeeCategoryPicker';
import { PayrollOpsShell } from '../components/PayrollOpsShell';
import { usePayrollAccess } from '../hooks/usePayrollOps';
import {
  categoryLabel,
  categoryOptions,
  isAllEmployeeCategories,
} from '../utils/payrollConfiguration';

const componentColumn = createColumnHelper<PayrollComponentRow>();

function blank(): SavePayrollComponent {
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

export default function SalaryComponentsPage() {
  const access = usePayrollAccess();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<(SavePayrollComponent & { id?: string }) | null>(null);
  const list = useQuery({ queryKey: payrollSetupKeys.components, queryFn: payrollSetupApi.components });
  const lookups = useQuery({ queryKey: payrollSetupKeys.lookups, queryFn: payrollSetupApi.lookups });
  const template = useQuery({ queryKey: payrollSetupKeys.template, queryFn: payrollSetupApi.payslipTemplate });
  const [look, setLook] = useState<SavePayslipTemplate | null>(null);
  const employeeCategories = categoryOptions(lookups.data?.employeeCategories);
  const saveLook = useMutation({
    mutationFn: (body: SavePayslipTemplate) => payrollSetupApi.savePayslipTemplate(body),
    onSuccess: async () => {
      notify.success('Payslip look saved');
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.template });
    },
    onError: (error) => notify.error(error, 'Could not save payslip look'),
  });
  const save = useMutation({
    mutationFn: (body: SavePayrollComponent & { id?: string }) => {
      const { id, ...dto } = body;
      return id ? payrollSetupApi.updateComponent(id, dto) : payrollSetupApi.createComponent(dto);
    },
    onSuccess: async () => {
      notify.success('Salary component saved');
      setForm(null);
      await queryClient.invalidateQueries({ queryKey: payrollSetupKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save component'),
  });
  const rows = list.data ?? [];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter(
        (item) =>
          !needle ||
          `${item.name} ${item.code} ${item.componentType}`.toLowerCase().includes(needle),
      ),
    [rows, needle],
  );

  const columns = useMemo(
    () => [
      componentColumn.accessor('name', {
        header: 'Component',
        meta: { label: 'Component' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{original.name}</p>
            <p className="text-xs text-muted-foreground">{original.code}</p>
          </div>
        ),
      }),
      componentColumn.accessor('componentType', {
        header: 'Type',
        meta: { label: 'Type' },
      }),
      componentColumn.accessor((row) => formulaLabel(row), {
        id: 'formula',
        header: 'Formula',
        meta: { label: 'Formula', cellClassName: 'text-muted-foreground' },
      }),
      componentColumn.accessor((row) => categoryLabel(row.categoryKeys, employeeCategories), {
        id: 'categories',
        header: 'Applicable Categories',
        meta: { label: 'Applicable Categories', cellClassName: 'text-muted-foreground' },
      }),
      componentColumn.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Off'}
            tone={getValue() ? 'success' : 'neutral'}
          />
        ),
      }),
      componentColumn.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) =>
          access.data?.canCreate ? (
            <div className="flex justify-end">
              <Button type="button" size="sm" variant="outline" onClick={() => setForm(toForm(original))}>
                Edit
              </Button>
            </div>
          ) : null,
      }),
    ],
    [access.data?.canCreate, employeeCategories],
  );

  return (
    <PayrollOpsShell
      title="Salary components"
      description="Company earning and deduction rules. Formulas drive payroll — they are not hardcoded."
      actions={
        access.data?.canCreate ? (
          <Button type="button" onClick={() => setForm(blank())}>
            <Plus />
            New component
          </Button>
        ) : null
      }
    >
      {list.isError ? (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
          {getErrorMessage(list.error)}
        </p>
      ) : (
        <DataTable
          columns={columns}
          data={visible}
          isLoading={list.isLoading}
          getRowId={(row) => row.id}
          empty={
            <EmptyState
              title="No components"
              description="Add Basic, HRA, PF and the rest of this office's structure."
            />
          }
          toolbar={(table) => (
            <DataTableToolbar
              table={table}
              search={
                <SearchInput onSearch={setSearch} placeholder="Search name, code or email" />
              }
            />
          )}
        />
      )}

      <CompactFormSheet
        open={Boolean(form)}
        onOpenChange={(open) => !open && setForm(null)}
        title={form?.id ? 'Edit Salary Component' : 'New Salary Component'}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button
              type="button"
              disabled={save.isPending || !form?.code || !form.name}
              onClick={() =>
                form &&
                save.mutate({
                  ...form,
                  categoryKeys: isAllEmployeeCategories(form.categoryKeys, employeeCategories.length)
                    ? []
                    : form.categoryKeys,
                })
              }
            >
              Save Changes
            </Button>
          </>
        }
      >
        {form ? (
          <>
            <Field label="Component Name">
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Code">
              <Input value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} />
            </Field>
            <Field label="Type">
              <Select value={form.componentType} onValueChange={(value) => setForm({ ...form, componentType: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Earning">Earning</SelectItem>
                  <SelectItem value="Deduction">Deduction</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Formula Type">
              <Select value={form.formulaType} onValueChange={(value) => setForm({ ...form, formulaType: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FixedAmount">Fixed amount</SelectItem>
                  <SelectItem value="PercentOf">Percent of</SelectItem>
                  <SelectItem value="Balance">Balance to master</SelectItem>
                  <SelectItem value="Statutory">Statutory</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Percent">
              <Input
                type="number"
                value={form.percentage ?? ''}
                onChange={(event) => setForm({ ...form, percentage: event.target.value === '' ? null : Number(event.target.value) })}
              />
            </Field>
            <Field label="Base">
              <Input
                value={form.percentageOf ?? ''}
                onChange={(event) => setForm({ ...form, percentageOf: event.target.value })}
                placeholder="MASTER, BASIC, GROSS"
              />
            </Field>
            <Field label="Default amount">
              <Input
                type="number"
                value={form.defaultAmount ?? ''}
                onChange={(event) => setForm({ ...form, defaultAmount: event.target.value === '' ? null : Number(event.target.value) })}
              />
            </Field>
            <Field label="Display order">
              <Input
                type="number"
                value={form.displayOrder}
                onChange={(event) => setForm({ ...form, displayOrder: Number(event.target.value) })}
              />
            </Field>
            <Field label="Applicable Employee Categories">
              <EmployeeCategoryPicker
                options={employeeCategories}
                value={form.categoryKeys}
                onChange={(categoryKeys) => setForm({ ...form, categoryKeys })}
              />
            </Field>
            <div className="space-y-3 border-t pt-3">
              <div className="flex items-center justify-between text-sm">
                <span>Prorate</span>
                <Switch checked={form.isProratable} onCheckedChange={(value) => setForm({ ...form, isProratable: value })} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>PF eligible</span>
                <Switch checked={form.isPfEligible} onCheckedChange={(value) => setForm({ ...form, isPfEligible: value })} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>ESI eligible</span>
                <Switch checked={form.isEsiEligible} onCheckedChange={(value) => setForm({ ...form, isEsiEligible: value })} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>PT eligible</span>
                <Switch checked={Boolean(form.isPtEligible)} onCheckedChange={(value) => setForm({ ...form, isPtEligible: value })} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>LWF eligible</span>
                <Switch checked={Boolean(form.isLwfEligible)} onCheckedChange={(value) => setForm({ ...form, isLwfEligible: value })} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span>Active</span>
                <Switch checked={form.isActive} onCheckedChange={(value) => setForm({ ...form, isActive: value })} />
              </div>
            </div>
          </>
        ) : null}
      </CompactFormSheet>

      <section className="mt-6 space-y-3 rounded-lg border p-4">
        <div>
          <h2 className="text-base font-semibold">Payslip look</h2>
          <p className="text-sm text-muted-foreground">
            Brand, address and PDF password apply to every employee slip. Formulas above stay
            configurable per component.
          </p>
        </div>
        {template.isLoading ? <LoadingState variant="rows" /> : null}
        {template.data ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Brand on slip">
              <Input
                value={(look ?? template.data).brand}
                onChange={(event) => setLook({ ...(look ?? template.data), brand: event.target.value })}
              />
            </Field>
            <Field label="Phone">
              <Input
                value={(look ?? template.data).phone}
                onChange={(event) => setLook({ ...(look ?? template.data), phone: event.target.value })}
              />
            </Field>
            <Field label="Address">
              <Input
                value={(look ?? template.data).address}
                onChange={(event) => setLook({ ...(look ?? template.data), address: event.target.value })}
              />
            </Field>
            <Field label="PDF password">
              <Select
                value={(look ?? template.data).passwordType}
                onValueChange={(value) => setLook({ ...(look ?? template.data), passwordType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pan">PAN</SelectItem>
                  <SelectItem value="Dob">Date of birth (DDMMYYYY)</SelectItem>
                  <SelectItem value="NameDob">Name + DDMM</SelectItem>
                  <SelectItem value="CodeDob">Employee code + year</SelectItem>
                  <SelectItem value="EmployeeCode">Employee code</SelectItem>
                  <SelectItem value="None">No password</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Footer">
                <Input
                  value={(look ?? template.data).footer}
                  onChange={(event) => setLook({ ...(look ?? template.data), footer: event.target.value })}
                />
              </Field>
            </div>
            {access.data?.canCreate ? (
              <Button
                type="button"
                disabled={saveLook.isPending || !look}
                onClick={() => look && saveLook.mutate(look)}
              >
                Save payslip look
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>
    </PayrollOpsShell>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function toForm(item: PayrollComponentRow): SavePayrollComponent & { id: string } {
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    componentType: item.componentType,
    formulaType: item.formulaType,
    percentage: item.percentage,
    percentageOf: item.percentageOf,
    defaultAmount: item.defaultAmount,
    capAmount: item.capAmount,
    isTaxable: item.isTaxable,
    isPfEligible: item.isPfEligible,
    isEsiEligible: item.isEsiEligible,
    isPtEligible: item.isPtEligible ?? false,
    isLwfEligible: item.isLwfEligible ?? false,
    isProratable: item.isProratable,
    isActive: item.isActive,
    displayOrder: item.displayOrder,
    includeInGross: item.includeInGross,
    applicability: item.applicability || 'All',
    targetIds: item.targetIds ?? [],
    categoryKeys: item.categoryKeys ?? [],
  };
}

function formulaLabel(item: PayrollComponentRow) {
  if (item.formulaType === 'PercentOf') return `${item.percentage ?? 0}% of ${item.percentageOf ?? 'MASTER'}`;
  if (item.formulaType === 'Balance') return 'Balances to master';
  if (item.formulaType === 'Statutory') return 'Statutory rule';
  return item.defaultAmount != null ? `Fixed ${item.defaultAmount}` : 'Fixed';
}
