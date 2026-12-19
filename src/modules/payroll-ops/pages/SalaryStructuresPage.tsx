import { useQuery } from '@tanstack/react-query';
import { createColumnHelper } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { CompactFormSheet } from '@/components/common/CompactFormSheet';
import { TableRowIconActions } from '@/components/common/EditDeleteIconButtons';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/feedback/EmptyState';
import { DataTable } from '@/components/tables/DataTable';
import { DataTableToolbar } from '@/components/tables/DataTableToolbar';
import { ACTIONS_COLUMN_ID } from '@/components/tables/table.constants';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { getErrorMessage } from '@/services/api/apiErrorHandler';
import {
  payrollSetupApi,
  payrollSetupKeys,
  type SaveStructure,
  type StructureRow,
} from '@/services/hrms/payrollSetup';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import {
  usePayrollAccess,
  usePayrollSetupLookups,
  useSaveStructure,
} from '../hooks/usePayrollOps';
import { dayLabel, money, monthStartIso, payrollStatusTone } from '../utils/format';

const column = createColumnHelper<StructureRow>();

function blank(): SaveStructure {
  return {
    code: '',
    name: '',
    currencyCode: '',
    grossSalary: 0,
    effectiveFrom: monthStartIso(),
    effectiveTo: null,
    isActive: true,
    componentIds: [],
    payStyle: '',
  };
}

