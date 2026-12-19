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
  type MappingRow,
  type SaveMapping,
} from '@/services/hrms/payrollSetup';

import { PayrollOpsShell } from '../components/PayrollOpsShell';
import {
  usePayrollAccess,
  usePayrollSetupLookups,
  useSaveMapping,
} from '../hooks/usePayrollOps';
import { dayLabel, money, monthStartIso, payrollStatusTone } from '../utils/format';

const column = createColumnHelper<MappingRow>();

function blank(): SaveMapping {
  return {
    employeeId: '',
    salaryStructureId: '',
    basicSalary: 0,
    effectiveDate: monthStartIso(),
    revisionNotes: '',
    isActive: true,
  };
}

export default function SalaryMappingPage() {
  const [form, setForm] = useState<(SaveMapping & { id?: string }) | null>(null);
  const [search, setSearch] = useState('');
  const access = usePayrollAccess();
  const lookups = usePayrollSetupLookups();
  const list = useQuery({
    queryKey: payrollSetupKeys.mappings({}),
    queryFn: () => payrollSetupApi.mappings({}),
  });
  const save = useSaveMapping();
  const show = access.data?.canViewAmounts !== false;
  const rows = list.data?.items ?? [];
  const needle = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      rows.filter(
        (row) =>
          !needle ||
          `${row.employeeName} ${row.employeeCode} ${row.salaryStructureName ?? ''}`
            .toLowerCase()
            .includes(needle),
      ),
    [rows, needle],
  );

  const columns = useMemo(
    () => [
      column.accessor('employeeName', {
        header: 'Employee',
        meta: { label: 'Employee' },
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div>
            <p className="font-medium">{original.employeeName}</p>
            <p className="text-xs text-muted-foreground">{original.employeeCode}</p>
          </div>
        ),
      }),
      column.accessor((row) => row.salaryStructureName || '—', {
        id: 'structure',
        header: 'Structure',
        meta: { label: 'Structure' },
      }),
      column.accessor('basicSalary', {
        header: 'Basic',
        meta: { label: 'Basic', cellClassName: 'tabular-nums' },
        cell: ({ getValue }) => money(getValue(), show),
      }),
      column.accessor('effectiveDate', {
        header: 'Effective',
        meta: { label: 'Effective', cellClassName: 'whitespace-nowrap text-[13px]' },
        cell: ({ getValue }) => dayLabel(getValue()),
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
                  employeeId: original.employeeId,
                  salaryStructureId: original.salaryStructureId ?? '',
                  basicSalary: original.basicSalary,
                  effectiveDate: original.effectiveDate.slice(0, 10),
                  revisionNotes: original.revisionNotes ?? '',
                  isActive: original.isActive,
                })
              }
              onEdit={() =>
                setForm({
                  id: original.id,
                  employeeId: original.employeeId,
                  salaryStructureId: original.salaryStructureId ?? '',
                  basicSalary: original.basicSalary,
                  effectiveDate: original.effectiveDate.slice(0, 10),
                  revisionNotes: original.revisionNotes ?? '',
                  isActive: original.isActive,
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
      title="Salary mapping"
      description="Assign salary structures to employees."
      actions={
        access.data?.canCreate ? (
          <Button type="button" onClick={() => setForm(blank())}>
            <Plus />
            Map employee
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
              title="No mappings"
              description="Map an employee to a salary structure."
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
        title={form?.id ? 'Edit Salary Mapping' : 'Map Employee'}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button
              type="button"
              disabled={save.isPending || !form?.employeeId || !form?.salaryStructureId}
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
              <Label>Employee <span className="text-destructive">*</span></Label>
              <Select
                value={form.employeeId || undefined}
                onValueChange={(employeeId) => setForm({ ...form, employeeId })}
                disabled={Boolean(form.id)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {(lookups.data?.employees ?? []).map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Structure <span className="text-destructive">*</span></Label>
              <Select
                value={form.salaryStructureId || undefined}
                onValueChange={(salaryStructureId) => setForm({ ...form, salaryStructureId })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select structure" />
                </SelectTrigger>
                <SelectContent>
                  {(lookups.data?.structures ?? []).map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Basic salary <span className="text-destructive">*</span></Label>
              <Input
                type="number"
                value={form.basicSalary}
                onChange={(e) => setForm({ ...form, basicSalary: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Effective date <span className="text-destructive">*</span></Label>
              <Input
                type="date"
                value={form.effectiveDate}
                onChange={(e) => setForm({ ...form, effectiveDate: e.target.value })}
              />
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