export default function SalaryStructuresPage() {
  const [form, setForm] = useState<(SaveStructure & { id?: string }) | null>(null);
  const [search, setSearch] = useState('');
  const access = usePayrollAccess();
  const lookups = usePayrollSetupLookups();
  const kpis = useQuery({ queryKey: payrollSetupKeys.kpis, queryFn: payrollSetupApi.structureKpis });
  const list = useQuery({
    queryKey: payrollSetupKeys.structures({}),
    queryFn: () => payrollSetupApi.structures({}),
  });
  const save = useSaveStructure();
  const show = access.data?.canViewAmounts !== false;
  const rows = list.data?.items ?? [];
  const components = lookups.data?.components ?? [];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          !needle ||
          `${row.name} ${row.code}`.toLowerCase().includes(needle),
      ),
    [rows, needle],
  );

  const columns = useMemo(
    () => [
      column.accessor('name', {
        header: 'Structure',
        meta: { label: 'Structure' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{original.name}</p>
            <p className="text-xs text-muted-foreground">
              {original.code}
              {original.departmentName ? ` · ${original.departmentName}` : ''}
            </p>
            {original.payStyle ? (
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-primary/80">
                {original.payStyle}
              </p>
            ) : null}
          </div>
        ),
      }),
      column.accessor('currencyCode', {
        header: 'Currency',
        meta: { label: 'Currency' },
      }),
      column.accessor((row) => row.grossSalary ?? 0, {
        id: 'gross',
        header: 'Sample gross',
        meta: { label: 'Sample gross', cellClassName: 'tabular-nums' },
        cell: ({ row: { original } }) => money(original.grossSalary, show),
      }),
      column.accessor('effectiveFrom', {
        header: 'Effective from',
        meta: { label: 'Effective from', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => dayLabel(getValue()),
      }),
      column.accessor((row) => row.componentIds.length, {
        id: 'components',
        header: 'Components',
        meta: { label: 'Components', cellClassName: 'tabular-nums' },
      }),
      column.accessor('isActive', {
        header: 'Status',
        meta: { label: 'Status' },
        cell: ({ getValue }) => (
          <StatusBadge
            label={getValue() ? 'Active' : 'Inactive'}
            tone={payrollStatusTone(getValue() ? 'Active' : 'Inactive')}
          />
        ),
      }),
      column.display({
        id: ACTIONS_COLUMN_ID,
        header: 'Actions',
        meta: { label: 'Actions', headerClassName: 'text-right', cellClassName: 'text-right' },
        enableSorting: false,
        cell: ({ row: { original } }) =>
          access.data?.canCreate ? (
            <TableRowIconActions
              onView={() =>
                setForm({
                  id: original.id,
                  code: original.code,
                  name: original.name,
                  currencyCode: original.currencyCode,
                  grossSalary: original.grossSalary ?? 0,
                  effectiveFrom: original.effectiveFrom.slice(0, 10),
                  effectiveTo: original.effectiveTo?.slice(0, 10) ?? null,
                  isActive: original.isActive,
                  componentIds: original.componentIds,
                  payStyle: original.payStyle ?? '',
                  departmentId: original.departmentId,
                  setDepartment: Boolean(original.departmentId),
                })
              }
              onEdit={() =>
                setForm({
                  id: original.id,
                  code: original.code,
                  name: original.name,
                  currencyCode: original.currencyCode,
                  grossSalary: original.grossSalary ?? 0,
                  effectiveFrom: original.effectiveFrom.slice(0, 10),
                  effectiveTo: original.effectiveTo?.slice(0, 10) ?? null,
                  isActive: original.isActive,
                  componentIds: original.componentIds,
                  payStyle: original.payStyle ?? '',
                  departmentId: original.departmentId,
                  setDepartment: Boolean(original.departmentId),
                })
              }
            />
          ) : null,
      }),
    ],
    [access.data?.canCreate, show],
  );

  return (
    <PayrollOpsShell
      title="Salary structures"
      description="Create and edit packs in the database — change name, code, sample gross, pay style and components anytime. Assign a pack per employee in Employee salaries."
      actions={
        access.data?.canCreate ? (
          <Button type="button" onClick={() => setForm({ ...blank(), currencyCode: lookups.data?.companyCurrency || '' })}>
            <Plus />
            New structure
          </Button>
        ) : null
      }
    >
      <p className="text-sm text-muted-foreground">
        {kpis.data ? `${kpis.data.active} active of ${kpis.data.total} structures` : 'Loading KPIs…'}
      </p>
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
              title="No structures"
              description="Create a salary structure to map employees."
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
        title={form?.id ? 'Edit Salary Structure' : 'Create Salary Structure'}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button
              type="button"
              disabled={save.isPending || !form?.code || !form?.name}
              onClick={async () => {
                if (!form) return;
                await save.mutateAsync(form);
                setForm(null);
              }}
            >
              Save Changes
            </Button>
          </>
        }
      >
        {form ? (
          <>
            <div className="space-y-1.5">
              <Label>Structure Name <span className="text-destructive">*</span></Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Code <span className="text-destructive">*</span></Label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Sample gross salary <span className="text-destructive">*</span></Label>
              <Input type="number" value={form.grossSalary} onChange={(e) => setForm({ ...form, grossSalary: Number(e.target.value) || 0 })} />
              <p className="text-[11px] text-muted-foreground">
                Structure default only — each employee’s real salary is set in Employee salaries.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>Pay style</Label>
              <Input
                value={form.payStyle ?? ''}
                placeholder="e.g. Performance linked, Fixed CTC, Junior / ESI pack"
                onChange={(e) => setForm({ ...form, payStyle: e.target.value })}
              />
              <p className="text-[11px] text-muted-foreground">Stored in the database — change anytime without code.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Effective from <span className="text-destructive">*</span></Label>
              <Input type="date" value={form.effectiveFrom} onChange={(e) => setForm({ ...form, effectiveFrom: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Components</Label>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                {components.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No components in lookups.</p>
                ) : (
                  components.map((item) => {
                    const checked = form.componentIds.includes(item.id);
                    return (
                      <label key={item.id} className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            setForm({
                              ...form,
                              componentIds: v
                                ? [...form.componentIds, item.id]
                                : form.componentIds.filter((id) => id !== item.id),
                            })
                          }
                        />
                        {item.name}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
            <div className="flex items-center justify-between border-t pt-3 text-sm">
              <span>Active</span>
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
            </div>
          </>
        ) : null}
      </CompactFormSheet>
    </PayrollOpsShell>
  );
}
